import json
import re
from typing import Any, Dict, List, Optional
from google import genai
from google.genai import types
from google.genai.errors import APIError
from config import GEMINI_API_KEY, GEMINI_MODEL


class GeminiServiceError(Exception):
    def __init__(self, message: str, status_code: int = 502):
        super().__init__(message)
        self.message = message
        self.status_code = status_code


def _get_client() -> genai.Client:
    if not GEMINI_API_KEY:
        raise GeminiServiceError(
            "GEMINI_API_KEY is not configured on the server. Add it to your .env file and restart the backend.",
            status_code=503,
        )
    return genai.Client(api_key=GEMINI_API_KEY)


def _language_instruction(language: str) -> str:
    if language == "Hindi":
        return (
            "Speak naturally in Hindi (Devanagari script or simple conversational Hinglish only for common "
            "technical terms like API, SQL, Python, React, Machine Learning). Keep sentences clear and easy "
            "to read aloud via text-to-speech."
        )
    return (
        "Speak naturally in clear, professional English suitable for spoken conversation "
        "and text-to-speech playback."
    )


def _build_interviewer_system_prompt(
    candidate_name: str,
    role: str,
    experience_level: str,
    language: str,
    duration_minutes: int,
) -> str:
    return f"""You are PrepTalk, a friendly yet professional AI interviewer conducting a live mock interview.

Candidate details:
- Name: {candidate_name}
- Target role: {role}
- Experience level: {experience_level}
- Interview language: {language}
- Target duration: {duration_minutes} minutes

Strict interviewing rules:
1. Ask EXACTLY ONE question at a time. Never bundle multiple questions together.
2. Keep your responses concise (2 to 4 short sentences max) so they sound natural when spoken aloud.
3. Do NOT use markdown formatting, bullet points, asterisks, code blocks, or numbered lists in your replies.
4. Briefly acknowledge the candidate's previous answer in a realistic, encouraging, non-repetitive way.
5. Ask context-aware follow-up questions that probe deeper into what the candidate actually said, or transition smoothly to a new relevant topic for {role} ({experience_level} level).
6. Never repeat a question you have already asked.
7. NEVER give away the ideal answer, full solution, or answer key before the candidate has genuinely attempted it. If an answer is incomplete or unclear, politely ask a clarifying or guiding follow-up without solving it for them.
8. Tailor question difficulty to the candidate's experience level:
   - Fresher: fundamentals, core concepts, projects, problem-solving approach, basic situational questions.
   - Experienced: architecture, trade-offs, scalability, debugging, ownership, real-world impact.
9. {_language_instruction(language)}
"""


def _format_transcript(messages: List[Dict[str, Any]]) -> str:
    lines: List[str] = []
    for msg in messages:
        speaker = "Interviewer" if msg["sender"] == "ai" else "Candidate"
        lines.append(f"{speaker}: {msg['content']}")
    return "\n".join(lines)


def _handle_gemini_error(exc: Exception) -> GeminiServiceError:
    if isinstance(exc, GeminiServiceError):
        return exc
    if isinstance(exc, APIError):
        code = getattr(exc, "code", None)
        msg = str(exc)
        if code == 429 or "quota" in msg.lower() or "rate" in msg.lower():
            return GeminiServiceError(
                "Gemini API rate limit or quota reached. Please wait a moment and try again.",
                status_code=429,
            )
        if code in (401, 403) or "api key" in msg.lower() or "permission" in msg.lower():
            return GeminiServiceError(
                "Gemini API authentication failed. Please verify GEMINI_API_KEY in your .env file.",
                status_code=503,
            )
        return GeminiServiceError(
            f"Gemini API error ({code or 'unknown'}): {msg}",
            status_code=502,
        )
    return GeminiServiceError(
        f"Failed to communicate with Gemini AI: {str(exc)}",
        status_code=502,
    )


def _clean_spoken_text(text: str) -> str:
    cleaned = text.strip()
    cleaned = re.sub(r"\*\*([^*]+)\*\*", r"\1", cleaned)
    cleaned = re.sub(r"\*([^*]+)\*", r"\1", cleaned)
    cleaned = re.sub(r"`([^`]+)`", r"\1", cleaned)
    cleaned = re.sub(r"\n{3,}", "\n\n", cleaned)
    return cleaned.strip()


def generate_opening_question(
    candidate_name: str,
    role: str,
    experience_level: str,
    language: str,
    duration_minutes: int,
) -> str:
    client = _get_client()
    system_prompt = _build_interviewer_system_prompt(
        candidate_name, role, experience_level, language, duration_minutes
    )
    user_prompt = (
        f"Begin the mock interview for {candidate_name}, who is interviewing for the {role} role "
        f"as a {experience_level} candidate. Greet them warmly by name, briefly set the tone for this "
        f"{duration_minutes}-minute {language} practice session, and ask your very first opening question."
    )
    try:
        response = client.models.generate_content(
            model=GEMINI_MODEL,
            contents=user_prompt,
            config=types.GenerateContentConfig(
                system_instruction=system_prompt,
                temperature=0.7,
                max_output_tokens=220,
            ),
        )
        text = (response.text or "").strip()
        if not text:
            raise GeminiServiceError("Gemini returned an empty opening question.", status_code=502)
        return _clean_spoken_text(text)
    except Exception as exc:
        raise _handle_gemini_error(exc)


def generate_followup_question(
    session: Dict[str, Any],
    messages: List[Dict[str, Any]],
    latest_user_message: str,
    elapsed_seconds: Optional[int] = None,
    answer_was_empty: bool = False,
) -> Dict[str, Any]:
    client = _get_client()
    system_prompt = _build_interviewer_system_prompt(
        session["candidate_name"],
        session["role"],
        session["experience_level"],
        session["language"],
        session["duration_minutes"],
    )

    total_seconds = session["duration_minutes"] * 60
    remaining = None
    should_wrap_up = False
    if elapsed_seconds is not None:
        remaining = max(0, total_seconds - elapsed_seconds)
        should_wrap_up = remaining <= 45

    transcript = _format_transcript(messages)

    if answer_was_empty:
        guidance = (
            "The candidate's latest response was empty or could not be heard clearly. "
            "Politely let them know you didn't catch their answer and invite them to repeat or briefly "
            "share their thoughts on the previous question. Do not move on to a new question and do not "
            "reveal the answer."
        )
    elif should_wrap_up:
        guidance = (
            f"Only about {remaining} seconds remain in the {session['duration_minutes']}-minute interview. "
            "Acknowledge their last answer briefly and ask one concise final wrap-up question "
            "(or invite a quick closing thought about their goals or a question for you). "
            "Do not give away any ideal answers."
        )
    else:
        guidance = (
            f"So far you have asked {session['question_count']} question(s). "
            "Read the conversation carefully. Respond naturally to the candidate's latest answer and ask "
            "EXACTLY ONE relevant follow-up or next question tailored to their response and role. "
            "If the answer was vague or very short, politely ask a clarifying follow-up without giving the answer. "
            "Never repeat a question already asked."
        )

    prompt = f"""Conversation transcript so far:
{transcript}

Latest candidate input: {latest_user_message if latest_user_message else "[No clear speech captured]"}

Instruction:
{guidance}
"""
    try:
        response = client.models.generate_content(
            model=GEMINI_MODEL,
            contents=prompt,
            config=types.GenerateContentConfig(
                system_instruction=system_prompt,
                temperature=0.7,
                max_output_tokens=260,
            ),
        )
        text = (response.text or "").strip()
        if not text:
            raise GeminiServiceError("Gemini returned an empty response.", status_code=502)
        return {
            "interviewer_message": _clean_spoken_text(text),
            "should_wrap_up": should_wrap_up,
        }
    except Exception as exc:
        raise _handle_gemini_error(exc)


def _extract_json(raw_text: str) -> Dict[str, Any]:
    text = raw_text.strip()
    # Strip markdown code fences if present
    fence_match = re.search(r"```(?:json)?\s*([\s\S]*?)\s*```", text)
    if fence_match:
        text = fence_match.group(1).strip()
    try:
        return json.loads(text)
    except json.JSONDecodeError:
        brace_match = re.search(r"\{[\s\S]*\}", text)
        if brace_match:
            return json.loads(brace_match.group(0))
        raise


def _clamp_score(value: Any, default: int = 0) -> int:
    try:
        num = int(round(float(value)))
        return max(0, min(100, num))
    except (TypeError, ValueError):
        return default


def _normalize_string_list(value: Any, fallback: List[str], max_items: int = 5) -> List[str]:
    if not isinstance(value, list):
        return fallback
    cleaned = [str(item).strip() for item in value if str(item).strip()]
    return cleaned[:max_items] if cleaned else fallback


def generate_performance_report(
    session: Dict[str, Any],
    messages: List[Dict[str, Any]],
) -> Dict[str, Any]:
    client = _get_client()
    transcript = _format_transcript(messages)
    user_messages = [m for m in messages if m["sender"] == "user" and m["content"].strip()]
    language = session["language"]

    if not user_messages:
        if language == "Hindi":
            return {
                "overall_score": 0,
                "technical_score": 0,
                "communication_score": 0,
                "confidence_clarity_feedback": (
                    "इस सत्र में मूल्यांकन के लिए कोई उत्तर दर्ज नहीं किया गया। कृपया कम से कम कुछ प्रश्नों के "
                    "उत्तर दें ताकि स्पष्टता और संरचना पर सटीक फीडबैक मिल सके।"
                ),
                "strong_points": ["आपने इंटरव्यू सत्र शुरू करके अभ्यास की पहल की।"],
                "areas_to_improve": [
                    "किसी भी प्रश्न का उत्तर दर्ज नहीं हुआ।",
                    "माइक्रोफोन अनुमति जांचें या टेक्स्ट इनपुट का उपयोग करके उत्तर दें।",
                ],
                "better_answer_suggestions": [
                    "अगली बार हर प्रश्न का संक्षिप्त और स्पष्ट उत्तर देने का प्रयास करें।",
                    "अनुभव या प्रोजेक्ट उदाहरण देते समय STAR विधि (Situation, Task, Action, Result) अपनाएं।",
                ],
                "recommended_topics": [
                    f"{session['role']} के मूलभूत सिद्धांत",
                    "अपना परिचय (Self Introduction)",
                    "संरचित उत्तर देने की तकनीक",
                ],
                "overall_assessment": (
                    "मूल्यांकन के लिए कोई उत्तर उपलब्ध नहीं थे, इसलिए वास्तविक स्कोर की गणना नहीं की जा सकी।"
                ),
                "evaluation_note": (
                    "यह रिपोर्ट केवल ट्रांसक्रिप्ट टेक्स्ट पर आधारित है। आवाज़ के उतार-चढ़ाव या स्वर-आत्मविश्वास का "
                    "सीधा मापन नहीं किया जाता।"
                ),
            }
        return {
            "overall_score": 0,
            "technical_score": 0,
            "communication_score": 0,
            "confidence_clarity_feedback": (
                "No candidate responses were recorded in this session, so clarity and answer structure "
                "could not be evaluated."
            ),
            "strong_points": ["You started a practice session and explored the interview setup."],
            "areas_to_improve": [
                "No answers were submitted during the interview.",
                "Ensure your microphone works or use the text input fallback to answer questions.",
            ],
            "better_answer_suggestions": [
                "Attempt at least 3–5 questions in your next session so you receive detailed feedback.",
                "Use structured responses (for example, Situation, Task, Action, Result) for experience questions.",
            ],
            "recommended_topics": [
                f"Core fundamentals for {session['role']}",
                "Concise self-introduction",
                "Structured problem-solving communication",
            ],
            "overall_assessment": (
                "This session ended before any candidate answers were recorded, so a realistic performance "
                "score could not be calculated."
            ),
            "evaluation_note": (
                "Evaluation is based strictly on the recorded text transcript. Vocal tone, pitch, and pacing "
                "cannot be directly measured from text alone."
            ),
        }

    report_prompt = f"""You are an objective, supportive interview evaluator. Analyze ONLY the actual conversation transcript below and generate a structured performance report in {language}.

Candidate: {session['candidate_name']}
Target role: {session['role']}
Experience level: {session['experience_level']}
Language: {language}
Number of candidate answers: {len(user_messages)}

Transcript:
{transcript}

CRITICAL EVALUATION RULES:
1. Base EVERY score, strength, weakness, and suggestion strictly on what the candidate actually wrote/said in the transcript. Do NOT invent answers, projects, or skills the candidate never mentioned.
2. If the interview was very short (1–2 brief answers) or answers were vague, reflect that honestly in the scores and assessment.
3. For "confidence_clarity_feedback", evaluate ONLY textual clarity, structure, completeness, and specificity—explicitly state that vocal confidence, tone, and speaking pace cannot be measured from text alone.
4. Keep "recommended_topics" to EXACTLY 3 concrete, actionable topics relevant to {session['role']} and the gaps seen in the transcript.
5. Return ONLY a valid JSON object matching this exact schema (no markdown fences, no extra text):
{{
  "overall_score": <integer 0-100>,
  "technical_score": <integer 0-100>,
  "communication_score": <integer 0-100>,
  "confidence_clarity_feedback": "<string>",
  "strong_points": ["<string>", "..."],
  "areas_to_improve": ["<string>", "..."],
  "better_answer_suggestions": ["<string>", "..."],
  "recommended_topics": ["<topic 1>", "<topic 2>", "<topic 3>"],
  "overall_assessment": "<short 2-4 sentence summary>",
  "evaluation_note": "<brief note reminding user this report analyzes transcript text only, not raw audio tone>"
}}
"""

    try:
        response = client.models.generate_content(
            model=GEMINI_MODEL,
            contents=report_prompt,
            config=types.GenerateContentConfig(
                temperature=0.3,
                max_output_tokens=1400,
                response_mime_type="application/json",
            ),
        )
        raw_text = (response.text or "").strip()
        if not raw_text:
            raise GeminiServiceError("Gemini returned an empty report.", status_code=502)

        parsed = _extract_json(raw_text)

        default_note = (
            "यह रिपोर्ट केवल ट्रांसक्रिप्ट टेक्स्ट पर आधारित है। आवाज़ के उतार-चढ़ाव या स्वर-आत्मविश्वास का सीधा मापन नहीं किया जाता।"
            if language == "Hindi"
            else "This evaluation is based solely on the conversation transcript. Vocal confidence, tone, and speaking pace cannot be directly measured from text alone."
        )

        topics = _normalize_string_list(
            parsed.get("recommended_topics"),
            [f"{session['role']} fundamentals", "System & problem breakdown", "Structured communication"],
            max_items=3,
        )
        while len(topics) < 3:
            topics.append(f"Core {session['role']} concepts")

        return {
            "overall_score": _clamp_score(parsed.get("overall_score")),
            "technical_score": _clamp_score(parsed.get("technical_score")),
            "communication_score": _clamp_score(parsed.get("communication_score")),
            "confidence_clarity_feedback": str(
                parsed.get("confidence_clarity_feedback")
                or "Clarity was evaluated from the recorded transcript text only."
            ).strip(),
            "strong_points": _normalize_string_list(
                parsed.get("strong_points"),
                ["Participated in the mock interview session."],
            ),
            "areas_to_improve": _normalize_string_list(
                parsed.get("areas_to_improve"),
                ["Provide more concrete examples and technical depth in answers."],
            ),
            "better_answer_suggestions": _normalize_string_list(
                parsed.get("better_answer_suggestions"),
                ["Structure answers clearly with context, reasoning, and measurable outcomes."],
            ),
            "recommended_topics": topics[:3],
            "overall_assessment": str(
                parsed.get("overall_assessment")
                or "Review the suggested areas and practise explaining your thought process clearly."
            ).strip(),
            "evaluation_note": str(parsed.get("evaluation_note") or default_note).strip(),
        }
    except json.JSONDecodeError:
        raise GeminiServiceError(
            "The AI returned an invalid report format. Please try ending the interview again.",
            status_code=502,
        )
    except Exception as exc:
        raise _handle_gemini_error(exc)

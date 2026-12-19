import uuid
from collections import Counter
from contextlib import asynccontextmanager
from typing import List

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

import database
import gemini_service
from config import ALLOWED_ORIGINS, GEMINI_API_KEY, GEMINI_MODEL
from models import (
    EndInterviewRequest,
    EndInterviewResponse,
    HistoryResponse,
    InterviewHistoryItem,
    MessageItem,
    PerformanceReport,
    RespondInterviewRequest,
    RespondInterviewResponse,
    StartInterviewRequest,
    StartInterviewResponse,
)


@asynccontextmanager
async def lifespan(_app: FastAPI):
    database.init_db()
    yield


app = FastAPI(
    title="PrepTalk – AI Voice Interview Coach API",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.exception_handler(gemini_service.GeminiServiceError)
async def gemini_error_handler(_request, exc: gemini_service.GeminiServiceError):
    return JSONResponse(status_code=exc.status_code, content={"detail": exc.message})


@app.get("/api/health")
def health_check():
    return {
        "status": "ok",
        "gemini_configured": bool(GEMINI_API_KEY),
        "model": GEMINI_MODEL,
    }


@app.post("/api/interview/start", response_model=StartInterviewResponse)
def start_interview(payload: StartInterviewRequest):
    if payload.role.lower() == "custom" and not payload.custom_role:
        raise HTTPException(
            status_code=400,
            detail="Please enter a custom target role when 'Custom' is selected.",
        )

    effective_role = payload.effective_role
    opening_question = gemini_service.generate_opening_question(
        candidate_name=payload.candidate_name,
        role=effective_role,
        experience_level=payload.experience_level,
        language=payload.language,
        duration_minutes=payload.duration_minutes,
    )

    session_id = str(uuid.uuid4())
    session = database.create_session(
        session_id=session_id,
        candidate_name=payload.candidate_name,
        role=effective_role,
        experience_level=payload.experience_level,
        language=payload.language,
        duration_minutes=payload.duration_minutes,
        first_question=opening_question,
    )

    return StartInterviewResponse(
        session_id=session["session_id"],
        candidate_name=session["candidate_name"],
        role=session["role"],
        experience_level=session["experience_level"],
        language=session["language"],
        duration_minutes=session["duration_minutes"],
        started_at=session["started_at"],
        interviewer_message=opening_question,
        question_count=session["question_count"],
    )


@app.post("/api/interview/respond", response_model=RespondInterviewResponse)
def respond_interview(payload: RespondInterviewRequest):
    session = database.get_session(payload.session_id)
    if not session:
        raise HTTPException(status_code=404, detail="Interview session not found.")
    if session["status"] != "active":
        raise HTTPException(
            status_code=409,
            detail="This interview session has already ended. Please start a new interview.",
        )

    cleaned_message = (payload.user_message or "").strip()
    answer_was_empty = len(cleaned_message) < 2

    if not answer_was_empty:
        database.add_message(payload.session_id, "user", cleaned_message)

    messages = database.get_messages(payload.session_id)

    ai_result = gemini_service.generate_followup_question(
        session=session,
        messages=messages,
        latest_user_message=cleaned_message,
        elapsed_seconds=payload.elapsed_seconds,
        answer_was_empty=answer_was_empty,
    )

    interviewer_message = ai_result["interviewer_message"]
    database.add_message(payload.session_id, "ai", interviewer_message)

    next_question_count = (
        session["question_count"] if answer_was_empty else session["question_count"] + 1
    )
    database.update_session_progress(
        session_id=payload.session_id,
        question_count=next_question_count,
        elapsed_seconds=payload.elapsed_seconds,
    )

    return RespondInterviewResponse(
        session_id=payload.session_id,
        interviewer_message=interviewer_message,
        question_count=next_question_count,
        should_wrap_up=ai_result["should_wrap_up"],
        answer_was_empty=answer_was_empty,
    )


@app.post("/api/interview/end", response_model=EndInterviewResponse)
def end_interview(payload: EndInterviewRequest):
    session = database.get_session(payload.session_id)
    if not session:
        raise HTTPException(status_code=404, detail="Interview session not found.")

    messages = database.get_messages(payload.session_id)
    elapsed = (
        payload.elapsed_seconds
        if payload.elapsed_seconds is not None
        else session.get("elapsed_seconds", 0)
    )

    # Return existing report if already completed
    if session["status"] == "completed" and session.get("report"):
        return EndInterviewResponse(
            session_id=session["session_id"],
            candidate_name=session["candidate_name"],
            role=session["role"],
            experience_level=session["experience_level"],
            language=session["language"],
            duration_minutes=session["duration_minutes"],
            started_at=session["started_at"],
            ended_at=session["ended_at"] or session["started_at"],
            elapsed_seconds=session["elapsed_seconds"],
            question_count=session["question_count"],
            report=PerformanceReport(**session["report"]),
            transcript=[MessageItem(**m) for m in messages],
        )

    report_dict = gemini_service.generate_performance_report(session, messages)
    completed = database.complete_session(
        session_id=payload.session_id,
        elapsed_seconds=elapsed,
        report=report_dict,
    )

    return EndInterviewResponse(
        session_id=completed["session_id"],
        candidate_name=completed["candidate_name"],
        role=completed["role"],
        experience_level=completed["experience_level"],
        language=completed["language"],
        duration_minutes=completed["duration_minutes"],
        started_at=completed["started_at"],
        ended_at=completed["ended_at"],
        elapsed_seconds=completed["elapsed_seconds"],
        question_count=completed["question_count"],
        report=PerformanceReport(**report_dict),
        transcript=[MessageItem(**m) for m in messages],
    )


@app.get("/api/interview/history", response_model=HistoryResponse)
def get_interview_history():
    sessions = database.list_completed_sessions()
    items: List[InterviewHistoryItem] = []
    scores: List[int] = []
    improvement_counter: Counter[str] = Counter()

    for s in sessions:
        report = s.get("report") or {}
        overall_score = report.get("overall_score")
        if isinstance(overall_score, int):
            scores.append(overall_score)

        areas = report.get("areas_to_improve") or []
        topics = report.get("recommended_topics") or []
        for area in areas:
            cleaned = str(area).strip()
            if cleaned:
                improvement_counter[cleaned] += 1

        items.append(
            InterviewHistoryItem(
                session_id=s["session_id"],
                candidate_name=s["candidate_name"],
                role=s["role"],
                experience_level=s["experience_level"],
                language=s["language"],
                duration_minutes=s["duration_minutes"],
                started_at=s["started_at"],
                ended_at=s.get("ended_at"),
                elapsed_seconds=s.get("elapsed_seconds", 0),
                status=s["status"],
                overall_score=overall_score,
                technical_score=report.get("technical_score"),
                communication_score=report.get("communication_score"),
                question_count=s.get("question_count", 0),
                areas_to_improve=areas,
                recommended_topics=topics,
                overall_assessment=report.get("overall_assessment"),
            )
        )

    avg_score = round(sum(scores) / len(scores), 1) if scores else 0.0
    top_suggestions = [text for text, _count in improvement_counter.most_common(5)]

    return HistoryResponse(
        total_completed=len(items),
        average_score=avg_score,
        improvement_suggestions=top_suggestions,
        interviews=items,
    )


@app.get("/api/interview/{session_id}", response_model=EndInterviewResponse)
def get_interview_detail(session_id: str):
    session = database.get_session(session_id)
    if not session:
        raise HTTPException(status_code=404, detail="Interview session not found.")
    if session["status"] != "completed" or not session.get("report"):
        raise HTTPException(
            status_code=404,
            detail="Completed report not available for this session.",
        )
    messages = database.get_messages(session_id)
    return EndInterviewResponse(
        session_id=session["session_id"],
        candidate_name=session["candidate_name"],
        role=session["role"],
        experience_level=session["experience_level"],
        language=session["language"],
        duration_minutes=session["duration_minutes"],
        started_at=session["started_at"],
        ended_at=session["ended_at"] or session["started_at"],
        elapsed_seconds=session["elapsed_seconds"],
        question_count=session["question_count"],
        report=PerformanceReport(**session["report"]),
        transcript=[MessageItem(**m) for m in messages],
    )


@app.delete("/api/interview/{session_id}")
def delete_interview(session_id: str):
    deleted = database.delete_session(session_id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Interview session not found.")
    return {"deleted": True, "session_id": session_id}

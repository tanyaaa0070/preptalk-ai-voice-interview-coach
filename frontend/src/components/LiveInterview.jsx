import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  Loader2,
  Mic,
  MicOff,
  PhoneOff,
  RotateCcw,
  Send,
  Volume2,
  VolumeX,
} from "lucide-react";
import { useSpeechRecognition } from "../hooks/useSpeechRecognition";
import { useSpeechSynthesis } from "../hooks/useSpeechSynthesis";
import { api } from "../services/api";
import Waveform from "./Waveform";

function formatTime(seconds) {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export default function LiveInterview({ session, onInterviewEnded }) {
  const [messages, setMessages] = useState(() => [
    {
      id: "opening",
      sender: "ai",
      content: session.interviewer_message,
      timestamp: session.started_at,
    },
  ]);
  const [questionCount, setQuestionCount] = useState(session.question_count || 1);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [manualText, setManualText] = useState("");
  const [isProcessing, setIsProcessing] = useState(false);
  const [isEnding, setIsEnding] = useState(false);
  const [apiError, setApiError] = useState("");
  const [shouldWrapUp, setShouldWrapUp] = useState(false);
  const [showEndConfirm, setShowEndConfirm] = useState(false);

  const chatEndRef = useRef(null);
  const elapsedRef = useRef(0);
  const hasSpokenOpeningRef = useRef(false);
  const submittingRef = useRef(false);

  const totalSeconds = session.duration_minutes * 60;
  const progressPct = Math.min(100, Math.round((elapsedSeconds / totalSeconds) * 100));
  const remainingSeconds = Math.max(0, totalSeconds - elapsedSeconds);

  const {
    isSupported: ttsSupported,
    isSpeaking,
    isMuted,
    speak,
    stop: stopSpeaking,
    toggleMute,
  } = useSpeechSynthesis({ language: session.language });

  const submitAnswer = useCallback(
    async (rawAnswer) => {
      if (submittingRef.current || isEnding) return;
      const trimmed = (rawAnswer || "").trim();

      submittingRef.current = true;
      setIsProcessing(true);
      setApiError("");
      stopSpeaking();

      if (trimmed) {
        setMessages((prev) => [
          ...prev,
          {
            id: `user-${Date.now()}`,
            sender: "user",
            content: trimmed,
            timestamp: new Date().toISOString(),
          },
        ]);
      }

      try {
        const res = await api.respondInterview({
          session_id: session.session_id,
          user_message: trimmed,
          elapsed_seconds: elapsedRef.current,
        });

        setMessages((prev) => [
          ...prev,
          {
            id: `ai-${Date.now()}`,
            sender: "ai",
            content: res.interviewer_message,
            timestamp: new Date().toISOString(),
          },
        ]);
        setQuestionCount(res.question_count);
        if (res.should_wrap_up) {
          setShouldWrapUp(true);
        }
        setManualText("");
        speak(res.interviewer_message, session.language);
      } catch (err) {
        setApiError(
          err.message || "Failed to reach the AI interviewer. Please try sending your answer again."
        );
      } finally {
        setIsProcessing(false);
        submittingRef.current = false;
      }
    },
    [isEnding, session.language, session.session_id, speak, stopSpeaking]
  );

  const {
    isSupported: sttSupported,
    isListening,
    interimTranscript,
    finalTranscript,
    permissionState,
    error: sttError,
    setError: setSttError,
    startListening,
    stopListening,
    resetTranscript,
    requestMicrophonePermission,
  } = useSpeechRecognition({
    language: session.language,
    onFinalTranscript: (transcript) => {
      if (transcript.trim()) {
        submitAnswer(transcript.trim());
      }
    },
  });

  // Request mic permission & read opening question aloud on mount
  useEffect(() => {
    if (!hasSpokenOpeningRef.current) {
      hasSpokenOpeningRef.current = true;
      speak(session.interviewer_message, session.language);
      if (sttSupported) {
        requestMicrophonePermission();
      }
    }
  }, [requestMicrophonePermission, session.interviewer_message, session.language, speak, sttSupported]);

  // Timer tick
  useEffect(() => {
    const interval = setInterval(() => {
      setElapsedSeconds((prev) => {
        const next = prev + 1;
        elapsedRef.current = next;
        return next;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  // Auto-scroll chat to latest message
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, interimTranscript, isProcessing]);

  const handleMicToggle = async () => {
    if (isProcessing || isEnding) return;
    setApiError("");
    if (isListening) {
      stopListening();
    } else {
      stopSpeaking();
      resetTranscript();
      await startListening();
    }
  };

  const handleManualSubmit = (event) => {
    event.preventDefault();
    if (isProcessing || isEnding) return;
    if (isListening) stopListening();
    const text = manualText.trim();
    if (!text) {
      setApiError("Please type an answer or use the microphone button before sending.");
      return;
    }
    submitAnswer(text);
  };

  const handleReplayLastQuestion = () => {
    const lastAi = [...messages].reverse().find((m) => m.sender === "ai");
    if (lastAi) {
      speak(lastAi.content, session.language);
    }
  };

  const handleEndInterview = async () => {
    setShowEndConfirm(false);
    if (isEnding) return;
    if (isListening) stopListening();
    stopSpeaking();
    setIsEnding(true);
    setApiError("");

    try {
      const result = await api.endInterview({
        session_id: session.session_id,
        elapsed_seconds: elapsedRef.current,
      });
      onInterviewEnded(result);
    } catch (err) {
      setApiError(
        err.message || "Could not generate the performance report. Please try ending again."
      );
      setIsEnding(false);
    }
  };

  // Clear status state machine
  const status = isEnding
    ? { label: "Generating Report", tone: "amber", desc: "Evaluating your responses..." }
    : isProcessing
      ? { label: "Processing", tone: "indigo", desc: "AI interviewer is thinking..." }
      : isListening
        ? { label: "Listening", tone: "emerald", desc: "Speak your answer, then click Stop" }
        : isSpeaking
          ? { label: "Speaking", tone: "cyan", desc: "AI interviewer is reading aloud..." }
          : { label: "Ready", tone: "purple", desc: "Click the microphone or type your answer" };

  const statusStyles = {
    emerald: "border-emerald-500/40 bg-emerald-500/15 text-emerald-300",
    indigo: "border-indigo-500/40 bg-indigo-500/15 text-indigo-300",
    cyan: "border-cyan-500/40 bg-cyan-500/15 text-cyan-300",
    amber: "border-amber-500/40 bg-amber-500/15 text-amber-300",
    purple: "border-purple-500/40 bg-purple-500/15 text-purple-300",
  };

  const liveTranscriptPreview = `${finalTranscript} ${interimTranscript}`.trim();

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
      {/* Top Status & Progress Header */}
      <div className="glass-card-strong mb-5 rounded-2xl p-4 sm:p-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-lg font-bold text-white">{session.role}</h2>
              <span className="rounded-full bg-slate-800 px-2.5 py-0.5 text-xs font-medium text-slate-300">
                {session.experience_level}
              </span>
              <span className="rounded-full bg-slate-800 px-2.5 py-0.5 text-xs font-medium text-purple-300">
                {session.language}
              </span>
            </div>
            <p className="mt-1 text-xs text-slate-400">
              Candidate: {session.candidate_name} • Question {questionCount}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <span
              className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-semibold ${statusStyles[status.tone]}`}
            >
              <span
                className={`h-2 w-2 rounded-full ${
                  status.tone === "emerald"
                    ? "bg-emerald-400 animate-pulse"
                    : status.tone === "cyan"
                      ? "bg-cyan-400 animate-pulse"
                      : status.tone === "indigo"
                        ? "bg-indigo-400 animate-pulse"
                        : status.tone === "amber"
                          ? "bg-amber-400 animate-pulse"
                          : "bg-purple-400"
                }`}
              />
              {status.label}
            </span>

            <div className="rounded-xl border border-slate-700/80 bg-slate-900/80 px-3 py-1.5 font-mono text-sm font-semibold text-slate-100">
              {formatTime(elapsedSeconds)}{" "}
              <span className="text-slate-500">/ {formatTime(totalSeconds)}</span>
            </div>

            {ttsSupported && (
              <button
                type="button"
                onClick={toggleMute}
                title={isMuted ? "Unmute AI voice" : "Mute AI voice"}
                className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-700 bg-slate-900/80 text-slate-300 transition-colors hover:border-purple-500/40 hover:text-white"
              >
                {isMuted ? <VolumeX className="h-4 w-4 text-rose-400" /> : <Volume2 className="h-4 w-4" />}
              </button>
            )}

            <button
              type="button"
              onClick={() => setShowEndConfirm(true)}
              disabled={isEnding}
              className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/40 bg-rose-500/15 px-3.5 py-2 text-xs font-semibold text-rose-200 transition-colors hover:bg-rose-500/25 disabled:opacity-50"
            >
              <PhoneOff className="h-3.5 w-3.5" />
              <span>End Interview</span>
            </button>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="mt-4">
          <div className="h-2 w-full overflow-hidden rounded-full bg-slate-800">
            <div
              className={`h-full rounded-full transition-all duration-700 ${
                remainingSeconds <= 45
                  ? "bg-gradient-to-r from-amber-500 to-rose-500"
                  : "bg-gradient-to-r from-purple-500 to-indigo-400"
              }`}
              style={{ width: `${progressPct}%` }}
            />
          </div>
          {shouldWrapUp && (
            <p className="mt-2 text-xs font-medium text-amber-300">
              Time is almost up! Answer the final question, then click End Interview to generate your report.
            </p>
          )}
        </div>
      </div>

      {/* Main Layout */}
      <div className="grid gap-5 lg:grid-cols-12">
        {/* Conversation Transcript */}
        <section className="glass-card flex h-[540px] flex-col rounded-2xl lg:col-span-7">
          <div className="flex items-center justify-between border-b border-slate-800/80 px-5 py-3.5">
            <h3 className="text-sm font-semibold text-white">Conversation Transcript</h3>
            <button
              type="button"
              onClick={handleReplayLastQuestion}
              disabled={isMuted || isSpeaking || isEnding}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-purple-300 transition-colors hover:text-purple-200 disabled:opacity-40"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Replay Question
            </button>
          </div>

          <div className="flex-1 space-y-4 overflow-y-auto p-5">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex ${msg.sender === "user" ? "justify-end" : "justify-start"}`}
              >
                <div
                  className={`max-w-[88%] rounded-2xl px-4 py-3 text-sm leading-relaxed shadow-sm ${
                    msg.sender === "user"
                      ? "bg-gradient-to-br from-purple-600/80 to-indigo-600/80 text-white"
                      : "border border-slate-700/80 bg-slate-900/90 text-slate-100"
                  }`}
                >
                  <div className="mb-1 text-[11px] font-semibold uppercase tracking-wider opacity-70">
                    {msg.sender === "user" ? session.candidate_name : "PrepTalk Interviewer"}
                  </div>
                  <p className="whitespace-pre-wrap">{msg.content}</p>
                </div>
              </div>
            ))}

            {isListening && liveTranscriptPreview && (
              <div className="flex justify-end">
                <div className="max-w-[88%] rounded-2xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-100">
                  <div className="mb-1 text-[11px] font-semibold uppercase tracking-wider text-emerald-300">
                    Listening live...
                  </div>
                  <p>{liveTranscriptPreview}</p>
                </div>
              </div>
            )}

            {isProcessing && (
              <div className="flex justify-start">
                <div className="inline-flex items-center gap-2 rounded-2xl border border-slate-700/80 bg-slate-900/80 px-4 py-3 text-sm text-slate-300">
                  <Loader2 className="h-4 w-4 animate-spin text-purple-400" />
                  <span>Thinking of the next question...</span>
                </div>
              </div>
            )}
            <div ref={chatEndRef} />
          </div>
        </section>

        {/* Voice Control & Manual Fallback Panel */}
        <aside className="flex flex-col gap-5 lg:col-span-5">
          {/* Mic Console */}
          <div className="glass-card-strong flex flex-col items-center rounded-2xl p-6 text-center">
            <p className="text-xs font-semibold uppercase tracking-wider text-purple-300">
              {status.label}
            </p>
            <p className="mt-1 text-sm text-slate-400">{status.desc}</p>

            <div className="my-4 w-full">
              <Waveform
                active={isListening || isSpeaking}
                mode={isSpeaking ? "speaking" : "listening"}
              />
            </div>

            <div className="relative my-2 flex items-center justify-center">
              {isListening && (
                <span className="absolute h-24 w-24 rounded-full bg-emerald-500/30 animate-pulse-ring" />
              )}
              <button
                type="button"
                onClick={handleMicToggle}
                disabled={isProcessing || isEnding || !sttSupported}
                className={`relative z-10 flex h-20 w-20 items-center justify-center rounded-full shadow-2xl transition-all duration-200 disabled:cursor-not-allowed disabled:opacity-40 ${
                  isListening
                    ? "bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-emerald-500/35 hover:scale-105"
                    : "bg-gradient-to-br from-purple-600 to-indigo-600 text-white shadow-purple-600/35 hover:scale-105"
                }`}
                aria-label={isListening ? "Stop listening and send answer" : "Start listening"}
              >
                {isProcessing || isEnding ? (
                  <Loader2 className="h-8 w-8 animate-spin" />
                ) : isListening ? (
                  <MicOff className="h-8 w-8" />
                ) : (
                  <Mic className="h-8 w-8" />
                )}
              </button>
            </div>

            <p className="mt-3 text-xs font-medium text-slate-300">
              {isListening
                ? "Tap mic again when finished speaking to send"
                : sttSupported
                  ? "Tap mic to speak your answer"
                  : "Voice input unsupported — use text fallback below"}
            </p>

            {(sttError || !sttSupported || permissionState === "denied") && (
              <div className="mt-4 flex w-full items-start gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-left text-xs text-amber-200">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
                <div className="flex-1">
                  <p>
                    {sttError ||
                      "Browser speech recognition is unavailable. Please type your response in the fallback box below."}
                  </p>
                  {sttError && (
                    <button
                      type="button"
                      onClick={() => setSttError("")}
                      className="mt-1 underline opacity-80 hover:opacity-100"
                    >
                      Dismiss
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Manual Text Input Fallback */}
          <form
            onSubmit={handleManualSubmit}
            className={`glass-card rounded-2xl p-4 ${
              !sttSupported || permissionState === "denied"
                ? "ring-1 ring-purple-500/50"
                : ""
            }`}
          >
            <label
              htmlFor="manual-answer"
              className="mb-2 flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-slate-300"
            >
              <span>Text Input Fallback</span>
              <span className="font-normal normal-case text-slate-500">
                Press Enter to send
              </span>
            </label>
            <textarea
              id="manual-answer"
              rows={3}
              value={manualText}
              onChange={(e) => setManualText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  handleManualSubmit(e);
                }
              }}
              placeholder="Type your answer here if your microphone is unavailable..."
              disabled={isProcessing || isEnding}
              className="w-full resize-none rounded-xl border border-slate-700 bg-slate-900/90 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 outline-none focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 disabled:opacity-50"
            />
            <div className="mt-3 flex items-center justify-end gap-2">
              <button
                type="submit"
                disabled={isProcessing || isEnding || !manualText.trim()}
                className="inline-flex items-center gap-2 rounded-xl bg-purple-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-purple-500 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Send className="h-4 w-4" />
                <span>Send Answer</span>
              </button>
            </div>
          </form>

          {apiError && (
            <div className="flex items-start gap-2.5 rounded-xl border border-rose-500/40 bg-rose-500/10 p-3.5 text-xs text-rose-200">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
              <span>{apiError}</span>
            </div>
          )}
        </aside>
      </div>

      {/* End Interview Confirmation Modal */}
      {showEndConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
          <div className="glass-card-strong w-full max-w-md rounded-2xl p-6 shadow-2xl">
            <h3 className="text-lg font-bold text-white">End this interview?</h3>
            <p className="mt-2 text-sm text-slate-300">
              PrepTalk will analyze your actual conversation transcript and generate your final
              performance report with scores and revision recommendations.
            </p>
            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setShowEndConfirm(false)}
                className="rounded-xl border border-slate-700 bg-slate-800 px-4 py-2 text-sm font-medium text-slate-200 hover:bg-slate-700"
              >
                Continue Interview
              </button>
              <button
                type="button"
                onClick={handleEndInterview}
                className="rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:from-purple-500 hover:to-indigo-500"
              >
                End &amp; Generate Report
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

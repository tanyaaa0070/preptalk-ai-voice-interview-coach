import React, { useState } from "react";
import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Info,
  Lightbulb,
  MessageSquare,
  Sparkles,
  Target,
  TrendingUp,
} from "lucide-react";

function ScoreCard({ label, score, accent = "purple" }) {
  const colorMap = {
    purple: {
      bar: "from-purple-500 to-indigo-400",
      text: "text-purple-300",
      ring: "border-purple-500/30",
    },
    cyan: {
      bar: "from-cyan-500 to-blue-400",
      text: "text-cyan-300",
      ring: "border-cyan-500/30",
    },
    emerald: {
      bar: "from-emerald-500 to-teal-400",
      text: "text-emerald-300",
      ring: "border-emerald-500/30",
    },
  };
  const palette = colorMap[accent] || colorMap.purple;

  return (
    <div className={`glass-card rounded-2xl border ${palette.ring} p-5`}>
      <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">{label}</p>
      <div className="mt-2 flex items-baseline gap-1">
        <span className={`text-4xl font-extrabold ${palette.text}`}>{score}</span>
        <span className="text-sm text-slate-500">/ 100</span>
      </div>
      <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-800">
        <div
          className={`h-full rounded-full bg-gradient-to-r ${palette.bar} transition-all duration-700`}
          style={{ width: `${Math.max(0, Math.min(100, score))}%` }}
        />
      </div>
    </div>
  );
}

function formatDuration(seconds = 0) {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}m ${secs}s`;
}

export default function PerformanceReport({ data, onNewInterview, onOpenDashboard }) {
  const [showTranscript, setShowTranscript] = useState(false);
  const { report } = data;

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-12">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onOpenDashboard}
          className="inline-flex items-center gap-2 text-sm font-medium text-slate-400 transition-colors hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Dashboard
        </button>

        <button
          type="button"
          onClick={onNewInterview}
          className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-purple-600/25 hover:from-purple-500 hover:to-indigo-500"
        >
          <Sparkles className="h-4 w-4" />
          Practise Again
        </button>
      </div>

      {/* Header */}
      <div className="glass-card-strong mb-6 rounded-3xl p-6 sm:p-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-purple-500/30 bg-purple-500/10 px-3 py-1 text-xs font-semibold text-purple-300">
              Performance Report
            </span>
            <h1 className="mt-3 text-2xl font-bold text-white sm:text-3xl">
              {data.role} Interview Review
            </h1>
            <p className="mt-1.5 text-sm text-slate-400">
              {data.candidate_name} • {data.experience_level} • {data.language} •{" "}
              {formatDuration(data.elapsed_seconds)} • {data.question_count} question(s)
            </p>
          </div>
          <div className="rounded-2xl border border-slate-700/80 bg-slate-900/70 px-4 py-3 text-xs text-slate-300 sm:max-w-xs">
            <div className="mb-1 flex items-center gap-1.5 font-semibold text-cyan-300">
              <Info className="h-3.5 w-3.5" />
              Evaluation Scope
            </div>
            <p className="leading-relaxed text-slate-400">{report.evaluation_note}</p>
          </div>
        </div>

        {/* Scores */}
        <div className="mt-6 grid gap-4 sm:grid-cols-3">
          <ScoreCard label="Overall Score" score={report.overall_score} accent="purple" />
          <ScoreCard label="Technical Knowledge" score={report.technical_score} accent="cyan" />
          <ScoreCard label="Communication" score={report.communication_score} accent="emerald" />
        </div>

        {/* Overall Assessment */}
        <div className="mt-6 rounded-2xl border border-slate-700/80 bg-slate-900/60 p-5">
          <h2 className="text-sm font-semibold text-white">Overall Assessment</h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-300">
            {report.overall_assessment}
          </p>
        </div>
      </div>

      {/* Detailed Sections */}
      <div className="grid gap-5 md:grid-cols-2">
        <div className="glass-card rounded-2xl p-6">
          <div className="mb-4 flex items-center gap-2 text-emerald-300">
            <CheckCircle2 className="h-5 w-5" />
            <h2 className="text-base font-semibold text-white">Strong Points</h2>
          </div>
          <ul className="space-y-2.5 text-sm text-slate-300">
            {report.strong_points.map((item, idx) => (
              <li key={idx} className="flex items-start gap-2.5">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-400" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="glass-card rounded-2xl p-6">
          <div className="mb-4 flex items-center gap-2 text-amber-300">
            <TrendingUp className="h-5 w-5" />
            <h2 className="text-base font-semibold text-white">Areas to Improve</h2>
          </div>
          <ul className="space-y-2.5 text-sm text-slate-300">
            {report.areas_to_improve.map((item, idx) => (
              <li key={idx} className="flex items-start gap-2.5">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-400" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="glass-card rounded-2xl p-6">
          <div className="mb-4 flex items-center gap-2 text-purple-300">
            <Lightbulb className="h-5 w-5" />
            <h2 className="text-base font-semibold text-white">Suggestions for Better Answers</h2>
          </div>
          <ul className="space-y-2.5 text-sm text-slate-300">
            {report.better_answer_suggestions.map((item, idx) => (
              <li key={idx} className="flex items-start gap-2.5">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-purple-400" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="glass-card rounded-2xl p-6">
          <div className="mb-4 flex items-center gap-2 text-cyan-300">
            <Target className="h-5 w-5" />
            <h2 className="text-base font-semibold text-white">Clarity &amp; Structure Feedback</h2>
          </div>
          <p className="text-sm leading-relaxed text-slate-300">
            {report.confidence_clarity_feedback}
          </p>
        </div>
      </div>

      {/* Recommended Topics */}
      <div className="glass-card mt-5 rounded-2xl p-6">
        <div className="mb-4 flex items-center gap-2 text-indigo-300">
          <BookOpen className="h-5 w-5" />
          <h2 className="text-base font-semibold text-white">
            3 Recommended Topics to Revise
          </h2>
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          {report.recommended_topics.slice(0, 3).map((topic, idx) => (
            <div
              key={idx}
              className="rounded-xl border border-indigo-500/25 bg-indigo-500/10 p-4"
            >
              <span className="text-[11px] font-bold uppercase tracking-wider text-indigo-300">
                Topic {idx + 1}
              </span>
              <p className="mt-1.5 text-sm font-medium text-white">{topic}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Transcript Review Accordion */}
      <div className="glass-card mt-5 rounded-2xl overflow-hidden">
        <button
          type="button"
          onClick={() => setShowTranscript((prev) => !prev)}
          className="flex w-full items-center justify-between px-6 py-4 text-left transition-colors hover:bg-slate-800/40"
        >
          <span className="flex items-center gap-2 text-sm font-semibold text-white">
            <MessageSquare className="h-4 w-4 text-purple-400" />
            Review Full Transcript ({data.transcript?.length || 0} messages)
          </span>
          {showTranscript ? (
            <ChevronUp className="h-4 w-4 text-slate-400" />
          ) : (
            <ChevronDown className="h-4 w-4 text-slate-400" />
          )}
        </button>

        {showTranscript && (
          <div className="space-y-3 border-t border-slate-800 p-5">
            {(data.transcript || []).map((msg, idx) => (
              <div
                key={msg.id || idx}
                className={`rounded-xl p-3.5 text-sm ${
                  msg.sender === "user"
                    ? "ml-6 border border-purple-500/30 bg-purple-500/10 text-purple-50"
                    : "mr-6 border border-slate-700/70 bg-slate-900/70 text-slate-200"
                }`}
              >
                <div className="mb-1 text-[11px] font-semibold uppercase tracking-wider opacity-70">
                  {msg.sender === "user" ? data.candidate_name : "PrepTalk Interviewer"}
                </div>
                <p className="whitespace-pre-wrap leading-relaxed">{msg.content}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

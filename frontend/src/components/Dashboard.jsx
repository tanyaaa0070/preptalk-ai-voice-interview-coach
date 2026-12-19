import React, { useEffect, useState } from "react";
import {
  AlertCircle,
  Award,
  CheckCircle2,
  Eye,
  Lightbulb,
  Loader2,
  Mic,
  Trash2,
  TrendingUp,
} from "lucide-react";
import { api } from "../services/api";

function formatDate(isoString) {
  if (!isoString) return "—";
  try {
    return new Date(isoString).toLocaleDateString(undefined, {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  } catch {
    return isoString;
  }
}

function scoreBadgeClass(score) {
  if (score >= 80) return "bg-emerald-500/15 text-emerald-300 border-emerald-500/30";
  if (score >= 60) return "bg-purple-500/15 text-purple-300 border-purple-500/30";
  if (score >= 40) return "bg-amber-500/15 text-amber-300 border-amber-500/30";
  return "bg-rose-500/15 text-rose-300 border-rose-500/30";
}

export default function Dashboard({ onStartInterview, onViewReport }) {
  const [history, setHistory] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState(null);

  const loadHistory = async () => {
    setLoading(true);
    setError("");
    try {
      const data = await api.getHistory();
      setHistory(data);
    } catch (err) {
      setError(err.message || "Failed to load interview history.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadHistory();
  }, []);

  const handleOpenReport = async (sessionId) => {
    setBusyId(sessionId);
    setError("");
    try {
      const detail = await api.getInterview(sessionId);
      onViewReport(detail);
    } catch (err) {
      setError(err.message || "Could not open interview report.");
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (sessionId) => {
    setBusyId(sessionId);
    setError("");
    try {
      await api.deleteInterview(sessionId);
      await loadHistory();
    } catch (err) {
      setError(err.message || "Could not delete interview record.");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12">
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white sm:text-3xl">Your Progress Dashboard</h1>
          <p className="mt-1 text-sm text-slate-400">
            Track completed interviews, average scores, and recurring improvement areas.
          </p>
        </div>

        <button
          type="button"
          onClick={onStartInterview}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-purple-600/25 hover:from-purple-500 hover:to-indigo-500"
        >
          <Mic className="h-4 w-4" />
          New Interview
        </button>
      </div>

      {error && (
        <div className="mb-6 flex items-start gap-2.5 rounded-xl border border-rose-500/40 bg-rose-500/10 p-4 text-sm text-rose-200">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="glass-card flex items-center justify-center rounded-2xl py-20 text-slate-400">
          <Loader2 className="mr-2.5 h-5 w-5 animate-spin text-purple-400" />
          <span>Loading interview history...</span>
        </div>
      ) : (
        <>
          {/* KPI Cards */}
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="glass-card rounded-2xl p-6">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Completed Interviews
                </span>
                <CheckCircle2 className="h-5 w-5 text-emerald-400" />
              </div>
              <p className="mt-3 text-4xl font-extrabold text-white">
                {history?.total_completed ?? 0}
              </p>
            </div>

            <div className="glass-card rounded-2xl p-6">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Average Score
                </span>
                <Award className="h-5 w-5 text-purple-400" />
              </div>
              <p className="mt-3 text-4xl font-extrabold text-purple-300">
                {history?.total_completed ? history.average_score : "—"}
                {history?.total_completed ? (
                  <span className="ml-1 text-base font-medium text-slate-500">/ 100</span>
                ) : null}
              </p>
            </div>

            <div className="glass-card rounded-2xl p-6">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Top Focus Areas
                </span>
                <TrendingUp className="h-5 w-5 text-cyan-400" />
              </div>
              <p className="mt-3 text-sm leading-relaxed text-slate-300">
                {history?.improvement_suggestions?.length
                  ? history.improvement_suggestions[0]
                  : "Complete an interview to unlock personalized insights."}
              </p>
            </div>
          </div>

          {/* Improvement Suggestions */}
          {history?.improvement_suggestions?.length > 0 && (
            <div className="glass-card mt-6 rounded-2xl p-6">
              <div className="mb-3 flex items-center gap-2 text-amber-300">
                <Lightbulb className="h-5 w-5" />
                <h2 className="text-base font-semibold text-white">
                  Improvement Suggestions Across Sessions
                </h2>
              </div>
              <ul className="grid gap-2.5 sm:grid-cols-2">
                {history.improvement_suggestions.map((tip, idx) => (
                  <li
                    key={idx}
                    className="flex items-start gap-2.5 rounded-xl border border-slate-800 bg-slate-900/60 p-3 text-sm text-slate-300"
                  >
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-400" />
                    <span>{tip}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Previous Interviews Table */}
          <div className="glass-card mt-6 overflow-hidden rounded-2xl">
            <div className="border-b border-slate-800/80 px-6 py-4">
              <h2 className="text-base font-semibold text-white">Previous Interview Results</h2>
            </div>

            {!history?.interviews?.length ? (
              <div className="px-6 py-16 text-center">
                <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-purple-500/15 text-purple-300">
                  <Mic className="h-6 w-6" />
                </div>
                <h3 className="text-base font-semibold text-white">No completed interviews yet</h3>
                <p className="mt-1 text-sm text-slate-400">
                  Start your first mock interview to see real scores and tailored feedback here.
                </p>
                <button
                  type="button"
                  onClick={onStartInterview}
                  className="mt-5 inline-flex items-center gap-2 rounded-xl bg-purple-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-purple-500"
                >
                  Start First Interview
                </button>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[680px] text-left text-sm">
                  <thead className="border-b border-slate-800 bg-slate-900/60 text-xs uppercase tracking-wider text-slate-400">
                    <tr>
                      <th className="px-6 py-3.5">Role</th>
                      <th className="px-4 py-3.5">Level</th>
                      <th className="px-4 py-3.5">Language</th>
                      <th className="px-4 py-3.5">Date</th>
                      <th className="px-4 py-3.5">Score</th>
                      <th className="px-6 py-3.5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/70">
                    {history.interviews.map((item) => (
                      <tr
                        key={item.session_id}
                        className="transition-colors hover:bg-slate-800/30"
                      >
                        <td className="px-6 py-4">
                          <div className="font-semibold text-white">{item.role}</div>
                          <div className="text-xs text-slate-500">{item.candidate_name}</div>
                        </td>
                        <td className="px-4 py-4 text-slate-300">{item.experience_level}</td>
                        <td className="px-4 py-4 text-slate-300">{item.language}</td>
                        <td className="px-4 py-4 text-slate-400">
                          {formatDate(item.ended_at || item.started_at)}
                        </td>
                        <td className="px-4 py-4">
                          <span
                            className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-bold ${scoreBadgeClass(
                              item.overall_score ?? 0
                            )}`}
                          >
                            {item.overall_score ?? 0}/100
                          </span>
                        </td>
                        <td className="px-6 py-4 text-right">
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              disabled={busyId === item.session_id}
                              onClick={() => handleOpenReport(item.session_id)}
                              className="inline-flex items-center gap-1.5 rounded-lg border border-purple-500/30 bg-purple-500/10 px-3 py-1.5 text-xs font-medium text-purple-200 hover:bg-purple-500/20 disabled:opacity-50"
                            >
                              <Eye className="h-3.5 w-3.5" />
                              Report
                            </button>
                            <button
                              type="button"
                              disabled={busyId === item.session_id}
                              onClick={() => handleDelete(item.session_id)}
                              title="Delete session"
                              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-700 text-slate-400 hover:border-rose-500/40 hover:bg-rose-500/10 hover:text-rose-300 disabled:opacity-50"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}

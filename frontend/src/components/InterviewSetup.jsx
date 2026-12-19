import React, { useState } from "react";
import {
  AlertCircle,
  ArrowLeft,
  Briefcase,
  Clock,
  Globe,
  Loader2,
  Mic,
  User,
} from "lucide-react";

const ROLES = [
  "Software Engineer",
  "Data Analyst",
  "AI/ML Engineer",
  "HR Interview",
  "Custom",
];

const EXPERIENCE_LEVELS = [
  { value: "Fresher", desc: "Fundamentals, projects & core concepts" },
  { value: "Experienced", desc: "System design, trade-offs & impact" },
];

export default function InterviewSetup({ onBack, onStartSession, isStarting, error }) {
  const [candidateName, setCandidateName] = useState("");
  const [role, setRole] = useState("Software Engineer");
  const [customRole, setCustomRole] = useState("");
  const [experienceLevel, setExperienceLevel] = useState("Fresher");
  const [language, setLanguage] = useState("English");
  const [durationMinutes, setDurationMinutes] = useState(5);
  const [validationError, setValidationError] = useState("");

  const handleSubmit = (event) => {
    event.preventDefault();
    setValidationError("");

    const trimmedName = candidateName.trim();
    if (!trimmedName) {
      setValidationError("Please enter your name to personalize the interview.");
      return;
    }

    if (role === "Custom" && !customRole.trim()) {
      setValidationError("Please specify your custom target role.");
      return;
    }

    onStartSession({
      candidate_name: trimmedName,
      role,
      custom_role: role === "Custom" ? customRole.trim() : undefined,
      experience_level: experienceLevel,
      language,
      duration_minutes: durationMinutes,
    });
  };

  const activeError = validationError || error;

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-14">
      <button
        type="button"
        onClick={onBack}
        disabled={isStarting}
        className="mb-6 inline-flex items-center gap-2 text-sm font-medium text-slate-400 transition-colors hover:text-white disabled:opacity-50"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Home
      </button>

      <div className="glass-card-strong rounded-3xl p-6 shadow-2xl sm:p-10">
        <div className="mb-8">
          <span className="inline-flex items-center gap-2 rounded-full border border-purple-500/30 bg-purple-500/10 px-3 py-1 text-xs font-medium text-purple-300">
            <Mic className="h-3.5 w-3.5" />
            Step 1 of 2
          </span>
          <h1 className="mt-3 text-2xl font-bold text-white sm:text-3xl">
            Configure Your Mock Interview
          </h1>
          <p className="mt-1.5 text-sm text-slate-400">
            PrepTalk adapts every question to your role, experience level, and preferred language.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-7">
          {/* Name */}
          <div>
            <label
              htmlFor="candidate-name"
              className="mb-2 flex items-center gap-2 text-sm font-medium text-slate-200"
            >
              <User className="h-4 w-4 text-purple-400" />
              Your Name
            </label>
            <input
              id="candidate-name"
              type="text"
              value={candidateName}
              onChange={(e) => setCandidateName(e.target.value)}
              placeholder="e.g., Tanya Singh"
              maxLength={100}
              className="w-full rounded-xl border border-slate-700 bg-slate-900/90 px-4 py-3 text-sm text-white placeholder-slate-500 outline-none transition-colors focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20"
            />
          </div>

          {/* Target Role */}
          <div>
            <label className="mb-2.5 flex items-center gap-2 text-sm font-medium text-slate-200">
              <Briefcase className="h-4 w-4 text-purple-400" />
              Target Role
            </label>
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
              {ROLES.map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => setRole(item)}
                  className={`rounded-xl border px-3.5 py-3 text-sm font-medium transition-all ${
                    role === item
                      ? "border-purple-500 bg-purple-500/20 text-white shadow-md shadow-purple-900/30"
                      : "border-slate-700/80 bg-slate-900/70 text-slate-300 hover:border-slate-600 hover:text-white"
                  }`}
                >
                  {item}
                </button>
              ))}
            </div>

            {role === "Custom" && (
              <input
                type="text"
                value={customRole}
                onChange={(e) => setCustomRole(e.target.value)}
                placeholder="Enter role (e.g., Frontend Developer, Product Manager)"
                maxLength={120}
                className="mt-3 w-full rounded-xl border border-purple-500/40 bg-slate-900/90 px-4 py-3 text-sm text-white placeholder-slate-500 outline-none focus:border-purple-400 focus:ring-2 focus:ring-purple-500/20"
              />
            )}
          </div>

          {/* Experience Level */}
          <div>
            <label className="mb-2.5 block text-sm font-medium text-slate-200">
              Experience Level
            </label>
            <div className="grid gap-3 sm:grid-cols-2">
              {EXPERIENCE_LEVELS.map((lvl) => (
                <button
                  key={lvl.value}
                  type="button"
                  onClick={() => setExperienceLevel(lvl.value)}
                  className={`rounded-xl border p-4 text-left transition-all ${
                    experienceLevel === lvl.value
                      ? "border-purple-500 bg-purple-500/15 ring-1 ring-purple-500/30"
                      : "border-slate-700/80 bg-slate-900/70 hover:border-slate-600"
                  }`}
                >
                  <div className="text-sm font-semibold text-white">{lvl.value}</div>
                  <div className="mt-1 text-xs text-slate-400">{lvl.desc}</div>
                </button>
              ))}
            </div>
          </div>

          {/* Language & Duration */}
          <div className="grid gap-6 sm:grid-cols-2">
            <div>
              <label className="mb-2.5 flex items-center gap-2 text-sm font-medium text-slate-200">
                <Globe className="h-4 w-4 text-purple-400" />
                Interview Language
              </label>
              <div className="grid grid-cols-2 gap-2.5">
                {["English", "Hindi"].map((lang) => (
                  <button
                    key={lang}
                    type="button"
                    onClick={() => setLanguage(lang)}
                    className={`rounded-xl border px-4 py-3 text-sm font-medium transition-all ${
                      language === lang
                        ? "border-purple-500 bg-purple-500/20 text-white"
                        : "border-slate-700/80 bg-slate-900/70 text-slate-300 hover:border-slate-600"
                    }`}
                  >
                    {lang}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="mb-2.5 flex items-center gap-2 text-sm font-medium text-slate-200">
                <Clock className="h-4 w-4 text-purple-400" />
                Duration
              </label>
              <div className="grid grid-cols-2 gap-2.5">
                {[5, 10].map((mins) => (
                  <button
                    key={mins}
                    type="button"
                    onClick={() => setDurationMinutes(mins)}
                    className={`rounded-xl border px-4 py-3 text-sm font-medium transition-all ${
                      durationMinutes === mins
                        ? "border-purple-500 bg-purple-500/20 text-white"
                        : "border-slate-700/80 bg-slate-900/70 text-slate-300 hover:border-slate-600"
                    }`}
                  >
                    {mins} minutes
                  </button>
                ))}
              </div>
            </div>
          </div>

          {activeError && (
            <div className="flex items-start gap-2.5 rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
              <span>{activeError}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={isStarting}
            className="flex w-full items-center justify-center gap-2.5 rounded-2xl bg-gradient-to-r from-purple-600 to-indigo-600 px-6 py-4 text-base font-semibold text-white shadow-xl shadow-purple-600/25 transition-all hover:from-purple-500 hover:to-indigo-500 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isStarting ? (
              <>
                <Loader2 className="h-5 w-5 animate-spin" />
                <span>Starting AI Interviewer...</span>
              </>
            ) : (
              <>
                <Mic className="h-5 w-5" />
                <span>Begin Live Interview</span>
              </>
            )}
          </button>
          <p className="text-center text-xs text-slate-500">
            Microphone permission will be requested inside the interview room. Text input fallback is always available.
          </p>
        </form>
      </div>
    </div>
  );
}

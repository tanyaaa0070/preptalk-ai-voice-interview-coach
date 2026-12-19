import React from "react";
import {
  ArrowRight,
  BarChart3,
  Brain,
  Globe,
  MessageSquareText,
  Mic,
  ShieldCheck,
  Volume2,
} from "lucide-react";

const FEATURES = [
  {
    icon: Mic,
    title: "Real Voice Conversations",
    description:
      "Speak naturally through your microphone. Browser speech-to-text captures your answer and plays back AI follow-ups aloud.",
  },
  {
    icon: Brain,
    title: "Adaptive Follow-Up Questions",
    description:
      "Powered by Gemini AI, PrepTalk listens to what you actually say, probes deeper, and avoids repeating questions or spoiling answers.",
  },
  {
    icon: BarChart3,
    title: "Evidence-Based Feedback",
    description:
      "Receive a structured report covering technical depth, communication clarity, strengths, gaps, and 3 concrete topics to revise.",
  },
  {
    icon: Globe,
    title: "English & Hindi Support",
    description:
      "Practise Software Engineering, Data Analyst, AI/ML, HR, or custom roles in English or Hindi at Fresher or Experienced level.",
  },
];

export default function LandingPage({ onStart, onOpenDashboard, backendStatus }) {
  return (
    <div className="mx-auto max-w-6xl px-4 pb-20 pt-10 sm:px-6 sm:pt-16">
      {/* Hero Section */}
      <section className="relative overflow-hidden rounded-3xl border border-purple-500/20 bg-gradient-to-b from-[#111936]/90 to-[#0b1124]/95 p-8 shadow-2xl shadow-purple-950/30 sm:p-12 lg:p-16">
        <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-purple-600/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 -left-24 h-72 w-72 rounded-full bg-indigo-600/20 blur-3xl" />

        <div className="relative z-10 grid items-center gap-10 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-purple-400/30 bg-purple-500/10 px-3.5 py-1.5 text-xs font-medium text-purple-200">
              <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
              <span>AI Voice Interview Coach</span>
            </div>

            <h1 className="text-4xl font-extrabold tracking-tight text-white sm:text-5xl lg:text-6xl">
              PrepTalk
              <span className="mt-2 block bg-gradient-to-r from-purple-300 via-fuchsia-300 to-cyan-300 bg-clip-text text-2xl font-bold text-transparent sm:text-3xl lg:text-4xl">
                Speak. Practise. Improve. Get Interview Ready.
              </span>
            </h1>

            <p className="mt-6 max-w-2xl text-base leading-relaxed text-slate-300 sm:text-lg">
              Practise real mock interviews by speaking out loud. Get dynamic follow-up questions
              tailored to your role and experience, instant voice playback, and an honest
              performance report grounded strictly in your actual answers.
            </p>

            {backendStatus && !backendStatus.gemini_configured && (
              <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-200">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
                <span>
                  Backend is running, but <code className="rounded bg-black/30 px-1.5 py-0.5 text-xs">GEMINI_API_KEY</code> is not set yet. Add it to your <code className="rounded bg-black/30 px-1.5 py-0.5 text-xs">.env</code> file before starting an interview.
                </span>
              </div>
            )}

            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
              <button
                type="button"
                onClick={onStart}
                className="group inline-flex items-center justify-center gap-2.5 rounded-2xl bg-gradient-to-r from-purple-600 to-indigo-600 px-7 py-4 text-base font-semibold text-white shadow-xl shadow-purple-600/30 transition-all hover:from-purple-500 hover:to-indigo-500 hover:shadow-purple-500/40"
              >
                <Mic className="h-5 w-5" />
                <span>Start Interview</span>
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </button>

              <button
                type="button"
                onClick={onOpenDashboard}
                className="inline-flex items-center justify-center gap-2 rounded-2xl border border-slate-700 bg-slate-900/70 px-6 py-4 text-base font-medium text-slate-200 transition-colors hover:border-purple-500/40 hover:bg-slate-800"
              >
                <BarChart3 className="h-5 w-5 text-purple-300" />
                <span>View Dashboard</span>
              </button>
            </div>
          </div>

          {/* Interactive preview card */}
          <div className="lg:col-span-5">
            <div className="glass-card-strong rounded-2xl p-6 shadow-xl">
              <div className="mb-4 flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-purple-300">
                  Live Session Preview
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-2.5 py-1 text-xs font-medium text-emerald-300">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                  Voice Ready
                </span>
              </div>

              <div className="space-y-3">
                <div className="rounded-xl border border-slate-700/70 bg-slate-900/80 p-3.5">
                  <div className="mb-1 flex items-center gap-1.5 text-xs font-medium text-purple-300">
                    <Volume2 className="h-3.5 w-3.5" />
                    AI Interviewer
                  </div>
                  <p className="text-sm leading-relaxed text-slate-200">
                    &ldquo;Walk me through a project where you had to optimize performance. What
                    bottleneck did you find first?&rdquo;
                  </p>
                </div>

                <div className="ml-6 rounded-xl border border-purple-500/30 bg-purple-500/10 p-3.5">
                  <div className="mb-1 flex items-center gap-1.5 text-xs font-medium text-cyan-300">
                    <MessageSquareText className="h-3.5 w-3.5" />
                    You (Speaking)
                  </div>
                  <p className="text-sm leading-relaxed text-slate-200">
                    &ldquo;Our API endpoint was slow because of repeated database queries inside a
                    loop, so I refactored it with a single join...&rdquo;
                  </p>
                </div>
              </div>

              <div className="mt-5 flex items-center justify-between rounded-xl border border-slate-800 bg-slate-950/60 px-4 py-3 text-xs text-slate-400">
                <span>Text fallback always available</span>
                <span className="font-semibold text-purple-300">EN • HI</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Feature Cards */}
      <section className="mt-14">
        <div className="mb-8 text-center">
          <h2 className="text-2xl font-bold text-white sm:text-3xl">
            Designed for Real Interview Confidence
          </h2>
          <p className="mt-2 text-sm text-slate-400 sm:text-base">
            Everything you need to practise speaking clearly and thinking on your feet.
          </p>
        </div>

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {FEATURES.map(({ icon: Icon, title, description }) => (
            <div
              key={title}
              className="glass-card group rounded-2xl p-6 transition-all duration-200 hover:-translate-y-1 hover:border-purple-500/40"
            >
              <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-purple-500/15 text-purple-300 ring-1 ring-purple-500/25 transition-colors group-hover:bg-purple-500/25">
                <Icon className="h-5 w-5" />
              </div>
              <h3 className="text-base font-semibold text-white">{title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-400">{description}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

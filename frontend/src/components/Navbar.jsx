import React from "react";
import { LayoutDashboard, Mic, Sparkles } from "lucide-react";

export default function Navbar({ currentView, onNavigate, disabled = false }) {
  return (
    <header className="sticky top-0 z-40 border-b border-slate-800/80 bg-[#080d1d]/80 backdrop-blur-xl">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6">
        <button
          type="button"
          onClick={() => !disabled && onNavigate("landing")}
          disabled={disabled}
          className="flex items-center gap-2.5 text-left transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
        >
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-purple-500 to-indigo-600 shadow-lg shadow-purple-500/25">
            <Mic className="h-5 w-5 text-white" />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="text-lg font-bold tracking-tight text-white">PrepTalk</span>
              <span className="hidden rounded-full border border-purple-500/30 bg-purple-500/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-purple-300 sm:inline-block">
                AI Coach
              </span>
            </div>
            <p className="hidden text-[11px] text-slate-400 sm:block">
              Voice Interview Practice
            </p>
          </div>
        </button>

        <nav className="flex items-center gap-2">
          <button
            type="button"
            disabled={disabled}
            onClick={() => onNavigate("dashboard")}
            className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-sm font-medium transition-all disabled:cursor-not-allowed disabled:opacity-50 ${
              currentView === "dashboard"
                ? "bg-purple-500/20 text-purple-200 ring-1 ring-purple-500/40"
                : "text-slate-300 hover:bg-slate-800/80 hover:text-white"
            }`}
          >
            <LayoutDashboard className="h-4 w-4" />
            <span>Dashboard</span>
          </button>

          <button
            type="button"
            disabled={disabled}
            onClick={() => onNavigate("setup")}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-lg shadow-purple-600/25 transition-all hover:from-purple-500 hover:to-indigo-500 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Sparkles className="h-4 w-4" />
            <span>Start Interview</span>
          </button>
        </nav>
      </div>
    </header>
  );
}

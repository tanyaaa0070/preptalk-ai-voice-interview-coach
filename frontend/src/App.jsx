import React, { useEffect, useState } from "react";
import Dashboard from "./components/Dashboard";
import InterviewSetup from "./components/InterviewSetup";
import LandingPage from "./components/LandingPage";
import LiveInterview from "./components/LiveInterview";
import Navbar from "./components/Navbar";
import PerformanceReport from "./components/PerformanceReport";
import { api } from "./services/api";

export default function App() {
  const [view, setView] = useState("landing"); // landing | setup | interview | report | dashboard
  const [activeSession, setActiveSession] = useState(null);
  const [reportData, setReportData] = useState(null);
  const [isStarting, setIsStarting] = useState(false);
  const [startError, setStartError] = useState("");
  const [backendStatus, setBackendStatus] = useState(null);

  useEffect(() => {
    api
      .health()
      .then((status) => setBackendStatus(status))
      .catch(() => setBackendStatus(null));
  }, []);

  const handleStartSession = async (payload) => {
    setIsStarting(true);
    setStartError("");
    try {
      const session = await api.startInterview(payload);
      setActiveSession(session);
      setReportData(null);
      setView("interview");
    } catch (err) {
      setStartError(
        err.message ||
          "Could not start the interview. Please check that the backend server and Gemini API key are configured."
      );
    } finally {
      setIsStarting(false);
    }
  };

  const handleInterviewEnded = (completedReport) => {
    setReportData(completedReport);
    setActiveSession(null);
    setView("report");
  };

  const handleViewReport = (detail) => {
    setReportData(detail);
    setView("report");
  };

  return (
    <div className="bg-grid-pattern min-h-screen flex flex-col">
      <Navbar
        currentView={view}
        onNavigate={(target) => {
          setStartError("");
          setView(target);
        }}
        disabled={view === "interview"}
      />

      <main className="flex-1">
        {view === "landing" && (
          <LandingPage
            onStart={() => setView("setup")}
            onOpenDashboard={() => setView("dashboard")}
            backendStatus={backendStatus}
          />
        )}

        {view === "setup" && (
          <InterviewSetup
            onBack={() => setView("landing")}
            onStartSession={handleStartSession}
            isStarting={isStarting}
            error={startError}
          />
        )}

        {view === "interview" && activeSession && (
          <LiveInterview
            session={activeSession}
            onInterviewEnded={handleInterviewEnded}
          />
        )}

        {view === "report" && reportData && (
          <PerformanceReport
            data={reportData}
            onNewInterview={() => setView("setup")}
            onOpenDashboard={() => setView("dashboard")}
          />
        )}

        {view === "dashboard" && (
          <Dashboard
            onStartInterview={() => setView("setup")}
            onViewReport={handleViewReport}
          />
        )}
      </main>

      <footer className="border-t border-slate-800/70 py-5 text-center text-xs text-slate-500">
        PrepTalk – AI Voice Interview Coach • Powered by FastAPI, React &amp; Gemini API
      </footer>
    </div>
  );
}

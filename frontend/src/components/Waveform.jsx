import React from "react";

const BAR_HEIGHTS = [18, 32, 46, 28, 56, 42, 60, 34, 48, 24, 38, 20];

export default function Waveform({ active = false, mode = "listening" }) {
  const colorClass =
    mode === "speaking"
      ? "from-cyan-400 to-purple-400"
      : "from-purple-400 via-fuchsia-400 to-indigo-400";

  return (
    <div
      className="flex items-center justify-center gap-1.5 h-16 px-4"
      aria-label={active ? `Audio waveform ${mode}` : "Audio waveform idle"}
    >
      {BAR_HEIGHTS.map((height, idx) => (
        <span
          key={idx}
          className={`w-1.5 rounded-full bg-gradient-to-t ${colorClass} transition-all duration-300 ${
            active ? "animate-wave-bar opacity-100" : "opacity-25"
          }`}
          style={{
            height: active ? `${height}px` : "10px",
            animationDelay: `${(idx % 6) * 0.12}s`,
            animationDuration: mode === "speaking" ? "0.9s" : "1.1s",
          }}
        />
      ))}
    </div>
  );
}

import { useCallback, useEffect, useRef, useState } from "react";

export function useSpeechSynthesis({ language = "English" } = {}) {
  const [isSupported] = useState(
    () => typeof window !== "undefined" && "speechSynthesis" in window
  );
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const voicesRef = useRef([]);

  useEffect(() => {
    if (!isSupported) return undefined;

    const loadVoices = () => {
      voicesRef.current = window.speechSynthesis.getVoices() || [];
    };
    loadVoices();
    window.speechSynthesis.onvoiceschanged = loadVoices;

    return () => {
      window.speechSynthesis.onvoiceschanged = null;
      window.speechSynthesis.cancel();
    };
  }, [isSupported]);

  const stop = useCallback(() => {
    if (!isSupported) return;
    try {
      window.speechSynthesis.cancel();
    } catch {
      // ignore
    }
    setIsSpeaking(false);
  }, [isSupported]);

  const speak = useCallback(
    (text, overrideLang) => {
      if (!isSupported || isMuted || !text?.trim()) {
        setIsSpeaking(false);
        return;
      }

      try {
        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(text.trim());
        const targetLang = overrideLang || language;
        const langPrefix = targetLang === "Hindi" ? "hi" : "en";
        utterance.lang = targetLang === "Hindi" ? "hi-IN" : "en-US";
        utterance.rate = targetLang === "Hindi" ? 0.96 : 1.0;
        utterance.pitch = 1.0;

        const voices = voicesRef.current.length
          ? voicesRef.current
          : window.speechSynthesis.getVoices();

        const preferredVoice =
          voices.find(
            (v) =>
              v.lang.toLowerCase().startsWith(langPrefix) &&
              /google|natural|aria|neerja|swara|heera|samantha/i.test(v.name)
          ) || voices.find((v) => v.lang.toLowerCase().startsWith(langPrefix));

        if (preferredVoice) {
          utterance.voice = preferredVoice;
        }

        utterance.onstart = () => setIsSpeaking(true);
        utterance.onend = () => setIsSpeaking(false);
        utterance.onerror = () => setIsSpeaking(false);

        setIsSpeaking(true);
        window.speechSynthesis.speak(utterance);
      } catch {
        setIsSpeaking(false);
      }
    },
    [isSupported, isMuted, language]
  );

  const toggleMute = useCallback(() => {
    setIsMuted((prev) => {
      const next = !prev;
      if (next && isSupported) {
        try {
          window.speechSynthesis.cancel();
        } catch {
          // ignore
        }
        setIsSpeaking(false);
      }
      return next;
    });
  }, [isSupported]);

  return {
    isSupported,
    isSpeaking,
    isMuted,
    speak,
    stop,
    toggleMute,
  };
}

import { useCallback, useEffect, useRef, useState } from "react";

const getSpeechRecognitionConstructor = () => {
  if (typeof window === "undefined") return null;
  return window.SpeechRecognition || window.webkitSpeechRecognition || null;
};

export function useSpeechRecognition({ language = "English", onFinalTranscript } = {}) {
  const [isSupported] = useState(() => Boolean(getSpeechRecognitionConstructor()));
  const [isListening, setIsListening] = useState(false);
  const [interimTranscript, setInterimTranscript] = useState("");
  const [finalTranscript, setFinalTranscript] = useState("");
  const [permissionState, setPermissionState] = useState("unknown"); // unknown | granted | denied
  const [error, setError] = useState("");

  const recognitionRef = useRef(null);
  const finalBufferRef = useRef("");
  const onFinalRef = useRef(onFinalTranscript);

  useEffect(() => {
    onFinalRef.current = onFinalTranscript;
  }, [onFinalTranscript]);

  const stopListening = useCallback(() => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // ignore if already stopped
      }
    }
    setIsListening(false);
  }, []);

  const resetTranscript = useCallback(() => {
    finalBufferRef.current = "";
    setFinalTranscript("");
    setInterimTranscript("");
    setError("");
  }, []);

  const requestMicrophonePermission = useCallback(async () => {
    if (!navigator?.mediaDevices?.getUserMedia) {
      return isSupported;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      stream.getTracks().forEach((track) => track.stop());
      setPermissionState("granted");
      setError("");
      return true;
    } catch (err) {
      const name = err?.name || "";
      if (name === "NotAllowedError" || name === "PermissionDeniedError") {
        setPermissionState("denied");
        setError(
          "Microphone access was denied. Please allow microphone permissions in your browser settings or use the text input below."
        );
      } else if (name === "NotFoundError") {
        setPermissionState("denied");
        setError("No microphone was detected on this device. Please use the text input below.");
      } else {
        setError("Could not access the microphone. You can continue using the text input below.");
      }
      return false;
    }
  }, [isSupported]);

  const startListening = useCallback(async () => {
    setError("");
    const SpeechRecognition = getSpeechRecognitionConstructor();
    if (!SpeechRecognition) {
      setError(
        "Speech recognition is not supported in this browser. Try Chrome or Edge, or use the text input below."
      );
      return false;
    }

    if (permissionState !== "granted") {
      const ok = await requestMicrophonePermission();
      if (!ok) return false;
    }

    // Stop any existing instance
    if (recognitionRef.current) {
      try {
        recognitionRef.current.abort();
      } catch {
        // ignore
      }
    }

    const recognition = new SpeechRecognition();
    recognition.lang = language === "Hindi" ? "hi-IN" : "en-IN";
    recognition.interimResults = true;
    recognition.continuous = true;
    recognition.maxAlternatives = 1;

    finalBufferRef.current = "";
    setFinalTranscript("");
    setInterimTranscript("");

    recognition.onstart = () => {
      setIsListening(true);
      setError("");
    };

    recognition.onresult = (event) => {
      let interim = "";
      let addedFinal = "";
      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        const transcript = event.results[i][0]?.transcript || "";
        if (event.results[i].isFinal) {
          addedFinal += transcript;
        } else {
          interim += transcript;
        }
      }
      if (addedFinal) {
        finalBufferRef.current = `${finalBufferRef.current} ${addedFinal}`.trim();
        setFinalTranscript(finalBufferRef.current);
      }
      setInterimTranscript(interim.trim());
    };

    recognition.onerror = (event) => {
      const code = event?.error;
      if (code === "not-allowed" || code === "service-not-allowed") {
        setPermissionState("denied");
        setError(
          "Microphone permission denied. Please enable microphone access or use the text input fallback."
        );
      } else if (code === "no-speech") {
        setError("No speech detected. Try speaking closer to your microphone or type your answer.");
      } else if (code === "audio-capture") {
        setError("Audio capture failed. Check your microphone or use the text input fallback.");
      } else if (code === "network") {
        setError("Speech recognition network error. You can continue using the text input below.");
      } else if (code !== "aborted") {
        setError(`Speech recognition error (${code}). You can type your answer instead.`);
      }
      setIsListening(false);
    };

    recognition.onend = () => {
      setIsListening(false);
      setInterimTranscript("");
      const combined = finalBufferRef.current.trim();
      if (combined && onFinalRef.current) {
        onFinalRef.current(combined);
      }
    };

    recognitionRef.current = recognition;
    try {
      recognition.start();
      return true;
    } catch {
      setIsListening(false);
      setError("Unable to start voice recognition. Please try again or type your response.");
      return false;
    }
  }, [language, permissionState, requestMicrophonePermission]);

  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch {
          // ignore
        }
      }
    };
  }, []);

  return {
    isSupported,
    isListening,
    interimTranscript,
    finalTranscript,
    permissionState,
    error,
    setError,
    startListening,
    stopListening,
    resetTranscript,
    requestMicrophonePermission,
  };
}

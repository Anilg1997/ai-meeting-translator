import React, { useState, useEffect, useCallback } from "react";

interface TranslationDisplay {
  id: number;
  originalText: string;
  translatedText: string;
  targetLanguage: string;
  timestamp: number;
}

interface TranscriptionDisplay {
  id: number;
  text: string;
  isFinal: boolean;
  timestamp: number;
}

export default function App() {
  const [translations, setTranslations] = useState<TranslationDisplay[]>([]);
  const [currentTranscript, setCurrentTranscript] =
    useState<TranscriptionDisplay | null>(null);

  const handleMessage = useCallback((event: MessageEvent) => {
    const { type, payload } = event.data;

    switch (type) {
      case "SHOW_TRANSLATION": {
        const { translatedText, originalText, targetLanguage } = payload;
        setTranslations((prev) =>
          [
            ...prev.slice(-4), // Keep last 4 translations
            {
              id: Date.now(),
              originalText,
              translatedText,
              targetLanguage,
              timestamp: Date.now(),
            },
          ].slice(-5)
        );
        break;
      }

      case "SHOW_TRANSCRIPTION": {
        const { text, isFinal } = payload;
        setCurrentTranscript({
          id: Date.now(),
          text,
          isFinal,
          timestamp: Date.now(),
        });
        if (isFinal) {
          // Keep the final transcription visible for a moment
          setTimeout(() => setCurrentTranscript(null), 3000);
        }
        break;
      }
    }
  }, []);

  useEffect(() => {
    window.addEventListener("message", handleMessage);
    return () => window.removeEventListener("message", handleMessage);
  }, [handleMessage]);

  return (
    <div
      style={{
        padding: 12,
        fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
        color: "#fff",
        fontSize: 18,
        height: "100%",
        display: "flex",
        flexDirection: "column-reverse",
        background: "linear-gradient(to top, rgba(0,0,0,0.85) 60%, transparent)",
        borderRadius: 12,
        overflow: "hidden",
      }}
    >
      {/* Current transcription (interim) */}
      {currentTranscript && !currentTranscript.isFinal && (
        <div
          style={{
            padding: "4px 8px",
            marginBottom: 4,
            color: "rgba(255,255,255,0.6)",
            fontStyle: "italic",
            fontSize: 14,
            animation: "fadeIn 0.2s ease",
          }}
        >
          {currentTranscript.text}
        </div>
      )}

      {/* Translations */}
      {translations.map((t) => (
        <div
          key={t.id}
          style={{
            padding: "6px 10px",
            marginBottom: 4,
            borderRadius: 8,
            backgroundColor: "rgba(124, 124, 255, 0.2)",
            borderLeft: "3px solid #7c7cff",
            animation: "slideIn 0.3s ease",
          }}
        >
          <div style={{ fontWeight: 600, marginBottom: 2 }}>{t.translatedText}</div>
          <div
            style={{
              fontSize: 12,
              color: "rgba(255,255,255,0.5)",
              fontWeight: 400,
            }}
          >
            {t.originalText}
          </div>
        </div>
      ))}

      {/* Keyframe animations */}
      <style>{`
        @keyframes fadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        @keyframes slideIn {
          from {
            opacity: 0;
            transform: translateY(10px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
      `}</style>
    </div>
  );
}

import React, { useState, useEffect } from "react";
import { loadSettings, saveSettings } from "../utils/storage";
import { sendToBackground } from "../utils/messaging";
import type { CaptureState, ExtensionSettings } from "../types";

const LANGUAGES = [
  { code: "en", label: "English" },
  { code: "es", label: "Spanish" },
  { code: "fr", label: "French" },
  { code: "de", label: "German" },
  { code: "pt", label: "Portuguese" },
  { code: "ja", label: "Japanese" },
  { code: "ko", label: "Korean" },
  { code: "zh", label: "Chinese (Simplified)" },
  { code: "ar", label: "Arabic" },
  { code: "hi", label: "Hindi" },
  { code: "ru", label: "Russian" },
  { code: "it", label: "Italian" },
  { code: "te", label: "Telugu" },
];

export default function App() {
  const [settings, setSettings] = useState<ExtensionSettings | null>(null);
  const [captureState, setCaptureState] = useState<CaptureState>({
    isCapturing: false,
    tabId: null,
    startTime: null,
    platform: "unknown",
  });

  useEffect(() => {
    loadSettings().then(setSettings);
    chrome.tabs.query({ active: true, currentWindow: true }, async ([tab]) => {
      const state = (await sendToBackground({
        type: "CAPTURE_STATUS",
        payload: {},
      })) as CaptureState;
      if (state) setCaptureState(state);
    });
  }, []);

  const handleToggleCapture = async () => {
    const [tab] = await chrome.tabs.query({
      active: true,
      currentWindow: true,
    });
    if (!tab.id) return;

    if (captureState.isCapturing) {
      await sendToBackground({ type: "STOP_CAPTURE", payload: {} });
      setCaptureState((prev) => ({
        ...prev,
        isCapturing: false,
        tabId: null,
        startTime: null,
      }));
    } else {
      await sendToBackground({
        type: "START_CAPTURE",
        payload: { tabId: tab.id },
      });
      setCaptureState((prev) => ({
        ...prev,
        isCapturing: true,
        tabId: tab.id ?? null,
        startTime: Date.now(),
      }));
    }
  };

  if (!settings) {
    return <div style={{ padding: 16 }}>Loading...</div>;
  }

  return (
    <div style={{ padding: 16 }}>
      {/* Header */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          marginBottom: 20,
        }}
      >
        <h1 style={{ fontSize: 18, fontWeight: 700, color: "#fff" }}>
          AI Translator
        </h1>
        <a
          href="#"
          onClick={(e) => {
            e.preventDefault();
            chrome.runtime.openOptionsPage();
          }}
          style={{
            fontSize: 13,
            color: "#7c7cff",
            textDecoration: "none",
          }}
        >
          Settings
        </a>
      </div>

      {/* Source Language */}
      <div style={{ marginBottom: 12 }}>
        <label
          style={{
            display: "block",
            fontSize: 12,
            color: "#888",
            marginBottom: 4,
          }}
        >
          From Language (leave empty for auto-detect)
        </label>
        <select
          value={settings.sourceLanguage}
          onChange={(e) => {
            const newVal = e.target.value;
            setSettings((prev) =>
              prev ? { ...prev, sourceLanguage: newVal } : prev
            );
            saveSettings({ sourceLanguage: newVal });
          }}
          style={selectStyle}
        >
          <option value="">Auto-detect</option>
          {LANGUAGES.filter((l) => l.code !== settings.targetLanguage).map(
            (l) => (
              <option key={l.code} value={l.code}>
                {l.label}
              </option>
            )
          )}
        </select>
      </div>

      {/* Target Language */}
      <div style={{ marginBottom: 20 }}>
        <label
          style={{
            display: "block",
            fontSize: 12,
            color: "#888",
            marginBottom: 4,
          }}
        >
          Translate To
        </label>
        <select
          value={settings.targetLanguage}
          onChange={(e) => {
            const newVal = e.target.value;
            setSettings((prev) =>
              prev ? { ...prev, targetLanguage: newVal } : prev
            );
            saveSettings({ targetLanguage: newVal });
          }}
          style={selectStyle}
        >
          {LANGUAGES.filter((l) => l.code !== settings.sourceLanguage).map(
            (l) => (
              <option key={l.code} value={l.code}>
                {l.label}
              </option>
            )
          )}
        </select>
      </div>

      {/* Capture Button */}
      <button
        onClick={handleToggleCapture}
        style={{
          width: "100%",
          padding: "12px 16px",
          border: "none",
          borderRadius: 8,
          fontWeight: 600,
          fontSize: 15,
          cursor: "pointer",
          backgroundColor: captureState.isCapturing ? "#e74c3c" : "#2ecc71",
          color: "#fff",
          transition: "background-color 0.2s ease",
        }}
      >
        {captureState.isCapturing ? "⏹ Stop Translation" : "▶ Start Translation"}
      </button>

      {/* Status */}
      {captureState.isCapturing && (
        <div
          style={{
            marginTop: 12,
            padding: "8px 12px",
            borderRadius: 6,
            backgroundColor: "rgba(46, 204, 113, 0.15)",
            fontSize: 12,
            color: "#2ecc71",
            textAlign: "center",
          }}
        >
          Translating {captureState.platform} into {settings.targetLanguage}
        </div>
      )}
    </div>
  );
}

const selectStyle: React.CSSProperties = {
  width: "100%",
  padding: "8px 12px",
  borderRadius: 6,
  border: "1px solid #333",
  backgroundColor: "#16213e",
  color: "#e0e0e0",
  fontSize: 14,
  outline: "none",
};

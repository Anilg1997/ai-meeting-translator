import React, { useState, useEffect } from "react";
import { loadSettings, saveSettings } from "../utils/storage";
import type { ExtensionSettings } from "../types";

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

const PLATFORMS: {
  key: ExtensionSettings["autoActivatePlatforms"][number];
  label: string;
}[] = [
  { key: "google-meet", label: "Google Meet" },
  { key: "zoom", label: "Zoom" },
  { key: "teams", label: "Microsoft Teams" },
];

export default function App() {
  const [settings, setSettings] = useState<ExtensionSettings | null>(null);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    loadSettings().then(setSettings);
  }, []);

  if (!settings) {
    return <div>Loading...</div>;
  }

  const update = (partial: Partial<ExtensionSettings>) => {
    setSettings((prev) => (prev ? { ...prev, ...partial } : prev));
  };

  const handleSave = async () => {
    if (!settings) return;
    await saveSettings(settings);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  return (
    <div>
      <h1 style={{ fontSize: 24, fontWeight: 700, marginBottom: 24, color: "#fff" }}>
        Settings
      </h1>

      {/* Backend Configuration */}
      <section style={{ marginBottom: 24 }}>
        <h2 style={{ fontSize: 16, fontWeight: 600, marginBottom: 12, color: "#ccc" }}>
          Backend Connection
        </h2>

        <div style={{ marginBottom: 12 }}>
          <label style={labelStyle}>WebSocket URL</label>
          <input
            type="text"
            value={settings.backendUrl}
            onChange={(e) => update({ backendUrl: e.target.value })}
            style={inputStyle}
            placeholder="ws://localhost:8000/ws"
          />
        </div>

        <div style={{ marginBottom: 12 }}>
          <label style={labelStyle}>API Key</label>
          <input
            type="password"
            value={settings.apiKey}
            onChange={(e) => update({ apiKey: e.target.value })}
            style={inputStyle}
            placeholder="Enter your API key"
          />
        </div>
      </section>

      {/* Translation Settings */}
      <section style={{ marginBottom: 24 }}>
        <h2 style={{ fontSize: 16, fontWeight: 600, marginBottom: 12, color: "#ccc" }}>
          Translation
        </h2>

        <div style={{ marginBottom: 12 }}>
          <label style={labelStyle}>Source Language (optional)</label>
          <select
            value={settings.sourceLanguage}
            onChange={(e) => update({ sourceLanguage: e.target.value })}
            style={inputStyle}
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

        <div style={{ marginBottom: 12 }}>
          <label style={labelStyle}>Target Language</label>
          <select
            value={settings.targetLanguage}
            onChange={(e) => update({ targetLanguage: e.target.value })}
            style={inputStyle}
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

        <div style={{ marginBottom: 12 }}>
          <label style={labelStyle}>Enable Text-to-Speech</label>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <input
              type="checkbox"
              checked={settings.enableTTS}
              onChange={(e) => update({ enableTTS: e.target.checked })}
            />
            <span style={{ fontSize: 13, color: "#888" }}>
              Play translated audio aloud
            </span>
          </div>
        </div>
      </section>

      {/* Overlay Appearance */}
      <section style={{ marginBottom: 24 }}>
        <h2 style={{ fontSize: 16, fontWeight: 600, marginBottom: 12, color: "#ccc" }}>
          Overlay Appearance
        </h2>

        <div style={{ marginBottom: 12 }}>
          <label style={labelStyle}>
            Opacity: {Math.round(settings.overlayOpacity * 100)}%
          </label>
          <input
            type="range"
            min="0.1"
            max="1.0"
            step="0.05"
            value={settings.overlayOpacity}
            onChange={(e) => update({ overlayOpacity: parseFloat(e.target.value) })}
            style={{ width: "100%" }}
          />
        </div>

        <div style={{ marginBottom: 12 }}>
          <label style={labelStyle}>Font Size: {settings.fontSize}px</label>
          <input
            type="range"
            min="12"
            max="32"
            step="1"
            value={settings.fontSize}
            onChange={(e) => update({ fontSize: parseInt(e.target.value) })}
            style={{ width: "100%" }}
          />
        </div>
      </section>

      {/* Auto-Activate Platforms */}
      <section style={{ marginBottom: 24 }}>
        <h2 style={{ fontSize: 16, fontWeight: 600, marginBottom: 12, color: "#ccc" }}>
          Auto-Activate On
        </h2>

        {PLATFORMS.map((platform) => (
          <div
            key={platform.key}
            style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}
          >
            <input
              type="checkbox"
              checked={settings.autoActivatePlatforms.includes(platform.key)}
              onChange={(e) => {
                if (e.target.checked) {
                  update({
                    autoActivatePlatforms: [
                      ...settings.autoActivatePlatforms,
                      platform.key,
                    ],
                  });
                } else {
                  update({
                    autoActivatePlatforms: settings.autoActivatePlatforms.filter(
                      (p) => p !== platform.key
                    ),
                  });
                }
              }}
            />
            <span style={{ fontSize: 13, color: "#ccc" }}>{platform.label}</span>
          </div>
        ))}
      </section>

      {/* Save Button */}
      <button
        onClick={handleSave}
        style={{
          width: "100%",
          padding: "12px 16px",
          border: "none",
          borderRadius: 8,
          fontWeight: 600,
          fontSize: 15,
          cursor: "pointer",
          backgroundColor: saved ? "#2ecc71" : "#7c7cff",
          color: "#fff",
          transition: "background-color 0.2s ease",
        }}
      >
        {saved ? "✓ Saved!" : "Save Settings"}
      </button>
    </div>
  );
}

const labelStyle: React.CSSProperties = {
  display: "block",
  fontSize: 12,
  color: "#888",
  marginBottom: 4,
};

const inputStyle: React.CSSProperties = {
  width: "100%",
  padding: "8px 12px",
  borderRadius: 6,
  border: "1px solid #333",
  backgroundColor: "#16213e",
  color: "#e0e0e0",
  fontSize: 14,
  outline: "none",
};

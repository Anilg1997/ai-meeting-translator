// ─── Message Types ───────────────────────────────────────────────────────────

export type MessageType =
  | "AUDIO_CHUNK"
  | "TRANSCRIPTION"
  | "TRANSLATION"
  | "START_CAPTURE"
  | "STOP_CAPTURE"
  | "CAPTURE_STATUS"
  | "SETTINGS_UPDATED"
  | "ERROR";

export interface ChromeMessage {
  type: MessageType;
  payload: unknown;
}

export interface AudioChunkMessage extends ChromeMessage {
  type: "AUDIO_CHUNK";
  payload: {
    data: ArrayBuffer;
    sampleRate: number;
    timestamp: number;
  };
}

export interface TranscriptionMessage extends ChromeMessage {
  type: "TRANSCRIPTION";
  payload: {
    text: string;
    isFinal: boolean;
    timestamp: number;
    language: string;
  };
}

export interface TranslationMessage extends ChromeMessage {
  type: "TRANSLATION";
  payload: {
    originalText: string;
    translatedText: string;
    sourceLanguage: string;
    targetLanguage: string;
    timestamp: number;
  };
}

export interface StartCaptureMessage extends ChromeMessage {
  type: "START_CAPTURE";
  payload: {
    tabId: number;
  };
}

export interface StopCaptureMessage extends ChromeMessage {
  type: "STOP_CAPTURE";
  payload: Record<string, never>;
}

export interface ErrorMessage extends ChromeMessage {
  type: "ERROR";
  payload: {
    code: string;
    message: string;
    context?: string;
  };
}

// ─── Extension Settings ──────────────────────────────────────────────────────

export interface ExtensionSettings {
  /** Target language for translation (BCP-47 code) */
  targetLanguage: string;
  /** Source language to translate from (auto-detect if empty) */
  sourceLanguage: string;
  /** Enable text-to-speech output */
  enableTTS: boolean;
  /** Subtitle overlay opacity (0.0 - 1.0) */
  overlayOpacity: number;
  /** Subtitle font size in pixels */
  fontSize: number;
  /** Meeting platforms to auto-activate on */
  autoActivatePlatforms: ("google-meet" | "zoom" | "teams")[];
  /** Backend WebSocket URL */
  backendUrl: string;
  /** API key for the backend service */
  apiKey: string;
}

export const DEFAULT_SETTINGS: ExtensionSettings = {
  targetLanguage: "te",
  sourceLanguage: "",
  enableTTS: false,
  overlayOpacity: 0.9,
  fontSize: 18,
  autoActivatePlatforms: ["google-meet", "zoom", "teams"],
  backendUrl: "ws://localhost:8000/ws",
  apiKey: "",
};

export interface CaptureStatusMessage extends ChromeMessage {
  type: "CAPTURE_STATUS";
  payload: CaptureState;
}

// ─── Capture State ───────────────────────────────────────────────────────────

export interface CaptureState {
  isCapturing: boolean;
  tabId: number | null;
  startTime: number | null;
  platform: "google-meet" | "zoom" | "teams" | "unknown";
}

// ─── Meeting Platform Detection ──────────────────────────────────────────────

export type MeetingPlatform = "google-meet" | "zoom" | "teams" | "unknown";

export function detectPlatform(url: string): MeetingPlatform {
  if (url.includes("meet.google.com")) return "google-meet";
  if (url.includes("zoom.us")) return "zoom";
  if (url.includes("teams.microsoft.com")) return "teams";
  return "unknown";
}

import type { ExtensionSettings } from "../types";

// ─── State ───────────────────────────────────────────────────────────────────

let mediaStream: MediaStream | null = null;
let mediaRecorder: MediaRecorder | null = null;
let audioContext: AudioContext | null = null;
let wsConnection: WebSocket | null = null;
let isCapturing = false;

// ─── WebSocket Connection ────────────────────────────────────────────────────

function connectWebSocket(settings: ExtensionSettings): Promise<void> {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(settings.backendUrl);

    ws.onopen = () => {
      console.log("[Offscreen] WebSocket connected");
      // Send settings/init message
      ws.send(
        JSON.stringify({
          type: "INIT",
          payload: {
            targetLanguage: settings.targetLanguage,
            sourceLanguage: settings.sourceLanguage,
            apiKey: settings.apiKey,
          },
        })
      );
      wsConnection = ws;
      resolve();
    };

    ws.onerror = (err) => {
      console.error("[Offscreen] WebSocket error:", err);
      reject(new Error("WebSocket connection failed"));
    };

    ws.onclose = () => {
      console.log("[Offscreen] WebSocket closed");
      wsConnection = null;
    };

    ws.onmessage = (event) => {
      // Forward translations back to the background script
      try {
        const data = JSON.parse(event.data);
        chrome.runtime.sendMessage(data).catch(console.error);
      } catch {
        console.warn("[Offscreen] Non-JSON message from backend:", event.data);
      }
    };
  });
}

// ─── Audio Capture ───────────────────────────────────────────────────────────

async function startAudioCapture(
  streamId: string,
  settings: ExtensionSettings
): Promise<void> {
  try {
    // Reconstruct the MediaStream from the streamId
    const stream = await navigator.mediaDevices.getUserMedia({
      audio: {
        // @ts-expect-error: chromeMediaSource is a Chrome-specific constraint
        chromeMediaSource: "tab",
        chromeMediaSourceId: streamId,
      },
    });

    mediaStream = stream;

    // Connect to backend via WebSocket
    await connectWebSocket(settings);

    // Set up audio context for processing (e.g., resampling)
    audioContext = new AudioContext({ sampleRate: 16000 });

    // Use MediaRecorder for chunked audio capture
    // Opus codec is well-supported and efficient for streaming
    const mimeType = MediaRecorder.isTypeSupported("audio/webm;codecs=opus")
      ? "audio/webm;codecs=opus"
      : "audio/webm";

    mediaRecorder = new MediaRecorder(stream, {
      mimeType,
      audioBitsPerSecond: 16000,
    });

    mediaRecorder.ondataavailable = (event) => {
      if (event.data.size > 0 && wsConnection?.readyState === WebSocket.OPEN) {
        wsConnection.send(event.data);
      }
    };

    mediaRecorder.start(1000); // Chunks every 1 second

    isCapturing = true;
    console.log("[Offscreen] Audio capture started");
  } catch (err) {
    console.error("[Offscreen] Failed to start audio capture:", err);
    chrome.runtime.sendMessage({
      type: "ERROR",
      payload: { code: "CAPTURE_FAILED", message: String(err) },
    });
  }
}

function stopAudioCapture(): void {
  mediaRecorder?.stop();
  mediaStream?.getTracks().forEach((track) => track.stop());
  audioContext?.close();
  wsConnection?.close();

  mediaRecorder = null;
  mediaStream = null;
  audioContext = null;
  wsConnection = null;
  isCapturing = false;

  console.log("[Offscreen] Audio capture stopped");
}

// ─── Message Listener ────────────────────────────────────────────────────────

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  switch (message.type) {
    case "START_CAPTURE": {
      const { streamId, settings } = message.payload as {
        streamId: string;
        settings: ExtensionSettings;
      };
      startAudioCapture(streamId, settings)
        .then(() => sendResponse({ success: true }))
        .catch((err) =>
          sendResponse({ success: false, error: String(err) })
        );
      return true;
    }

    case "STOP_CAPTURE": {
      stopAudioCapture();
      sendResponse({ success: true });
      return true;
    }

    default:
      return false;
  }
});

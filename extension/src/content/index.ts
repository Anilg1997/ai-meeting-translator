import type { TranslationMessage, TranscriptionMessage } from "../types";
import { detectPlatform } from "../types";

// ─── Overlay IFrame ──────────────────────────────────────────────────────────

let overlayIframe: HTMLIFrameElement | null = null;

function createOverlay(): HTMLIFrameElement {
  const iframe = document.createElement("iframe");
  iframe.src = chrome.runtime.getURL("overlay/index.html");
  iframe.id = "ai-translator-overlay";
  iframe.style.cssText = `
    position: fixed;
    bottom: 20px;
    right: 20px;
    width: 400px;
    height: 200px;
    border: none;
    border-radius: 12px;
    box-shadow: 0 4px 24px rgba(0, 0, 0, 0.3);
    z-index: 2147483647;
    pointer-events: none;
    transition: opacity 0.2s ease;
  `;
  document.body.appendChild(iframe);
  return iframe;
}

function showOverlay(): void {
  if (!overlayIframe) {
    overlayIframe = createOverlay();
  }
  overlayIframe.style.display = "block";
}

function hideOverlay(): void {
  if (overlayIframe) {
    overlayIframe.style.display = "none";
  }
}

// ─── Platform Detection & Injection ──────────────────────────────────────────

const platform = detectPlatform(window.location.href);
console.log(`[Content] Detected platform: ${platform}`);

// Notify background script that we're ready
chrome.runtime.sendMessage({
  type: "CAPTURE_STATUS",
  payload: { platform, ready: true },
});

// ─── Message Handler ─────────────────────────────────────────────────────────

chrome.runtime.onMessage.addListener((message) => {
  switch (message.type) {
    case "TRANSLATION": {
      const { translatedText, originalText, targetLanguage } =
        message.payload as TranslationMessage["payload"];

      showOverlay();

      // Forward to overlay iframe
      if (overlayIframe?.contentWindow) {
        overlayIframe.contentWindow.postMessage(
          {
            type: "SHOW_TRANSLATION",
            payload: { translatedText, originalText, targetLanguage },
          },
          "*"
        );
      }
      break;
    }

    case "TRANSCRIPTION": {
      const { text, isFinal } =
        message.payload as TranscriptionMessage["payload"];

      // Show live transcription in overlay
      if (overlayIframe?.contentWindow) {
        overlayIframe.contentWindow.postMessage(
          {
            type: "SHOW_TRANSCRIPTION",
            payload: { text, isFinal },
          },
          "*"
        );
      }
      break;
    }

    case "ERROR": {
      console.error("[Content] Translation error:", message.payload);
      break;
    }
  }
});

// Clean up on page unload
window.addEventListener("beforeunload", () => {
  hideOverlay();
});

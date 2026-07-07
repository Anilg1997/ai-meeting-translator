import type { ChromeMessage } from "../types";
import { detectPlatform } from "../types";
import { loadSettings } from "../utils/storage";

// ─── State ───────────────────────────────────────────────────────────────────

let activeTabId: number | null = null;
let offscreenCreated = false;

// ─── Offscreen Document Management ───────────────────────────────────────────

async function ensureOffscreenDocument(): Promise<void> {
  if (offscreenCreated) return;

  const existing = await chrome.offscreen.hasDocument();
  if (existing) {
    offscreenCreated = true;
    return;
  }

  await chrome.offscreen.createDocument({
    url: "offscreen/audio-capture.html",
    reasons: ["USER_MEDIA" as chrome.offscreen.Reason],
    justification: "Capture tab audio for real-time translation",
  });
  offscreenCreated = true;
}

async function closeOffscreenDocument(): Promise<void> {
  if (!offscreenCreated) return;
  await chrome.offscreen.closeDocument();
  offscreenCreated = false;
}

// ─── Capture Flow ────────────────────────────────────────────────────────────

async function startCapture(tabId: number): Promise<void> {
  const settings = await loadSettings();

  // Get the stream ID for the tab (promisify the callback API)
  const streamId = await new Promise<string>((resolve, reject) => {
    chrome.tabCapture.getMediaStreamId({ consumerTabId: tabId }, (streamId) => {
      if (chrome.runtime.lastError) {
        reject(new Error(chrome.runtime.lastError.message));
      } else {
        resolve(streamId);
      }
    });
  });

  // Create offscreen document to handle the audio stream
  await ensureOffscreenDocument();

  // Send stream info to offscreen document
  await chrome.runtime.sendMessage({
    type: "START_CAPTURE",
    payload: {
      streamId,
      tabId,
      settings,
    },
  } as ChromeMessage);

  activeTabId = tabId;
}

async function stopCapture(): Promise<void> {
  if (activeTabId) {
    await chrome.runtime.sendMessage({
      type: "STOP_CAPTURE",
      payload: {},
    } as ChromeMessage);
  }

  await closeOffscreenDocument();
  activeTabId = null;
}

// ─── Tab / Platform Detection ────────────────────────────────────────────────

chrome.tabs.onUpdated.addListener(async (tabId, changeInfo, tab) => {
  if (changeInfo.status !== "complete" || !tab.url || !tab.url) return;

  const platform = detectPlatform(tab.url);
  if (platform === "unknown") return;

  const settings = await loadSettings();
  const shouldAutoActivate = settings.autoActivatePlatforms.includes(platform);

  if (shouldAutoActivate) {
    console.log(
      `[Background] Detected ${platform} meeting, ready to translate`
    );
    // We don't auto-start capture — user clicks the extension action button.
    // But we can inject the content script's overlay readiness.
  }
});

// ─── Message Router ──────────────────────────────────────────────────────────

chrome.runtime.onMessage.addListener(
  (
    message: ChromeMessage,
    sender: chrome.runtime.MessageSender,
    sendResponse: (response?: unknown) => void
  ) => {
    switch (message.type) {
      case "START_CAPTURE": {
        const { tabId } = message.payload as { tabId: number };
        startCapture(tabId)
          .then(() => sendResponse({ success: true }))
          .catch((err) =>
            sendResponse({ success: false, error: String(err) })
          );
        return true; // Keep channel open for async response
      }

      case "STOP_CAPTURE": {
        stopCapture()
          .then(() => sendResponse({ success: true }))
          .catch((err) =>
            sendResponse({ success: false, error: String(err) })
          );
        return true;
      }

      case "CAPTURE_STATUS": {
        sendResponse({
          isCapturing: activeTabId !== null,
          tabId: activeTabId,
          platform: activeTabId
            ? detectPlatform(sender?.tab?.url ?? "")
            : "unknown",
        });
        return true;
      }

      case "TRANSCRIPTION":
      case "TRANSLATION": {
        // Forward transcriptions/translations to the active tab's content script
        if (activeTabId) {
          chrome.tabs.sendMessage(activeTabId, message).catch(console.error);
        }
        return false;
      }

      default:
        console.warn("[Background] Unknown message type:", message.type);
        return false;
    }
  }
);

// ─── Extension Button Action ─────────────────────────────────────────────────

chrome.action.onClicked.addListener(async (tab) => {
  if (!tab.id) return;

  if (activeTabId === tab.id) {
    await stopCapture();
  } else {
    if (activeTabId) {
      await stopCapture();
    }
    await startCapture(tab.id);
  }
});

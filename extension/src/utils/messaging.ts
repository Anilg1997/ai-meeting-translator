import type { ChromeMessage } from "../types";

/**
 * Send a message to the background service worker.
 */
export function sendToBackground(message: ChromeMessage): Promise<unknown> {
  return chrome.runtime.sendMessage(message);
}

/**
 * Send a message to a specific tab's content script.
 */
export function sendToTab(
  tabId: number,
  message: ChromeMessage
): Promise<unknown> {
  return chrome.tabs.sendMessage(tabId, message);
}

/**
 * Send a message from the background script to an offscreen document.
 */
export function sendToOffscreen(
  message: ChromeMessage
): Promise<unknown> {
  return chrome.runtime.sendMessage(message);
}

import {
  type ExtensionSettings,
  DEFAULT_SETTINGS,
} from "../types";

const SETTINGS_KEY = "extension-settings";

/**
 * Load settings from chrome.storage.sync, falling back to defaults.
 */
export async function loadSettings(): Promise<ExtensionSettings> {
  try {
    const result = await chrome.storage.sync.get(SETTINGS_KEY);
    return { ...DEFAULT_SETTINGS, ...result[SETTINGS_KEY] } as ExtensionSettings;
  } catch {
    return DEFAULT_SETTINGS;
  }
}

/**
 * Save settings to chrome.storage.sync.
 */
export async function saveSettings(
  settings: Partial<ExtensionSettings>
): Promise<void> {
  const current = await loadSettings();
  const merged = { ...current, ...settings };
  await chrome.storage.sync.set({ [SETTINGS_KEY]: merged });
}

/**
 * Listen for settings changes from other extension contexts.
 */
export function onSettingsChanged(
  callback: (settings: ExtensionSettings) => void
): () => void {
  const handler = (
    changes: { [key: string]: chrome.storage.StorageChange },
    areaName: string
  ) => {
    if (areaName === "sync" && changes[SETTINGS_KEY]) {
      const newValue = changes[SETTINGS_KEY].newValue as ExtensionSettings;
      callback(newValue);
    }
  };
  chrome.storage.onChanged.addListener(handler);
  return () => chrome.storage.onChanged.removeListener(handler);
}

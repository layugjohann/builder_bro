"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { defaultAppSettings, getBrowserProjectStore, type AppSettings } from "@/project-store";

type SettingsContextValue = {
  settings: AppSettings;
  /** False until the saved Settings have been read from the Project Store. */
  loaded: boolean;
  /** Applies the changes straight away and saves them through the Project Store. */
  updateSettings: (changes: Partial<AppSettings>) => void;
  /** Replaces every setting at once, e.g. after an import. */
  replaceSettings: (settings: AppSettings) => void;
  /** Why the last save failed, if it did. */
  saveError: string | null;
};

const SettingsContext = createContext<SettingsContextValue>({
  settings: defaultAppSettings,
  loaded: false,
  updateSettings: () => {},
  replaceSettings: () => {},
  saveError: null,
});

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

/**
 * Holds the user's Settings (Stock Catalog, Kerf, owned tools, unit
 * preference), read once from the Project Store and saved on every change.
 */
export function SettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<AppSettings>(defaultAppSettings);
  const [loaded, setLoaded] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const latest = useRef(settings);
  const changedBeforeLoad = useRef(false);
  // Saves run one after another, so the last change is the one that ends up stored.
  const saving = useRef<Promise<void>>(Promise.resolve());

  useEffect(() => {
    let cancelled = false;
    getBrowserProjectStore()
      .getSettings()
      .then(
        (stored) => {
          if (cancelled) return;
          // A change made while loading (e.g. the units switch) wins over what was stored.
          if (!changedBeforeLoad.current) {
            latest.current = stored;
            setSettings(stored);
          }
          setLoaded(true);
        },
        (e) => {
          if (cancelled) return;
          setSaveError(`Couldn't load your Settings: ${errorMessage(e)}`);
          setLoaded(true);
        },
      );
    return () => {
      cancelled = true;
    };
  }, []);

  const replaceSettings = useCallback((next: AppSettings) => {
    changedBeforeLoad.current = true;
    latest.current = next;
    setSettings(next);
    setSaveError(null);
    saving.current = saving.current
      .then(() => getBrowserProjectStore().saveSettings(next))
      .catch((e) => setSaveError(`Couldn't save your Settings: ${errorMessage(e)}`));
  }, []);

  const updateSettings = useCallback(
    (changes: Partial<AppSettings>) => replaceSettings({ ...latest.current, ...changes }),
    [replaceSettings],
  );

  const value = useMemo(
    () => ({ settings, loaded, updateSettings, replaceSettings, saveError }),
    [settings, loaded, updateSettings, replaceSettings, saveError],
  );
  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>;
}

/** The user's Settings and how to change them. */
export function useSettings(): SettingsContextValue {
  return useContext(SettingsContext);
}

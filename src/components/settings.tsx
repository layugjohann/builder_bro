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
  // Changes made before the stored Settings have loaded (e.g. a click on the units switch). They are applied on
  // top of the stored Settings once those arrive, so an early click never overwrites the saved Stock Catalog.
  const pending = useRef<Partial<AppSettings> | null>(null);
  const hasLoaded = useRef(false);
  // Saves run one after another, so the last change is the one that ends up stored.
  const saving = useRef<Promise<void>>(Promise.resolve());

  const save = useCallback((next: AppSettings) => {
    saving.current = saving.current
      .then(() => getBrowserProjectStore().saveSettings(next))
      .catch((e) => setSaveError(`Couldn't save your Settings: ${errorMessage(e)}`));
  }, []);

  useEffect(() => {
    let cancelled = false;
    getBrowserProjectStore()
      .getSettings()
      .then(
        (stored) => {
          if (cancelled) return;
          hasLoaded.current = true;
          const early = pending.current;
          pending.current = null;
          const next = early ? { ...stored, ...early } : stored;
          latest.current = next;
          setSettings(next);
          setLoaded(true);
          if (early) save(next);
        },
        (e) => {
          if (cancelled) return;
          hasLoaded.current = true;
          setSaveError(`Couldn't load your Settings: ${errorMessage(e)}`);
          setLoaded(true);
        },
      );
    return () => {
      cancelled = true;
    };
  }, [save]);

  const apply = useCallback(
    (changes: Partial<AppSettings>, next: AppSettings) => {
      latest.current = next;
      setSettings(next);
      setSaveError(null);
      if (hasLoaded.current) save(next);
      else pending.current = { ...pending.current, ...changes };
    },
    [save],
  );

  const replaceSettings = useCallback((next: AppSettings) => apply(next, next), [apply]);

  const updateSettings = useCallback(
    (changes: Partial<AppSettings>) => apply(changes, { ...latest.current, ...changes }),
    [apply],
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

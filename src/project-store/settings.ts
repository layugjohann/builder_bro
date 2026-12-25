import { z } from "zod";
import { defaultSettings, defaultStockCatalog, type StockCatalog } from "@/engine";
import { defaultDisplayUnit, type DisplayUnit } from "@/units/format";

export const settingsSchemaVersion = 1;

/** What the user sets once, stored alongside their Projects. Lengths are mm. */
export type AppSettings = {
  schemaVersion: typeof settingsSchemaVersion;
  stockCatalog: StockCatalog;
  kerf: number;
  /** Ids of the Tool List tools the user already owns. */
  ownedToolIds: string[];
  displayUnit: DisplayUnit;
  /** A visitor's own Gemini API key. Stored only in this browser, never sent anywhere but the AI proxy. */
  visitorApiKey: string | null;
  /**
   * The owner passcode, which unlocks the server's own key at the AI proxy. Stored only in this browser.
   * Missing in Settings saved before it existed.
   */
  ownerPasscode?: string | null;
};

export const defaultAppSettings: AppSettings = {
  schemaVersion: settingsSchemaVersion,
  stockCatalog: defaultStockCatalog,
  kerf: defaultSettings.kerf,
  ownedToolIds: [],
  displayUnit: defaultDisplayUnit,
  visitorApiKey: null,
  ownerPasscode: null,
};

const positiveLength = z.number().positive();

const stockSchema = z
  .object({
    id: z.string().min(1),
    name: z.string(),
    kind: z.enum(["lumber", "sheet"]),
    thickness: positiveLength,
    width: positiveLength,
    lengths: z.array(positiveLength).min(1),
    preferredLength: positiveLength,
  })
  .strict()
  .refine((stock) => stock.lengths.includes(stock.preferredLength), {
    message: "the preferred length must be one of the Stock's lengths",
    path: ["preferredLength"],
  });

/** A Stock Catalog: every Stock id is unique, so a Design's Stock choice names exactly one item. */
export const stockCatalogSchema = z.array(stockSchema).superRefine((catalog, ctx) => {
  const seen = new Set<string>();
  catalog.forEach((stock, index) => {
    if (seen.has(stock.id)) {
      ctx.addIssue({ code: "custom", message: `another Stock already has the id "${stock.id}"`, path: [index, "id"] });
    }
    seen.add(stock.id);
  });
});

export const appSettingsSchema = z
  .object({
    schemaVersion: z.literal(settingsSchemaVersion),
    stockCatalog: stockCatalogSchema,
    kerf: z.number().nonnegative(),
    ownedToolIds: z.array(z.string()),
    displayUnit: z.enum(["imperial", "mm"]),
    visitorApiKey: z.string().nullable(),
    ownerPasscode: z.string().nullable().optional(),
  })
  .strict() satisfies z.ZodType<AppSettings>;

/**
 * Settings as written to an export file: everything but the visitor API key
 * and the owner passcode, which never leave this browser.
 */
export type SettingsFile = Omit<AppSettings, "visitorApiKey" | "ownerPasscode">;

const settingsFileSchema = appSettingsSchema.omit({
  visitorApiKey: true,
  ownerPasscode: true,
}) satisfies z.ZodType<SettingsFile>;

/** Settings that can't be read from a file: not Settings, from a newer app, or invalid. */
export class SettingsReadError extends Error {
  override readonly name = "SettingsReadError";
}

/** The Settings as the contents of a JSON file, without the visitor API key or the owner passcode. */
export function settingsToFile(settings: AppSettings): string {
  const file: SettingsFile = {
    schemaVersion: settings.schemaVersion,
    stockCatalog: settings.stockCatalog,
    kerf: settings.kerf,
    ownedToolIds: settings.ownedToolIds,
    displayUnit: settings.displayUnit,
  };
  return JSON.stringify(file, null, 2);
}

/**
 * Reads an exported Settings file. Throws a `SettingsReadError` with a
 * plain-language message when it can't be read.
 */
export function settingsFromFile(json: string): SettingsFile {
  let raw: unknown;
  try {
    raw = JSON.parse(json);
  } catch {
    throw new SettingsReadError("This file isn't Builder Bro Settings: it isn't valid JSON.");
  }
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) {
    throw new SettingsReadError("This file isn't Builder Bro Settings.");
  }
  const version = (raw as { schemaVersion?: unknown }).schemaVersion;
  if (typeof version !== "number" || !Number.isInteger(version) || version < 1) {
    throw new SettingsReadError("This file isn't Builder Bro Settings: it has no valid schemaVersion.");
  }
  if (version > settingsSchemaVersion) {
    throw new SettingsReadError(
      `These Settings were saved by a newer version of Builder Bro (Settings schema version ${version}). ` +
        `This app reads Settings up to schema version ${settingsSchemaVersion}. Update the app, then try again.`,
    );
  }
  const parsed = settingsFileSchema.safeParse(raw);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    throw new SettingsReadError(
      `This file isn't valid Builder Bro Settings: it's invalid at ${issue.path.join(".") || "its root"}: ${issue.message}`,
    );
  }
  return raw as SettingsFile;
}

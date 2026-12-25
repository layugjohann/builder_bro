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
};

export const defaultAppSettings: AppSettings = {
  schemaVersion: settingsSchemaVersion,
  stockCatalog: defaultStockCatalog,
  kerf: defaultSettings.kerf,
  ownedToolIds: [],
  displayUnit: defaultDisplayUnit,
  visitorApiKey: null,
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
  .strict();

export const appSettingsSchema = z
  .object({
    schemaVersion: z.literal(settingsSchemaVersion),
    stockCatalog: z.array(stockSchema),
    kerf: z.number().nonnegative(),
    ownedToolIds: z.array(z.string()),
    displayUnit: z.enum(["imperial", "mm"]),
    visitorApiKey: z.string().nullable(),
  })
  .strict() satisfies z.ZodType<AppSettings>;

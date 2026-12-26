"use client";

import { useRef, useState } from "react";
import { knownTools, type Stock, type StockCatalog, type StockKind } from "@/engine";
import { defaultAppSettings, getBrowserProjectStore } from "@/project-store";
import { formatLumberLength } from "@/units/format";
import { parseLength } from "@/units/parse";
import packageJson from "../../package.json";
import { useSettings } from "./settings";
import { LengthField } from "./target-dimensions-input";
import { UnitToggle, useDisplayUnit } from "./units";

/** The app version, shown under About. */
const appVersion = packageJson.version;
const repositoryUrl = "https://github.com/layugjohann/builder_bro";

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

function download(fileName: string, contents: string) {
  const url = URL.createObjectURL(new Blob([contents], { type: "application/json" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  link.click();
  URL.revokeObjectURL(url);
}

/** Describes which AI access the browser will use; the AI proxy uses the passcode first when it's correct. */
function aiAccessState(visitorApiKey: string | null, ownerPasscode: string | null | undefined): string {
  if (ownerPasscode?.trim()) return visitorApiKey?.trim() ? "Using owner access (your key is the fallback)" : "Using owner access";
  if (visitorApiKey?.trim()) return "Using your key";
  return "No AI access";
}

/** A visitor's own Gemini key and the owner passcode. Both are kept only in this browser. */
function AiAccessSection() {
  const { settings, updateSettings } = useSettings();
  const optional = (value: string) => (value.trim() === "" ? null : value.trim());
  return (
    <section aria-labelledby="ai-access-heading" className="settings-section">
      <h2 id="ai-access-heading">AI access</h2>
      <label className="field">
        <span className="field-label">Gemini API key</span>
        <input
            type="password"
            autoComplete="off"
            spellCheck={false}
            value={settings.visitorApiKey ?? ""}
            onChange={(e) => updateSettings({ visitorApiKey: optional(e.target.value) })}
          />
      </label>
      <p className="note">
        Stored only in this browser. Each photo request sends it through the app&apos;s server to Google, which uses it
        for that request only and never stores or logs it.{" "}
        <a href="https://aistudio.google.com/apikey" target="_blank" rel="noreferrer">
          How to get a free key
        </a>
      </p>
      <label className="field">
        <span className="field-label">Owner passcode</span>
        <input
          type="password"
          autoComplete="off"
          value={settings.ownerPasscode ?? ""}
          onChange={(e) => updateSettings({ ownerPasscode: optional(e.target.value) })}
        />
      </label>
      <p role="status" className="mono" style={{ fontWeight: 600 }}>
        {aiAccessState(settings.visitorApiKey, settings.ownerPasscode)}
      </p>
    </section>
  );
}

/** Units, Kerf, the tools the user owns and their Stock Catalog, each saved as soon as it changes. */
export function SettingsScreen() {
  const { settings, loaded, updateSettings, replaceSettings, saveError } = useSettings();
  const [message, setMessage] = useState<string | null>(null);
  const importInput = useRef<HTMLInputElement>(null);
  const owned = new Set(settings.ownedToolIds);

  const toggleTool = (id: string) =>
    updateSettings({
      ownedToolIds: owned.has(id) ? settings.ownedToolIds.filter((t) => t !== id) : [...settings.ownedToolIds, id],
    });

  const exportSettings = async () => {
    try {
      download("settings.builder-bro.json", await getBrowserProjectStore().exportSettings());
      setMessage(null);
    } catch (e) {
      setMessage(`Couldn't export your Settings: ${errorMessage(e)}`);
    }
  };

  const importSettings = async (file: File) => {
    try {
      const imported = await getBrowserProjectStore().importSettings(await file.text());
      replaceSettings(imported);
      setMessage(`Imported Settings from ${file.name}.`);
    } catch (e) {
      setMessage(`Couldn't import ${file.name}: ${errorMessage(e)}`);
    }
  };

  if (!loaded)
    return (
      <div className="page page--narrow">
        <p className="dim">Loading your Settings…</p>
      </div>
    );

  return (
    <div className="page page--narrow">
      <h1>Settings</h1>
      <p className="hint">Set these once: they apply to every Project and are saved in this browser.</p>
      {saveError && (
        <p role="alert" className="alert">
          {saveError}
        </p>
      )}

      <section aria-labelledby="units-heading" className="settings-section">
        <h2 id="units-heading">Units</h2>
        <UnitToggle />
      </section>

      <section aria-labelledby="kerf-heading" className="settings-section">
        <h2 id="kerf-heading">Kerf</h2>
        <p className="hint">How much material your saw blade removes with each cut. The Shopping List leaves this much between Parts.</p>
        <div style={{ maxWidth: 220 }}>
          <LengthField label="Kerf" value={settings.kerf} allowZero large onChange={(kerf) => updateSettings({ kerf })} />
        </div>
      </section>

      <section aria-labelledby="tools-heading" className="settings-section">
        <h2 id="tools-heading">Tools I own</h2>
        <p className="hint">Tools you own are listed under &ldquo;Have&rdquo; in every Tool List; the rest are under &ldquo;Need&rdquo;.</p>
        <div className="chips">
          {knownTools.map((tool) => (
            <button
              key={tool.id}
              type="button"
              className="chip"
              aria-pressed={owned.has(tool.id)}
              onClick={() => toggleTool(tool.id)}
            >
              {owned.has(tool.id) ? `✓ ${tool.name}` : `Need · ${tool.name}`}
            </button>
          ))}
        </div>
      </section>

      <section aria-labelledby="stock-catalog-heading" className="settings-section">
        <h2 id="stock-catalog-heading">Stock Catalog</h2>
        <p className="hint">
          The Stock you can buy, with its actual (measured) sizes. Build Plans only use Stock from here. Removing Stock a
          Project uses gives that Project a Build Error until you choose other Stock in its Design.
        </p>
        <StockCatalogEditor catalog={settings.stockCatalog} onChange={(stockCatalog) => updateSettings({ stockCatalog })} />
        <div>
        <button
          type="button"
          className="text-btn"
          onClick={() => {
            if (window.confirm("Replace your Stock Catalog with the Philippine defaults? Your changes to it will be lost.")) {
              updateSettings({ stockCatalog: structuredClone(defaultAppSettings.stockCatalog) });
            }
          }}
        >
          Reset to Philippine defaults
        </button>
        </div>
      </section>

      <AiAccessSection />

      <section aria-labelledby="backup-heading" className="settings-section">
        <h2 id="backup-heading">Export and import</h2>
        <p className="hint">
          Save these Settings as a file to back them up or move them to another device. Your Gemini API key and owner
          passcode are never included.
        </p>
        <div className="row">
          <button type="button" className="btn" onClick={() => void exportSettings()}>
            Export Settings
          </button>
          <button type="button" className="btn" onClick={() => importInput.current?.click()}>
            Import Settings
          </button>
        </div>
        <input
          ref={importInput}
          type="file"
          accept="application/json,.json"
          hidden
          onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = "";
            if (file) void importSettings(file);
          }}
        />
        {message && <p role="status">{message}</p>}
      </section>

      <section aria-labelledby="about-heading" className="settings-section">
        <h2 id="about-heading">About</h2>
        <p>
          Builder Bro <span className="mono">v{appVersion}</span>
        </p>
        <p>
          <a href={repositoryUrl} target="_blank" rel="noreferrer">
            Source code on GitHub
          </a>
        </p>
      </section>
    </div>
  );
}

const newStockDefaults: Record<StockKind, Omit<Stock, "id" | "name" | "kind">> = {
  lumber: { thickness: 19, width: 89, lengths: [2438, 3048, 3658], preferredLength: 2438 },
  sheet: { thickness: 18, width: 1220, lengths: [2440], preferredLength: 2440 },
};

/** A Stock id made from its name, unique in the catalog. Ids never change once made, because Designs refer to them. */
function newStockId(name: string, catalog: StockCatalog): string {
  const base = name.toLowerCase().replace(/[^a-z0-9/.]+/g, "-").replace(/^-|-$/g, "") || "stock";
  let id = base;
  for (let n = 2; catalog.some((s) => s.id === id); n++) id = `${base}-${n}`;
  return id;
}

/** The Stock Catalog as an editable table: name, kind, actual thickness × width and lengths, with add and remove. */
function StockCatalogEditor({ catalog, onChange }: { catalog: StockCatalog; onChange: (catalog: StockCatalog) => void }) {
  const update = (index: number, changes: Partial<Stock>) =>
    onChange(catalog.map((s, i) => (i === index ? { ...s, ...changes } : s)));

  return (
    <div className="table-scroll">
    <table className="table">
      <thead>
        <tr>
          <th>Name</th>
          <th>Kind</th>
          <th>Thickness × Width</th>
          <th>Lengths</th>
          <th></th>
        </tr>
      </thead>
      <tbody>
        {catalog.map((stock, index) => (
          <tr key={stock.id}>
            <td data-label="Name">
              <input
                className="input"
                aria-label={`Name of Stock ${stock.id}`}
                value={stock.name}
                onChange={(e) => update(index, { name: e.target.value })}
              />
              <small className="ticket__meta">id: {stock.id}</small>
            </td>
            <td data-label="Kind">
              <select
                className="select"
                aria-label={`Kind of ${stock.name}`}
                value={stock.kind}
                onChange={(e) => {
                  const kind = e.target.value as StockKind;
                  // A sheet has a single length: keep the one plans buy.
                  const lengths = kind === "sheet" ? [stock.preferredLength] : stock.lengths;
                  update(index, { kind, lengths });
                }}
              >
                <option value="lumber">Board</option>
                <option value="sheet">Sheet</option>
              </select>
            </td>
            <td>
              <LengthField label="Thickness" value={stock.thickness} onChange={(thickness) => update(index, { thickness })} />
              <LengthField
                label={stock.kind === "sheet" ? "Sheet width" : "Width"}
                value={stock.width}
                onChange={(width) => update(index, { width })}
              />
            </td>
            <td>
              {stock.kind === "sheet" ? (
                <LengthField
                  label="Sheet length"
                  value={stock.preferredLength}
                  onChange={(length) => update(index, { lengths: [length], preferredLength: length })}
                />
              ) : (
                <BoardLengths stock={stock} onChange={(changes) => update(index, changes)} />
              )}
            </td>
            <td>
              <button
                type="button"
                className="text-btn"
                aria-label={`Remove ${stock.name}`}
                onClick={() => onChange(catalog.filter((_, i) => i !== index))}
              >
                Remove
              </button>
            </td>
          </tr>
        ))}
        <AddStockRow catalog={catalog} onAdd={(stock) => onChange([...catalog, stock])} />
      </tbody>
    </table>
    </div>
  );
}

/** A board's purchasable lengths as a comma-separated list, and which one plans buy by default. */
function BoardLengths({ stock, onChange }: { stock: Stock; onChange: (changes: Partial<Stock>) => void }) {
  const unit = useDisplayUnit();
  const [draft, setDraft] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const format = (mm: number) => formatLumberLength(mm, unit);

  const commit = () => {
    if (draft === null) return;
    const parts = draft.split(",").map((t) => t.trim()).filter((t) => t !== "");
    if (parts.length === 0) return setError("Enter at least one length, e.g. 8 ft, 10 ft, 12 ft.");
    const lengths: number[] = [];
    for (const part of parts) {
      // A length left as shown keeps its exact stored value: "8 ft" is 2438.4 mm, but the catalog's 8 ft is 2438.
      const unchanged = stock.lengths.find((length) => format(length) === part);
      const result = unchanged === undefined ? parseLength(part, unit) : { ok: true as const, mm: unchanged };
      if (!result.ok) return setError(result.message);
      if (!lengths.includes(result.mm)) lengths.push(result.mm);
    }
    lengths.sort((a, b) => a - b);
    const preferredLength = lengths.includes(stock.preferredLength) ? stock.preferredLength : lengths[0];
    onChange({ lengths, preferredLength });
    setDraft(null);
    setError(null);
  };

  return (
    <>
      <label className="field field--mono">
        <span className="field-label">Lengths</span>
        <input
          type="text"
          value={draft ?? stock.lengths.map(format).join(", ")}
          aria-invalid={error !== null}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={commit}
          onKeyDown={(e) => {
            if (e.key === "Enter") commit();
            if (e.key === "Escape") {
              setDraft(null);
              setError(null);
            }
          }}
        />
        {error && (
          <span role="alert" className="field-error">
            {error}
          </span>
        )}
      </label>
      <label className="field">
        <span className="field-label">Buy boards of</span>
        <select
          value={stock.preferredLength}
          onChange={(e) => onChange({ preferredLength: Number(e.target.value) })}
        >
          {stock.lengths.map((length) => (
            <option key={length} value={length}>
              {format(length)}
            </option>
          ))}
        </select>
      </label>
    </>
  );
}

/** The "+ Add Stock" row: a name and a kind, starting from typical sizes the user then corrects. */
function AddStockRow({ catalog, onAdd }: { catalog: StockCatalog; onAdd: (stock: Stock) => void }) {
  const [name, setName] = useState("");
  const [kind, setKind] = useState<StockKind>("lumber");
  const add = () => {
    const trimmed = name.trim();
    if (!trimmed) return;
    onAdd({ id: newStockId(trimmed, catalog), name: trimmed, kind, ...structuredClone(newStockDefaults[kind]) });
    setName("");
  };
  return (
    <tr>
      <td data-label="New Stock">
        <input
          className="input"
          aria-label="Name of the new Stock"
          placeholder='e.g. Marine plywood 3/4"'
          value={name}
          onChange={(e) => setName(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && add()}
        />
      </td>
      <td data-label="Kind">
        <select className="select" aria-label="Kind of the new Stock" value={kind} onChange={(e) => setKind(e.target.value as StockKind)}>
          <option value="lumber">Board</option>
          <option value="sheet">Sheet</option>
        </select>
      </td>
      <td colSpan={2}>
        <small className="hint">Starts at a typical size; correct it to what your store sells.</small>
      </td>
      <td>
        <button type="button" className="btn" onClick={add} disabled={!name.trim()}>
          + Add Stock
        </button>
      </td>
    </tr>
  );
}

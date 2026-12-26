"use client";

import { createContext, useContext, useEffect, useRef, useState } from "react";
import type { BayMode, BuildErrorCode, Design, DesignNode, StockCatalog } from "@/engine";
import {
  addableAssemblies,
  addNode,
  assemblyPathsByNode,
  bayModesOf,
  effectiveParams,
  labelOf,
  moveNode,
  newNode,
  nodeSummary,
  paramFields,
  removeNode,
  setParam,
  type NodePath,
  type ParamField,
} from "@/editor/design-editing";
import { Menu } from "./menu";
import { LengthField } from "./target-dimensions-input";

/** Build Errors that a fixed Bay size causes: those fields get the error outline. */
const bayErrorCodes: readonly BuildErrorCode[] = ["bays-exceed-space", "fixed-bays-underfill"];

/** The codes of the current Build Errors, so the fields at fault can be outlined. */
const BuildErrorCodes = createContext<readonly BuildErrorCode[]>([]);

type EditorProps = {
  design: Design;
  stockCatalog: StockCatalog;
  onChange: (design: Design) => void;
  /** The Assembly path of the Part selected in the 3D view, if any. Its card is opened and highlighted. */
  selectedAssemblyPath: string | null;
  /** The codes of the Design's current Build Errors, if any. */
  errorCodes?: readonly BuildErrorCode[];
};

/**
 * The Design as a tree of Assembly cards, each with a parameter form
 * generated from the Assembly registry, and "Add Assembly" menus offering
 * what the registry allows at each place.
 */
export function DesignEditor({ design, stockCatalog, onChange, selectedAssemblyPath, errorCodes = [] }: EditorProps) {
  const paths = assemblyPathsByNode(design);
  return (
    <BuildErrorCodes.Provider value={errorCodes}>
    <section aria-label="Design" className="stack">
      <h2>Design</h2>
      {design.assemblies.length === 0 && (
        <p className="hint">This Design is empty. Add an Assembly to start, e.g. a Carcass for a bookcase or a Top for a desk.</p>
      )}
      <NodeList
        nodes={design.assemblies}
        parentPath={[]}
        design={design}
        stockCatalog={stockCatalog}
        onChange={onChange}
        paths={paths}
        selectedAssemblyPath={selectedAssemblyPath}
      />
    </section>
    </BuildErrorCodes.Provider>
  );
}

type TreeProps = EditorProps & { paths: Map<string, string> };

function NodeList({ nodes, parentPath, ...props }: TreeProps & { nodes: DesignNode[]; parentPath: NodePath }) {
  return (
    <>
      {nodes.length > 0 && (
        <ul className="tree">
          {nodes.map((node, i) => (
            <NodeCard
              // Index and Assembly together: a card keeps its open state while siblings are edited.
              key={`${i}:${node.assembly}`}
              node={node}
              path={[...parentPath, i]}
              siblingCount={nodes.length}
              {...props}
            />
          ))}
        </ul>
      )}
      <AddAssembly parentPath={parentPath} design={props.design} stockCatalog={props.stockCatalog} onChange={props.onChange} />
    </>
  );
}

function NodeCard({
  node,
  path,
  siblingCount,
  ...props
}: TreeProps & { node: DesignNode; path: NodePath; siblingCount: number }) {
  const { design, onChange, paths, selectedAssemblyPath } = props;
  // Root Assemblies start open, so their children can be added straight away.
  const [expanded, setExpanded] = useState(path.length === 1);
  const card = useRef<HTMLLIElement>(null);
  const assemblyPath = paths.get(path.join("/"));
  const selected = selectedAssemblyPath !== null && selectedAssemblyPath === assemblyPath;
  const holdsSelection = selectedAssemblyPath !== null && selectedAssemblyPath.startsWith(`${assemblyPath}/`);
  const open = expanded || selected || holdsSelection;
  const index = path[path.length - 1];
  const label = labelOf(node.assembly);

  useEffect(() => {
    if (selected) card.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [selected]);

  return (
    <li
      ref={card}
      className={`assembly-card${open ? " assembly-card--open" : ""}${selected ? " assembly-card--selected" : ""}`}
    >
      <div className="assembly-card__head">
        <button type="button" className="assembly-card__toggle" aria-expanded={open} onClick={() => setExpanded(!open)}>
          <span aria-hidden>{open ? "▾" : "▸"}</span> {nodeSummary(node)}
        </button>
        <button
          type="button"
          className="btn btn--icon"
          aria-label={`Move ${label} up`}
          disabled={index === 0}
          onClick={() => onChange(moveNode(design, path, -1))}
        >
          ↑
        </button>
        <button
          type="button"
          className="btn btn--icon"
          aria-label={`Move ${label} down`}
          disabled={index === siblingCount - 1}
          onClick={() => onChange(moveNode(design, path, 1))}
        >
          ↓
        </button>
      </div>
      {open && (
        <div className="assembly-card__body">
          <ParamForm node={node} path={path} {...props} />
          <NodeList nodes={node.children ?? []} parentPath={path} {...props} />
          <div>
            <button type="button" className="text-btn" onClick={() => onChange(removeNode(design, path))}>
              Remove {label}
            </button>
          </div>
        </div>
      )}
    </li>
  );
}

function AddAssembly({
  parentPath,
  design,
  stockCatalog,
  onChange,
}: {
  parentPath: NodePath;
  design: Design;
  stockCatalog: StockCatalog;
  onChange: (design: Design) => void;
}) {
  const choices = addableAssemblies(design, parentPath);
  if (choices.length === 0) return null;
  return (
    <div>
      <Menu
        label="+ Add Assembly"
        buttonClassName={parentPath.length === 0 ? "btn" : "text-btn"}
        items={choices.map((c) => ({
          label: c.label,
          onSelect: () => onChange(addNode(design, parentPath, newNode(c.name, stockCatalog))),
        }))}
      />
    </div>
  );
}

function ParamForm({ node, path, design, stockCatalog, onChange }: TreeProps & { node: DesignNode; path: NodePath }) {
  const [error, setError] = useState<string | null>(null);
  const values = effectiveParams(node);
  const update = (key: string, value: unknown) => {
    const result = setParam(design, path, key, value);
    if (result.ok) {
      setError(null);
      onChange(result.design);
    } else {
      setError(result.message);
    }
  };

  return (
    <div className="stack">
      {paramFields(design, path).map((field) => (
        <Field key={field.key} field={field} value={values[field.key]} stockCatalog={stockCatalog} onChange={(v) => update(field.key, v)} />
      ))}
      {error && (
        <p role="alert" className="field-error">
          {error}
        </p>
      )}
    </div>
  );
}

function Field({
  field,
  value,
  stockCatalog,
  onChange,
}: {
  field: ParamField;
  value: unknown;
  stockCatalog: StockCatalog;
  onChange: (value: unknown) => void;
}) {
  switch (field.control) {
    case "stock": {
      const current = typeof value === "string" ? value : "";
      const known = stockCatalog.some((s) => s.id === current);
      return (
        <label className={`field${current && !known ? " field--error" : ""}`}>
          <span className="field-label">{field.label}</span>
          <select value={current} onChange={(e) => onChange(e.target.value || undefined)}>
            {field.inheritable && <option value="">Same as the parent Assembly</option>}
            {current && !known && <option value={current}>Unknown Stock: {current}</option>}
            {stockCatalog.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </label>
      );
    }
    case "select":
      return (
        <label className="field">
          <span className="field-label">{field.label}</span>
          <select value={String(value ?? "")} onChange={(e) => onChange(e.target.value)}>
            {field.options.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </label>
      );
    case "length":
      return (
        <LengthField
          label={field.label}
          value={typeof value === "number" ? value : 0}
          onChange={onChange}
          allowZero={field.min !== null && field.min <= 0 && !field.exclusiveMin}
        />
      );
    case "number":
      return <NumberField label={field.label} value={typeof value === "number" ? value : 0} onChange={onChange} />;
    case "bays":
      return <BaysField field={field} modes={bayModesOf(value)} onChange={onChange} />;
  }
}

/** A plain number, committed on blur or Enter. */
function NumberField({ label, value, onChange }: { label: string; value: number; onChange: (value: number) => void }) {
  const [draft, setDraft] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const commit = () => {
    if (draft === null) return;
    const n = Number(draft.trim());
    if (draft.trim() === "" || !Number.isFinite(n)) {
      setError("Enter a number.");
      return;
    }
    setDraft(null);
    setError(null);
    onChange(n);
  };
  return (
    <label className="field field--mono field--inline">
      <span className="field-label">{label}</span>
      <input
        type="text"
        inputMode="decimal"
        size={6}
        value={draft ?? String(value)}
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
  );
}

const bayModeOptions: { mode: BayMode["mode"]; label: string }[] = [
  { mode: "even", label: "Even" },
  { mode: "ratio", label: "Ratio" },
  { mode: "fixed", label: "Fixed" },
];

/** A new size for a Bay switched to fixed, until the user enters one. */
const defaultFixedSize = 300;

/**
 * One row per Bay: a segmented Even / Ratio / Fixed control and, for ratio
 * or fixed, a value field. Entries left over from Bays that no longer exist
 * are shown so they can be removed.
 */
function BaysField({
  field,
  modes,
  onChange,
}: {
  field: Extract<ParamField, { control: "bays" }>;
  modes: BayMode[];
  onChange: (modes: BayMode[]) => void;
}) {
  const fixedAtFault = useContext(BuildErrorCodes).some((code) => bayErrorCodes.includes(code));
  const rows = Math.max(field.count, modes.length);
  const modeAt = (i: number): BayMode => modes[i] ?? { mode: "even" };
  const setAt = (i: number, mode: BayMode) =>
    onChange(Array.from({ length: Math.max(rows, i + 1) }, (_, j) => (j === i ? mode : modeAt(j))));

  return (
    <fieldset className="bays">
      <legend>{field.label}</legend>
      {Array.from({ length: rows }, (_, i) => {
        const mode = modeAt(i);
        const extra = i >= field.count;
        const name = `${field.itemLabel} ${i + 1}`;
        return (
          <div key={i} className="bay-row">
            <span className="bay-row__name">
              {name}
              {extra && " (no such " + field.itemLabel + ")"}
            </span>
            <span role="group" aria-label={`${name} sizing`} className="seg">
              {bayModeOptions.map((o) => (
                <button
                  key={o.mode}
                  type="button"
                  className="btn"
                  aria-pressed={mode.mode === o.mode}
                  onClick={() => {
                    if (o.mode === mode.mode) return;
                    setAt(
                      i,
                      o.mode === "even"
                        ? { mode: "even" }
                        : o.mode === "ratio"
                          ? { mode: "ratio", weight: 1 }
                          : { mode: "fixed", size: defaultFixedSize },
                    );
                  }}
                >
                  {o.label}
                </button>
              ))}
            </span>
            {mode.mode === "ratio" && (
              <NumberField label="Weight" value={mode.weight} onChange={(weight) => setAt(i, { mode: "ratio", weight })} />
            )}
            {mode.mode === "fixed" && (
              <LengthField
                label="Size"
                inline
                invalid={fixedAtFault}
                value={mode.size}
                onChange={(size) => setAt(i, { mode: "fixed", size })}
              />
            )}
            {extra && (
              <button type="button" className="text-btn" onClick={() => onChange(modes.slice(0, i))}>
                Remove
              </button>
            )}
          </div>
        );
      })}
    </fieldset>
  );
}

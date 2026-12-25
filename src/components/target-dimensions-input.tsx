"use client";

import { useState } from "react";
import type { TargetDimensions } from "@/engine";
import { formatLength } from "@/units/format";
import { parseLength } from "@/units/parse";
import { useDisplayUnit } from "./units";

type Dimension = keyof TargetDimensions;

const fields: { key: Dimension; label: string; name: string }[] = [
  { key: "width", label: "W", name: "Width" },
  { key: "height", label: "H", name: "Height" },
  { key: "depth", label: "D", name: "Depth" },
];

/**
 * W, H and D fields that accept mm, inches with fractions, or feet-and-inches.
 * `large` draws them as the big Mono fields of the New Project flow, beside a
 * box outline whose edited dimension lights up. `invalid` outlines the fields
 * at fault for a Build Error.
 */
export function TargetDimensionsInput({
  value,
  onChange,
  large = false,
  invalid = false,
}: {
  value: TargetDimensions;
  onChange: (value: TargetDimensions) => void;
  large?: boolean;
  invalid?: boolean;
}) {
  const [editing, setEditing] = useState<Dimension | null>(null);
  const inputs = (
    <fieldset className="dims">
      <legend>Target Dimensions</legend>
      {fields.map(({ key, label, name }) => (
        <LengthField
          key={key}
          label={label}
          title={name}
          value={value[key]}
          large={large}
          invalid={invalid}
          onChange={(mm) => onChange({ ...value, [key]: mm })}
          onFocus={() => setEditing(key)}
          onBlur={() => setEditing((current) => (current === key ? null : current))}
        />
      ))}
    </fieldset>
  );
  if (!large) return inputs;
  return (
    <div className="dims-with-outline">
      {inputs}
      <BoxOutline editing={editing} />
    </div>
  );
}

/** A box outline of the furniture with W, H and D dimension lines; the one being edited is highlighted. */
function BoxOutline({ editing }: { editing: Dimension | null }) {
  const line = (dimension: Dimension) =>
    editing === dimension
      ? { stroke: "var(--hot)", strokeWidth: 4 }
      : { stroke: "var(--ink-dim)", strokeWidth: 1.5, strokeDasharray: "4 3" };
  const text = (dimension: Dimension) => ({
    fill: editing === dimension ? "var(--hot-text)" : "var(--ink-dim)",
    fontFamily: "var(--font-mono)",
    fontWeight: 600,
    fontSize: 14,
  });
  return (
    <svg className="box-outline" viewBox="0 0 200 190" aria-hidden="true">
      <g fill="none" stroke="var(--ink)" strokeWidth={1.5} strokeLinejoin="round">
        {/* Front face, top and right side of the bounding box. */}
        <rect x={20} y={50} width={110} height={110} fill="var(--ink)" fillOpacity={0.05} />
        <polygon points="20,50 60,20 170,20 130,50" fill="var(--ink)" fillOpacity={0.08} />
        <polygon points="130,50 170,20 170,130 130,160" fill="var(--ink)" fillOpacity={0.03} />
      </g>
      <line x1={20} y1={175} x2={130} y2={175} {...line("width")} />
      <text x={75} y={188} textAnchor="middle" {...text("width")}>
        W
      </text>
      <line x1={185} y1={20} x2={185} y2={130} {...line("height")} />
      <text x={193} y={80} textAnchor="middle" {...text("height")}>
        H
      </text>
      <line x1={140} y1={168} x2={180} y2={138} {...line("depth")} />
      <text x={168} y={170} textAnchor="middle" {...text("depth")}>
        D
      </text>
    </svg>
  );
}

/**
 * One length field that accepts mm, inches with fractions, or feet-and-inches,
 * committed on blur or Enter. Zero is accepted only with `allowZero`.
 */
export function LengthField({
  label,
  title,
  value,
  onChange,
  allowZero = false,
  large = false,
  inline = false,
  invalid = false,
  onFocus,
  onBlur,
}: {
  label: string;
  /** A longer name for the field, when `label` is short (e.g. "W"). */
  title?: string;
  value: number;
  onChange: (mm: number) => void;
  allowZero?: boolean;
  large?: boolean;
  /** Label and field on one line. */
  inline?: boolean;
  /** Outlined as at fault for a Build Error. */
  invalid?: boolean;
  onFocus?: () => void;
  onBlur?: () => void;
}) {
  const unit = useDisplayUnit();
  // While the user is typing, `draft` holds their text; otherwise the field shows the value in the current unit.
  const [draft, setDraft] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const commit = () => {
    if (draft === null) return;
    const result = parseLength(draft, unit, { allowZero });
    if (result.ok) {
      onChange(result.mm);
      setDraft(null);
      setError(null);
    } else {
      setError(result.message);
    }
  };

  const className = [
    "field",
    "field--mono",
    large && "field--large",
    inline && "field--inline",
    invalid && "field--error",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <label className={className} title={title}>
      <span className="field-label">{label}</span>
      <input
        type="text"
        value={draft ?? formatLength(value, unit)}
        aria-label={title}
        aria-invalid={error !== null || invalid}
        size={inline ? 9 : undefined}
        onChange={(event) => setDraft(event.target.value)}
        onFocus={onFocus}
        onBlur={() => {
          commit();
          onBlur?.();
        }}
        onKeyDown={(event) => {
          if (event.key === "Enter") commit();
          if (event.key === "Escape") {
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

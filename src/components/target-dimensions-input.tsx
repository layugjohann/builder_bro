"use client";

import { useState } from "react";
import type { TargetDimensions } from "@/engine";
import { formatLength } from "@/units/format";
import { parseLength } from "@/units/parse";
import { useDisplayUnit } from "./units";

const fields: { key: keyof TargetDimensions; label: string }[] = [
  { key: "width", label: "W" },
  { key: "height", label: "H" },
  { key: "depth", label: "D" },
];

/** W, H and D fields that accept mm, inches with fractions, or feet-and-inches. */
export function TargetDimensionsInput({
  value,
  onChange,
}: {
  value: TargetDimensions;
  onChange: (value: TargetDimensions) => void;
}) {
  return (
    <fieldset>
      <legend>Target Dimensions</legend>
      {fields.map(({ key, label }) => (
        <LengthField
          key={key}
          label={label}
          value={value[key]}
          onChange={(mm) => onChange({ ...value, [key]: mm })}
        />
      ))}
    </fieldset>
  );
}

/**
 * One length field that accepts mm, inches with fractions, or feet-and-inches,
 * committed on blur or Enter. Zero is accepted only with `allowZero`.
 */
export function LengthField({
  label,
  value,
  onChange,
  allowZero = false,
}: {
  label: string;
  value: number;
  onChange: (mm: number) => void;
  allowZero?: boolean;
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

  return (
    <label style={{ display: "block" }}>
      {label}{" "}
      <input
        type="text"
        value={draft ?? formatLength(value, unit)}
        aria-invalid={error !== null}
        onChange={(event) => setDraft(event.target.value)}
        onBlur={commit}
        onKeyDown={(event) => {
          if (event.key === "Enter") commit();
          if (event.key === "Escape") {
            setDraft(null);
            setError(null);
          }
        }}
      />
      {error && <span role="alert"> {error}</span>}
    </label>
  );
}

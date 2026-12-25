"use client";

import type { DisplayUnit } from "@/units/format";
import { useSettings } from "./settings";

/** The display unit every dimension on the page is shown in: the saved unit preference, imperial by default. */
export function useDisplayUnit(): DisplayUnit {
  return useSettings().settings.displayUnit;
}

const options: { unit: DisplayUnit; label: string }[] = [
  { unit: "imperial", label: "in" },
  { unit: "mm", label: "mm" },
];

/** A segmented in/mm switch that changes every dimension in the app and is remembered. */
export function UnitToggle() {
  const { settings, updateSettings } = useSettings();
  const unit = settings.displayUnit;
  return (
    <div role="group" aria-label="Units" className="seg">
      {options.map((option) => (
        <button
          key={option.unit}
          type="button"
          className="btn"
          aria-pressed={unit === option.unit}
          onClick={() => updateSettings({ displayUnit: option.unit })}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

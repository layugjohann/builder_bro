"use client";

import { createContext, useContext, useState, type ReactNode } from "react";
import { defaultDisplayUnit, type DisplayUnit } from "@/units/format";

type UnitContextValue = { unit: DisplayUnit; setUnit: (unit: DisplayUnit) => void };

const UnitContext = createContext<UnitContextValue>({ unit: defaultDisplayUnit, setUnit: () => {} });

/** Holds the page-wide display unit, imperial by default. */
export function UnitProvider({ children }: { children: ReactNode }) {
  const [unit, setUnit] = useState<DisplayUnit>(defaultDisplayUnit);
  return <UnitContext.Provider value={{ unit, setUnit }}>{children}</UnitContext.Provider>;
}

/** The display unit every dimension on the page is shown in. */
export function useDisplayUnit(): DisplayUnit {
  return useContext(UnitContext).unit;
}

const options: { unit: DisplayUnit; label: string }[] = [
  { unit: "imperial", label: "in" },
  { unit: "mm", label: "mm" },
];

/** A segmented in/mm switch that changes every dimension on the page. */
export function UnitToggle() {
  const { unit, setUnit } = useContext(UnitContext);
  return (
    <div role="group" aria-label="Units">
      {options.map((option) => (
        <button
          key={option.unit}
          type="button"
          aria-pressed={unit === option.unit}
          onClick={() => setUnit(option.unit)}
          style={{ fontWeight: unit === option.unit ? "bold" : "normal" }}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

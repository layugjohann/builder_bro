"use client";

import dynamic from "next/dynamic";
import { useCallback, useMemo, useState } from "react";
import { buildPlan, type BuildPlanResult, type Design, type TargetDimensions } from "@/engine";
import { shoppingListItemId } from "@/project-store";
import { formatLength, formatLumberLength, formatMessageLengths } from "@/units/format";
import { DesignEditor } from "./design-editor";
import { TargetDimensionsInput } from "./target-dimensions-input";
import { useSettings } from "./settings";
import { useDisplayUnit } from "./units";

// three.js needs a browser, so the 3D view is left out of the server render.
const PlanViewer = dynamic(() => import("./plan-viewer").then((m) => m.PlanViewer), {
  ssr: false,
  loading: () => <div style={{ height: "44vh", minHeight: 280 }} aria-hidden />,
});

/** Builds a Design's Build Plan with the user's Stock Catalog, Kerf and owned tools. */
export function useBuildPlanner() {
  const { settings } = useSettings();
  const { stockCatalog, kerf, ownedToolIds } = settings;
  return useCallback(
    (design: Design, targetDimensions: TargetDimensions): BuildPlanResult =>
      buildPlan(design, targetDimensions, stockCatalog, { kerf, ownedToolIds }),
    [stockCatalog, kerf, ownedToolIds],
  );
}

/** Build Progress ticks to show on the Cut List and Shopping List, and how to change them. */
export type BuildProgressControls = {
  cutPartIds: readonly string[];
  boughtItemIds: readonly string[];
  onPartCutChange: (partId: string, cut: boolean) => void;
  onItemBoughtChange: (itemId: string, bought: boolean) => void;
};

/**
 * A Design's Build Plan, with editable Target Dimensions and the Design
 * editor, shown in the current display unit. Every edit rebuilds the plan.
 * With `buildProgress`, Parts and Shopping List items can be ticked off;
 * without it (Sample Projects) there are no tick controls.
 */
export function BuildPlanView({
  design,
  targetDimensions,
  onTargetDimensionsChange,
  onDesignChange,
  buildProgress,
}: {
  design: Design;
  targetDimensions: TargetDimensions;
  onTargetDimensionsChange: (targetDimensions: TargetDimensions) => void;
  onDesignChange: (design: Design) => void;
  buildProgress?: BuildProgressControls;
}) {
  const unit = useDisplayUnit();
  const [selectedPartId, setSelectedPartId] = useState<string | null>(null);
  const { settings, updateSettings } = useSettings();
  const { stockCatalog, ownedToolIds } = settings;
  const planner = useBuildPlanner();
  const result = useMemo(() => planner(design, targetDimensions), [planner, design, targetDimensions]);
  const stock = (id: string) => stockCatalog.find((s) => s.id === id);
  const stockName = (id: string) => stock(id)?.name ?? id;
  const length = (mm: number) => formatLength(mm, unit);
  const { width, height, depth } = targetDimensions;
  const plan = result.ok ? result.plan : null;
  const selectedPart = plan?.parts.find((p) => p.id === selectedPartId);
  // Selecting a Part highlights every identical Part: its whole Cut List row.
  const selectedEntry = selectedPart && plan?.cutList.find((entry) => entry.partIds.includes(selectedPart.id));
  const selectedLabel =
    selectedPart &&
    `${selectedPart.name} · ${length(selectedPart.length)} × ${length(selectedPart.width)} × ${length(selectedPart.thickness)}` +
      (selectedEntry && selectedEntry.quantity > 1 ? ` · ${selectedEntry.name} ×${selectedEntry.quantity}` : "");

  const empty = design.assemblies.length === 0;
  const editor = (
    <DesignEditor
      design={design}
      stockCatalog={stockCatalog}
      onChange={onDesignChange}
      selectedAssemblyPath={selectedPart?.assemblyPath ?? null}
    />
  );

  return (
    <section>
      <TargetDimensionsInput value={targetDimensions} onChange={onTargetDimensionsChange} />
      <p>
        {length(width)} W × {length(height)} H × {length(depth)} D
      </p>
      {!result.ok && (
        <div role="alert">
          <h2>Build Errors</h2>
          <p>This Design can&apos;t be built as specified, so there is no Build Plan.</p>
          <ul>
            {result.errors.map((error) => (
              <li key={error.message}>{formatMessageLengths(error.message, unit)}</li>
            ))}
          </ul>
        </div>
      )}
      {empty ? (
        editor
      ) : result.ok ? (
        <>
          <PlanViewer
            parts={result.plan.parts}
            selectedPartIds={selectedEntry?.partIds ?? []}
            onSelectPart={setSelectedPartId}
            label={selectedLabel ?? null}
          />
          {result.plan.warnings.length > 0 && (
            <p>
              {result.plan.warnings.length} Build Warning{result.plan.warnings.length === 1 ? "" : "s"}: see below.
            </p>
          )}
          {buildProgress && (
            <p aria-live="polite">
              Cut {result.plan.parts.filter((p) => buildProgress.cutPartIds.includes(p.id)).length} of{" "}
              {result.plan.parts.length}
            </p>
          )}
          {editor}
          <h2>Cut List</h2>
          <table>
            <thead>
              <tr>
                <th>Part</th>
                <th>Qty</th>
                <th>Length × Width × Thickness</th>
                <th>Stock</th>
              </tr>
            </thead>
            <tbody>
              {result.plan.cutList.map((entry) => (
                <tr
                  key={entry.partIds[0]}
                  aria-selected={entry === selectedEntry}
                  style={entry === selectedEntry ? { background: "#ffd23f", color: "#111111" } : undefined}
                >
                  <td>{entry.name}</td>
                  <td>{entry.quantity}</td>
                  <td>
                    {length(entry.length)} × {length(entry.width)} × {length(entry.thickness)}
                  </td>
                  <td>{stockName(entry.stockId)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {buildProgress && (
            <section aria-label="Parts to cut">
              <h3>Parts to cut</h3>
              <p>Tick a Part when it&apos;s cut.</p>
              <ul>
                {result.plan.parts.map((part) => (
                  <li key={part.id}>
                    <label>
                      <input
                        type="checkbox"
                        checked={buildProgress.cutPartIds.includes(part.id)}
                        onChange={(e) => buildProgress.onPartCutChange(part.id, e.target.checked)}
                      />{" "}
                      {part.name} · {length(part.length)} × {length(part.width)} × {length(part.thickness)} ·{" "}
                      {stockName(part.stockId)}
                    </label>
                  </li>
                ))}
              </ul>
            </section>
          )}
          <h2>Shopping List</h2>
          {buildProgress && <p>Tick an item when it&apos;s bought.</p>}
          <table>
            <thead>
              <tr>
                {buildProgress && <th>Bought</th>}
                <th>Item</th>
                <th>Qty</th>
                <th>Size</th>
              </tr>
            </thead>
            <tbody>
              {result.plan.shoppingList.stock.map((item) => (
                <tr key={shoppingListItemId(item)}>
                  {buildProgress && <BoughtCell itemId={shoppingListItemId(item)} label={stockName(item.stockId)} controls={buildProgress} />}
                  <td>{stockName(item.stockId)}</td>
                  <td>
                    {item.quantity} {item.kind === "sheet" ? "sheet" : "board"}
                    {item.quantity === 1 ? "" : "s"}
                  </td>
                  <td>
                    {item.kind === "sheet"
                      ? `${length(item.length)} × ${length(stock(item.stockId)?.width ?? 0)}`
                      : formatLumberLength(item.length, unit)}
                  </td>
                </tr>
              ))}
              {result.plan.shoppingList.hardware.map((item) => (
                <tr key={shoppingListItemId(item)}>
                  {buildProgress && <BoughtCell itemId={shoppingListItemId(item)} label={item.name} controls={buildProgress} />}
                  <td>{item.name}</td>
                  <td>{item.quantity}</td>
                  <td></td>
                </tr>
              ))}
            </tbody>
          </table>
          <h2>Tool List</h2>
          <p>Tick the tools you own. They&apos;re remembered for every Project in Settings.</p>
          {[
            { heading: "Need", tools: result.plan.toolList.filter((tool) => !tool.owned) },
            { heading: "Have", tools: result.plan.toolList.filter((tool) => tool.owned) },
          ].map(({ heading, tools }) => (
            <section key={heading} aria-label={`Tools you ${heading.toLowerCase()}`}>
              <h3>
                {heading} ({tools.length})
              </h3>
              {tools.length === 0 ? (
                <p>{heading === "Need" ? "You own every tool this Build Plan needs." : "None yet."}</p>
              ) : (
                <ul>
                  {tools.map((tool) => (
                    <li key={tool.id}>
                      <label>
                        <input
                          type="checkbox"
                          checked={tool.owned}
                          onChange={(e) =>
                            updateSettings({
                              ownedToolIds: e.target.checked
                                ? [...ownedToolIds, tool.id]
                                : ownedToolIds.filter((id) => id !== tool.id),
                            })
                          }
                        />{" "}
                        {tool.owned ? "Have" : "Need"} · {tool.name}
                      </label>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          ))}
          <h2>Build Warnings</h2>
          {result.plan.warnings.length === 0 ? (
            <p>None.</p>
          ) : (
            <ul>
              {result.plan.warnings.map((warning) => (
                <li key={warning.message}>{formatMessageLengths(warning.message, unit)}</li>
              ))}
            </ul>
          )}
        </>
      ) : (
        editor
      )}
    </section>
  );
}

/** A Shopping List row's tick box. */
function BoughtCell({ itemId, label, controls }: { itemId: string; label: string; controls: BuildProgressControls }) {
  return (
    <td>
      <input
        type="checkbox"
        aria-label={`Bought ${label}`}
        checked={controls.boughtItemIds.includes(itemId)}
        onChange={(e) => controls.onItemBoughtChange(itemId, e.target.checked)}
      />
    </td>
  );
}

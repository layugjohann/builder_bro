"use client";

import dynamic from "next/dynamic";
import { useMemo, useState } from "react";
import { buildPlan, type Design, type TargetDimensions } from "@/engine";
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

/**
 * A Design's Build Plan, with editable Target Dimensions and the Design
 * editor, shown in the current display unit. Every edit rebuilds the plan.
 */
export function BuildPlanView({
  design,
  targetDimensions,
  onTargetDimensionsChange,
  onDesignChange,
}: {
  design: Design;
  targetDimensions: TargetDimensions;
  onTargetDimensionsChange: (targetDimensions: TargetDimensions) => void;
  onDesignChange: (design: Design) => void;
}) {
  const unit = useDisplayUnit();
  const [selectedPartId, setSelectedPartId] = useState<string | null>(null);
  const { settings, updateSettings } = useSettings();
  const { stockCatalog, kerf, ownedToolIds } = settings;
  const result = useMemo(
    () => buildPlan(design, targetDimensions, stockCatalog, { kerf, ownedToolIds }),
    [design, targetDimensions, stockCatalog, kerf, ownedToolIds],
  );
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
          <h2>Shopping List</h2>
          <table>
            <thead>
              <tr>
                <th>Item</th>
                <th>Qty</th>
                <th>Size</th>
              </tr>
            </thead>
            <tbody>
              {result.plan.shoppingList.stock.map((item) => (
                <tr key={`${item.stockId}|${item.length}`}>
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
                <tr key={item.id}>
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

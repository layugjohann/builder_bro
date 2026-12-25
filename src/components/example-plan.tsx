"use client";

import { useState } from "react";
import { buildPlan, defaultSettings, defaultStockCatalog, type Design, type TargetDimensions } from "@/engine";
import { formatLength, formatLumberLength, formatMessageLengths } from "@/units/format";
import { TargetDimensionsInput } from "./target-dimensions-input";
import { useDisplayUnit } from "./units";

/** A worked example's Build Plan, with editable Target Dimensions, shown in the current display unit. */
export function ExamplePlan({
  title,
  design,
  initialTargetDimensions,
}: {
  title: string;
  design: Design;
  initialTargetDimensions: TargetDimensions;
}) {
  const unit = useDisplayUnit();
  const [targetDimensions, setTargetDimensions] = useState(initialTargetDimensions);
  const result = buildPlan(design, targetDimensions, defaultStockCatalog, defaultSettings);
  const stock = (id: string) => defaultStockCatalog.find((s) => s.id === id);
  const stockName = (id: string) => stock(id)?.name ?? id;
  const length = (mm: number) => formatLength(mm, unit);
  const { width, height, depth } = targetDimensions;

  return (
    <section>
      <h1>{title}</h1>
      <TargetDimensionsInput value={targetDimensions} onChange={setTargetDimensions} />
      <p>
        {length(width)} W × {length(height)} H × {length(depth)} D
      </p>
      {result.ok ? (
        <>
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
                <tr key={entry.partIds[0]}>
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
          <ul>
            {result.plan.toolList.map((tool) => (
              <li key={tool.id}>{tool.name}</li>
            ))}
          </ul>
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
        <>
          <h2>Build Errors</h2>
          <p>This Design can&apos;t be built as specified, so there is no Build Plan.</p>
          <ul>
            {result.errors.map((error) => (
              <li key={error.message}>{formatMessageLengths(error.message, unit)}</li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}

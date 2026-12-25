import { buildPlan, defaultSettings, defaultStockCatalog, type Design, type TargetDimensions } from "@/engine";
import { exampleADesign, exampleATargetDimensions } from "@/samples/example-a";
import { exampleBDesign, exampleBTargetDimensions } from "@/samples/example-b";
import { exampleCFixedBayDesign, exampleCTooTallTargetDimensions } from "@/samples/example-c";

export default function Home() {
  return (
    <main>
      <Example title="Example A: bookcase" design={exampleADesign} targetDimensions={exampleATargetDimensions} />
      <Example title="Example B: desk" design={exampleBDesign} targetDimensions={exampleBTargetDimensions} />
      <Example
        title="Example C: bookcase 2600 mm tall"
        design={exampleADesign}
        targetDimensions={exampleCTooTallTargetDimensions}
      />
      <Example
        title="Example C: bookcase with one Bay fixed at 1800 mm"
        design={exampleCFixedBayDesign}
        targetDimensions={exampleATargetDimensions}
      />
    </main>
  );
}

function Example({ title, design, targetDimensions }: { title: string; design: Design; targetDimensions: TargetDimensions }) {
  const { width, height, depth } = targetDimensions;
  const result = buildPlan(design, targetDimensions, defaultStockCatalog, defaultSettings);
  const stockName = (id: string) => defaultStockCatalog.find((s) => s.id === id)?.name ?? id;
  const stockWidth = (id: string) => defaultStockCatalog.find((s) => s.id === id)?.width;

  return (
    <section>
      <h1>{title}</h1>
      <p>
        Target Dimensions: {width} W × {height} H × {depth} D mm
      </p>
      {result.ok ? (
        <>
          <h2>Cut List</h2>
          <table>
            <thead>
              <tr>
                <th>Part</th>
                <th>Qty</th>
                <th>Length × Width × Thickness (mm)</th>
                <th>Stock</th>
              </tr>
            </thead>
            <tbody>
              {result.plan.cutList.map((entry) => (
                <tr key={entry.partIds[0]}>
                  <td>{entry.name}</td>
                  <td>{entry.quantity}</td>
                  <td>
                    {entry.length} × {entry.width} × {entry.thickness}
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
                <th>Size (mm)</th>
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
                  <td>{item.kind === "sheet" ? `${item.length} × ${stockWidth(item.stockId)}` : item.length}</td>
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
                <li key={warning.message}>{warning.message}</li>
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
              <li key={error.message}>{error.message}</li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}

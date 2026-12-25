import { buildPlan, defaultSettings, defaultStockCatalog } from "@/engine";
import { exampleADesign, exampleATargetDimensions } from "@/samples/example-a";

export default function Home() {
  const { width, height, depth } = exampleATargetDimensions;
  const result = buildPlan(exampleADesign, exampleATargetDimensions, defaultStockCatalog, defaultSettings);
  const stockName = (id: string) => defaultStockCatalog.find((s) => s.id === id)?.name ?? id;
  const stockWidth = (id: string) => defaultStockCatalog.find((s) => s.id === id)?.width;

  return (
    <main>
      <h1>Example A: bookcase</h1>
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
        </>
      ) : (
        <ul>
          {result.errors.map((error) => (
            <li key={error.message}>{error.message}</li>
          ))}
        </ul>
      )}
    </main>
  );
}

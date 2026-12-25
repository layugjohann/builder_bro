import { buildPlan, defaultSettings, defaultStockCatalog } from "@/engine";
import { exampleADesign, exampleATargetDimensions } from "@/samples/example-a";

export default function Home() {
  const { width, height, depth } = exampleATargetDimensions;
  const result = buildPlan(exampleADesign, exampleATargetDimensions, defaultStockCatalog, defaultSettings);
  const stockName = (id: string) => defaultStockCatalog.find((s) => s.id === id)?.name ?? id;

  return (
    <main>
      <h1>Example A: bookcase (no Back Panel yet)</h1>
      <p>
        Target Dimensions: {width} W × {height} H × {depth} D mm
      </p>
      <h2>Cut List</h2>
      {result.ok ? (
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

import type { Part, Vec3 } from "@/engine";

/** Looking down at three-quarters from the front-right: further back is further left and higher. */
function project({ x, y, z }: Vec3): [number, number] {
  return [x * 0.9 - y * 0.45, -(z + y * 0.35)];
}

/** The 12 edges of a Part's box, as pairs of corner indices (bit 0: x, bit 1: y, bit 2: z). */
const edges: [number, number][] = [
  [0, 1], [2, 3], [4, 5], [6, 7],
  [0, 2], [1, 3], [4, 6], [5, 7],
  [0, 4], [1, 5], [2, 6], [3, 7],
];

/** The faces seen from the front-right and above: front, right side and top. */
const faces: number[][] = [
  [0, 1, 5, 4],
  [1, 3, 7, 5],
  [4, 5, 7, 6],
];

function corners(part: Part): [number, number][] {
  const { min, size } = part.placement;
  return Array.from({ length: 8 }, (_, i) =>
    project({
      x: min.x + (i & 1 ? size.x : 0),
      y: min.y + (i & 2 ? size.y : 0),
      z: min.z + (i & 4 ? size.z : 0),
    }),
  );
}

/**
 * A small line drawing of a Build Plan's Parts in the 3D view's style
 * (see-through faces, crisp ink edges), for Project cards. It only draws the
 * boxes it is given.
 */
export function PlanDrawing({ parts, className }: { parts: Part[]; className?: string }) {
  const drawn = parts.map(corners);
  const xs = drawn.flat().map(([x]) => x);
  const ys = drawn.flat().map(([, y]) => y);
  const minX = Math.min(...xs);
  const minY = Math.min(...ys);
  const width = Math.max(...xs) - minX || 1;
  const height = Math.max(...ys) - minY || 1;
  const pad = Math.max(width, height) * 0.06;
  const point = ([x, y]: [number, number]) => `${x},${y}`;

  return (
    <svg
      className={className}
      viewBox={`${minX - pad} ${minY - pad} ${width + 2 * pad} ${height + 2 * pad}`}
      preserveAspectRatio="xMidYMid meet"
      aria-hidden="true"
    >
      {drawn.map((c, i) => (
        <g key={parts[i].id}>
          {faces.map((face, f) => (
            <polygon key={f} points={face.map((j) => point(c[j])).join(" ")} fill="var(--ink)" fillOpacity={0.06} />
          ))}
          {edges.map(([a, b], e) => (
            <line
              key={e}
              x1={c[a][0]}
              y1={c[a][1]}
              x2={c[b][0]}
              y2={c[b][1]}
              stroke="var(--ink)"
              strokeWidth={1.25}
              vectorEffect="non-scaling-stroke"
              strokeLinecap="round"
            />
          ))}
        </g>
      ))}
    </svg>
  );
}

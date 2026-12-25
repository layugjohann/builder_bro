"use client";

import { Canvas, useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { BoxGeometry, EdgesGeometry, type Group, type PerspectiveCamera, Vector3 } from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import type { Part, Vec3 } from "@/engine";
import { explodeFactor, explodeOffsets, placementBounds, placementCenter } from "@/viewer/explode";

/**
 * The 3D view of a Build Plan: draws each Part as the box it is placed in,
 * and nothing else. Drag rotates, pinch or scroll zooms, and tapping a Part
 * selects it.
 */
export function PlanViewer({
  parts,
  selectedPartIds,
  onSelectPart,
  label,
}: {
  parts: Part[];
  /** The Parts drawn highlighted, e.g. every Part identical to the one tapped. */
  selectedPartIds: string[];
  /** Called with the tapped Part's id, or null when empty space is tapped. */
  onSelectPart: (partId: string | null) => void;
  /** Text shown in the tag at the top of the view, e.g. the selected Part's name and dimensions. */
  label: string | null;
}) {
  const [exploded, setExploded] = useState(false);
  const [resetCount, setResetCount] = useState(0);
  const colors = useViewerColors();
  const reducedMotion = useMediaQuery("(prefers-reduced-motion: reduce)");
  const pointerDown = useRef<{ x: number; y: number } | null>(null);

  const bounds = useMemo(() => placementBounds(parts), [parts]);
  const offsets = useMemo(() => explodeOffsets(parts), [parts]);
  const radius = (Math.hypot(bounds.size.x, bounds.size.y, bounds.size.z) / 2) * (exploded ? 1 + explodeFactor : 1);
  const selected = new Set(selectedPartIds);

  // A drag that rotates the view also ends in a click; only a tap that barely moved selects.
  const isTap = (event: { clientX: number; clientY: number }) => {
    const down = pointerDown.current;
    return !down || Math.hypot(event.clientX - down.x, event.clientY - down.y) < 6;
  };

  return (
    <div
      style={{ position: "relative", width: "100%", height: "44vh", minHeight: 280, touchAction: "none" }}
      onPointerDown={(event) => {
        pointerDown.current = { x: event.clientX, y: event.clientY };
      }}
    >
      <Canvas
        aria-label="3D view of the Build Plan. Drag to rotate, pinch or scroll to zoom, tap a Part to see its name and dimensions."
        camera={{ fov: 40, near: 1, far: 100000, position: [0, 0, 3000] }}
        gl={{ alpha: true, antialias: true }}
        onPointerMissed={(event) => {
          if (isTap(event)) onSelectPart(null);
        }}
      >
        <CameraControls radius={radius} resetCount={resetCount} />
        {/* The Build Plan is z-up with y running front→back; three.js is y-up with +z towards the viewer. */}
        <group rotation={[-Math.PI / 2, 0, 0]}>
          <group position={[-bounds.center.x, -bounds.center.y, -bounds.center.z]}>
            {parts.map((part) => (
              <PartBox
                key={part.id}
                part={part}
                offset={exploded ? offsets.get(part.id) : undefined}
                selected={selected.has(part.id)}
                colors={colors}
                animate={!reducedMotion}
                onTap={(event) => {
                  event.stopPropagation();
                  if (!isTap(event.nativeEvent)) return;
                  onSelectPart(selected.has(part.id) ? null : part.id);
                }}
              />
            ))}
          </group>
        </group>
      </Canvas>
      {label && (
        <div
          role="status"
          style={{
            position: "absolute",
            top: 8,
            left: "50%",
            transform: "translateX(-50%)",
            maxWidth: "calc(100% - 16px)",
            padding: "4px 10px",
            borderRadius: 4,
            background: "#ffd23f",
            color: "#111111",
            fontFamily: "var(--font-geist-mono), monospace",
            fontVariantNumeric: "tabular-nums",
            fontWeight: 600,
            textAlign: "center",
            pointerEvents: "none",
          }}
        >
          {label}
        </div>
      )}
      <div style={{ position: "absolute", left: 8, bottom: 8, display: "flex", gap: 8 }}>
        <ViewerButton pressed={exploded} onClick={() => setExploded((value) => !value)}>
          Explode
        </ViewerButton>
        <ViewerButton
          onClick={() => {
            setExploded(false);
            setResetCount((count) => count + 1);
            onSelectPart(null);
          }}
        >
          Reset
        </ViewerButton>
      </div>
    </div>
  );
}

function ViewerButton({
  pressed,
  onClick,
  children,
}: {
  pressed?: boolean;
  onClick: () => void;
  children: string;
}) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      onClick={onClick}
      style={{
        minWidth: 44,
        minHeight: 44,
        padding: "0 12px",
        borderRadius: 4,
        border: "1.5px solid currentColor",
        background: pressed ? "var(--foreground)" : "var(--background)",
        color: pressed ? "var(--background)" : "var(--foreground)",
        font: "inherit",
      }}
    >
      {children}
    </button>
  );
}

type ViewerColors = { ink: string; face: string; faceOpacity: number; hot: string };

const darkColors: ViewerColors = { ink: "#dfeaff", face: "#ffffff", faceOpacity: 0.12, hot: "#ffd23f" };
const lightColors: ViewerColors = { ink: "#0f3d7a", face: "#0f3d7a", faceOpacity: 0.06, hot: "#ffd23f" };

function useViewerColors(): ViewerColors {
  return useMediaQuery("(prefers-color-scheme: dark)") ? darkColors : lightColors;
}

function useMediaQuery(query: string): boolean {
  return useSyncExternalStore(
    (onChange) => {
      const media = window.matchMedia(query);
      media.addEventListener("change", onChange);
      return () => media.removeEventListener("change", onChange);
    },
    () => window.matchMedia(query).matches,
    () => false,
  );
}

/** One Part, drawn as see-through faces with crisp edges at its placement. */
function PartBox({
  part,
  offset,
  selected,
  colors,
  animate,
  onTap,
}: {
  part: Part;
  offset: Vec3 | undefined;
  selected: boolean;
  colors: ViewerColors;
  animate: boolean;
  onTap: (event: ThreeEvent<MouseEvent>) => void;
}) {
  const { size } = part.placement;
  const geometry = useMemo(() => new BoxGeometry(size.x, size.y, size.z), [size.x, size.y, size.z]);
  const edges = useMemo(() => new EdgesGeometry(geometry), [geometry]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  useEffect(() => () => edges.dispose(), [edges]);

  const center = placementCenter(part);
  const target = useMemo(
    () => new Vector3(center.x + (offset?.x ?? 0), center.y + (offset?.y ?? 0), center.z + (offset?.z ?? 0)),
    [center.x, center.y, center.z, offset?.x, offset?.y, offset?.z],
  );
  const ref = useRef<Group>(null);
  const placed = useRef(false);

  useFrame((_, delta) => {
    const group = ref.current;
    if (!group) return;
    if (!animate || !placed.current) {
      group.position.copy(target);
      placed.current = true;
      return;
    }
    group.position.lerp(target, Math.min(1, delta * 8));
  });

  return (
    <group ref={ref}>
      <mesh geometry={geometry} onClick={onTap} renderOrder={selected ? 1 : 0}>
        <meshBasicMaterial
          color={selected ? colors.hot : colors.face}
          transparent
          opacity={selected ? 0.8 : colors.faceOpacity}
          depthWrite={false}
        />
        <lineSegments geometry={edges}>
          <lineBasicMaterial color={selected ? colors.hot : colors.ink} />
        </lineSegments>
      </mesh>
    </group>
  );
}

/** Looking down at three-quarters from the front-right (three.js is y-up, +z towards the viewer). */
const defaultViewDirection = new Vector3(1, 0.8, 1.6).normalize();

/** Orbit controls (drag rotates, pinch or scroll zooms) and a camera that keeps the whole piece in view. */
function CameraControls({ radius, resetCount }: { radius: number; resetCount: number }) {
  const camera = useThree((state) => state.camera) as PerspectiveCamera;
  const domElement = useThree((state) => state.gl.domElement);
  const invalidate = useThree((state) => state.invalidate);
  const controlsRef = useRef<OrbitControls | null>(null);
  const resetDone = useRef(-1);

  useFrame(() => controlsRef.current?.update());

  useEffect(() => {
    const controls = new OrbitControls(camera, domElement);
    controls.enableDamping = true;
    controls.enablePan = false;
    controlsRef.current = controls;
    resetDone.current = -1;
    return () => {
      controls.dispose();
      controlsRef.current = null;
    };
  }, [camera, domElement]);

  useEffect(() => {
    const controls = controlsRef.current;
    if (!controls) return;
    const distance = (Math.max(radius, 1) / Math.sin((camera.fov * Math.PI) / 360)) * 1.1;
    const direction = camera.position.clone().sub(controls.target);
    if (resetDone.current !== resetCount || direction.lengthSq() === 0) {
      // On first draw and on Reset: back to the default angle.
      controls.target.set(0, 0, 0);
      direction.copy(defaultViewDirection);
      resetDone.current = resetCount;
    }
    // Otherwise keep the user's angle, and zoom to fit when the piece changes size or explodes.
    camera.position.copy(controls.target).add(direction.normalize().multiplyScalar(distance));
    controls.minDistance = radius * 0.3;
    controls.maxDistance = radius * 10;
    controls.update();
    invalidate();
  }, [camera, domElement, radius, resetCount, invalidate]);

  return null;
}

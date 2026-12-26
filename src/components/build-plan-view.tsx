"use client";

import dynamic from "next/dynamic";
import { useMemo, useState, type PointerEvent, type ReactNode } from "react";
import type { BuildPlan, BuildWarningRule, Design, JointType, TargetDimensions } from "@/engine";
import { shoppingListItemId, type ReferenceImage } from "@/project-store";
import { formatLength, formatLumberLength, formatMessageLengths, type DisplayUnit } from "@/units/format";
import { AppHeader } from "./app-header";
import { useBuildPlanner } from "./build-planner";
import { DesignEditor } from "./design-editor";
import { ProgressBar } from "./progress-bar";
import { ReferenceImageView } from "./reference-image";
import { TargetDimensionsInput } from "./target-dimensions-input";
import { useSettings } from "./settings";
import { UnitToggle, useDisplayUnit } from "./units";

// three.js needs a browser, so the 3D view is left out of the server render.
export const PlanViewer = dynamic(() => import("./plan-viewer").then((m) => m.PlanViewer), {
  ssr: false,
  loading: () => <div className="stage" aria-hidden />,
});

export { useBuildPlanner } from "./build-planner";

/** Build Progress ticks to show on the Cut List and Shopping List, and how to change them. */
export type BuildProgressControls = {
  cutPartIds: readonly string[];
  boughtItemIds: readonly string[];
  onPartCutChange: (partId: string, cut: boolean) => void;
  onItemBoughtChange: (itemId: string, bought: boolean) => void;
};

/** The side of a Project's screen: the Design editor or the Build Plan. */
export type ProjectSide = "edit" | "plan";
type Mode = ProjectSide;

function plural(count: number, word: string, many = `${word}s`) {
  return count === 1 ? word : many;
}

/**
 * A Project's screen: a header with the Edit | Plan switch and the units
 * switch, then either the Build Plan (key numbers, Build Progress, the 3D view
 * and the Cut List / Buy / Tools / Warnings tabs) or the Design editor (the 3D
 * view beside Target Dimensions and the Assembly tree). Every edit rebuilds
 * the plan. With `buildProgress`, Parts and Shopping List items can be ticked
 * off; without it (Sample Projects) there are no tick controls.
 */
export function ProjectWorkspace({
  title,
  editTitle,
  actions,
  intro,
  initialSide,
  referenceImage,
  referenceImageAlt,
  design,
  targetDimensions,
  onTargetDimensionsChange,
  onDesignChange,
  buildProgress,
}: {
  /** The Project name, as shown on the Plan side. */
  title: ReactNode;
  /** The Project name on the Edit side, e.g. an editable field. Defaults to `title`. */
  editTitle?: ReactNode;
  /** Buttons and status shown under the title, e.g. "Saved" and Duplicate. */
  actions?: ReactNode;
  /** Text shown under the title, e.g. the Sample Project note. */
  intro?: ReactNode;
  /** The side to open on. Without it, Plan if the Project has a Build Plan, otherwise Edit. */
  initialSide?: ProjectSide;
  referenceImage: ReferenceImage | null;
  referenceImageAlt: string;
  design: Design;
  targetDimensions: TargetDimensions;
  onTargetDimensionsChange: (targetDimensions: TargetDimensions) => void;
  onDesignChange: (design: Design) => void;
  buildProgress?: BuildProgressControls;
}) {
  const unit = useDisplayUnit();
  const [selectedPartId, setSelectedPartId] = useState<string | null>(null);
  const [hoveredPartId, setHoveredPartId] = useState<string | null>(null);
  const { settings, loaded } = useSettings();
  const { stockCatalog } = settings;
  const planner = useBuildPlanner();
  const result = useMemo(() => planner(design, targetDimensions), [planner, design, targetDimensions]);
  const length = (mm: number) => formatLength(mm, unit);
  const { width, height, depth } = targetDimensions;
  const plan = result.ok && result.plan.parts.length > 0 ? result.plan : null;

  // A Project opens on Plan if it has a Build Plan, otherwise on Edit; decided once the Settings are known.
  const [chosenMode, setChosenMode] = useState<Mode | null>(null);
  if (chosenMode === null && loaded) setChosenMode(initialSide ?? (plan ? "plan" : "edit"));
  // Plan is unavailable while the Design has a Build Error (or is empty).
  const mode: Mode = plan ? (chosenMode ?? initialSide ?? "plan") : "edit";

  const entryOf = (partId: string | null) =>
    partId === null ? undefined : plan?.cutList.find((entry) => entry.partIds.includes(partId));
  const selectedPart = plan?.parts.find((p) => p.id === selectedPartId);
  // Selecting a Part highlights every identical Part: its whole Cut List group.
  const selectedEntry = entryOf(selectedPart?.id ?? null);
  // A hovered ticket only lights up its group while the Plan side, which holds the tickets, is shown.
  const hoveredEntry = mode === "plan" ? entryOf(hoveredPartId) : undefined;
  const switchMode = (next: Mode) => {
    setHoveredPartId(null);
    setChosenMode(next);
  };
  const selectedLabel =
    selectedEntry &&
    `${selectedEntry.quantity > 1 ? `${selectedEntry.name} ×${selectedEntry.quantity}` : selectedPart!.name} · ` +
      `${length(selectedEntry.length)} × ${length(selectedEntry.width)} × ${length(selectedEntry.thickness)}`;

  const warningCount = plan?.warnings.length ?? 0;
  const planUnavailable = !result.ok
    ? "Fix the Build Error first: there is no Build Plan until the Design can be built."
    : "Add an Assembly first: an empty Design has no Build Plan.";

  const viewer = (
    <PlanViewer
      parts={result.ok ? result.plan.parts : []}
      selectedPartIds={(hoveredEntry ?? selectedEntry)?.partIds ?? []}
      cutPartIds={mode === "plan" ? buildProgress?.cutPartIds : undefined}
      onSelectPart={setSelectedPartId}
      label={selectedLabel ?? null}
      emptyMessage={
        result.ok ? "Add an Assembly to see your Design in 3D." : "No 3D view until the Build Error is fixed."
      }
    />
  );

  return (
    <>
      <AppHeader page={mode === "plan" ? "Plan" : "Edit"}>
        <span className="row" style={{ gap: 6 }}>
          <span role="group" aria-label="Edit or Plan" className="seg">
            <button type="button" className="btn" aria-pressed={mode === "edit"} onClick={() => switchMode("edit")}>
              Edit
            </button>
            <button
              type="button"
              className="btn"
              aria-pressed={mode === "plan"}
              aria-disabled={!plan}
              title={plan ? undefined : planUnavailable}
              onClick={() => plan && switchMode("plan")}
            >
              Plan
            </button>
          </span>
          {warningCount > 0 && (
            <span className="badge" title={`${warningCount} Build ${plural(warningCount, "Warning")}`}>
              <span aria-hidden>{warningCount}</span>
              <span className="visually-hidden">
                {warningCount} Build {plural(warningCount, "Warning")}
              </span>
            </span>
          )}
        </span>
        <UnitToggle />
      </AppHeader>

      <div className="page" style={{ gap: 12, paddingTop: 8 }}>
        <div className="project-head__title">
          {mode === "edit" && editTitle ? editTitle : title}
          <p className="size-line">
            <span className="nowrap">{length(width)} W</span> × <span className="nowrap">{length(height)} H</span> ×{" "}
            <span className="nowrap">{length(depth)} D</span>
          </p>
        </div>
        {actions && <div className="row">{actions}</div>}
        {intro}
        {mode === "plan" && plan && <KeyNumbers plan={plan} buildProgress={buildProgress} />}
      </div>

      {mode === "plan" && plan ? (
        <div className="workspace" style={{ marginTop: 14 }}>
          <div className="stage-column">{viewer}</div>
          <PlanPanel
            plan={plan}
            unit={unit}
            buildProgress={buildProgress}
            highlightedPartIds={selectedEntry?.partIds ?? []}
            onHoverPart={setHoveredPartId}
            stockName={(id) => stockCatalog.find((s) => s.id === id)?.name ?? id}
            sheetWidth={(id) => stockCatalog.find((s) => s.id === id)?.width ?? 0}
          />
        </div>
      ) : (
        <div className="workspace workspace--edit" style={{ marginTop: 14 }}>
          <div className="stage-column">
            {!result.ok && (
              <div role="alert" className="error-banner">
                <p>This Design can&apos;t be built as specified, so there is no Build Plan:</p>
                <ul>
                  {result.errors.map((error) => (
                    <li key={error.message}>{formatMessageLengths(error.message, unit)}</li>
                  ))}
                </ul>
              </div>
            )}
            {viewer}
          </div>
          <div className="panel">
            <div className="panel-body">
              <TargetDimensionsInput
                value={targetDimensions}
                onChange={onTargetDimensionsChange}
                invalid={!result.ok && result.errors.some((e) => e.code === "part-exceeds-stock" || e.code === "non-positive-dimension")}
              />
              {referenceImage && (
                <details>
                  <summary className="text-btn">Reference Image</summary>
                  <ReferenceImageView image={referenceImage} alt={referenceImageAlt} />
                </details>
              )}
              <DesignEditor
                design={design}
                stockCatalog={stockCatalog}
                onChange={onDesignChange}
                selectedAssemblyPath={selectedPart?.assemblyPath ?? null}
                errorCodes={result.ok ? [] : result.errors.map((e) => e.code)}
              />
            </div>
          </div>
        </div>
      )}
    </>
  );
}

function sum(values: number[]) {
  return values.reduce((a, b) => a + b, 0);
}

/** The plan's key numbers (Parts cut, sheets, boards, screws, tools to get, Build Warnings) and Build Progress. */
function KeyNumbers({ plan, buildProgress }: { plan: BuildPlan; buildProgress?: BuildProgressControls }) {
  const { stock, hardware } = plan.shoppingList;
  const cut = buildProgress ? plan.parts.filter((p) => buildProgress.cutPartIds.includes(p.id)).length : 0;
  const sheets = sum(stock.filter((s) => s.kind === "sheet").map((s) => s.quantity));
  const boards = sum(stock.filter((s) => s.kind === "lumber").map((s) => s.quantity));
  const screws = sum(hardware.filter((h) => /screw/i.test(h.id)).map((h) => h.quantity));
  const toolsToGet = plan.toolList.filter((t) => !t.owned).length;
  const warnings = plan.warnings.length;
  const tiles: { value: string; label: string; warn?: boolean }[] = [
    buildProgress
      ? { value: `${cut}/${plan.parts.length}`, label: "parts cut" }
      : { value: String(plan.parts.length), label: plural(plan.parts.length, "part") },
    ...(sheets > 0 ? [{ value: String(sheets), label: plural(sheets, "sheet") }] : []),
    ...(boards > 0 ? [{ value: String(boards), label: plural(boards, "board") }] : []),
    ...(screws > 0 ? [{ value: String(screws), label: plural(screws, "screw") }] : []),
    { value: String(toolsToGet), label: plural(toolsToGet, "tool to get", "tools to get") },
    { value: String(warnings), label: plural(warnings, "Build Warning"), warn: warnings > 0 },
  ];
  return (
    <>
      <ul className="tiles" aria-label="Key numbers">
        {tiles.map((tile) => (
          <li key={tile.label} className={`tile${tile.warn ? " tile--warn" : ""}`}>
            <b>{tile.value}</b>
            <span>{tile.label}</span>
          </li>
        ))}
      </ul>
      {buildProgress && <ProgressBar done={cut} total={plan.parts.length} label="Cut" />}
    </>
  );
}

const jointLabels: Record<JointType, string> = { "pocket-hole": "Pocket-hole", "butt-screw": "Butt-screw" };

const warningTitles: Record<BuildWarningRule, string> = {
  "shelf-sag": "Shelf may sag",
  "tip-over": "Tip-over risk",
  "bay-too-small": "Bay too small",
};

type Tab = "cut" | "buy" | "tools" | "warnings";

/** The Plan side's panel: sticky tabs over Cut List tickets, Shopping List tickets, tool chips and Build Warnings. */
function PlanPanel({
  plan,
  unit,
  buildProgress,
  highlightedPartIds,
  onHoverPart,
  stockName,
  sheetWidth,
}: {
  plan: BuildPlan;
  unit: DisplayUnit;
  buildProgress?: BuildProgressControls;
  highlightedPartIds: readonly string[];
  onHoverPart: (partId: string | null) => void;
  stockName: (stockId: string) => string;
  sheetWidth: (stockId: string) => number;
}) {
  const [tab, setTab] = useState<Tab>("cut");
  const { settings, updateSettings } = useSettings();
  const { ownedToolIds } = settings;
  const length = (mm: number) => formatLength(mm, unit);
  const tabs: { id: Tab; label: string }[] = [
    { id: "cut", label: "Cut list" },
    { id: "buy", label: "Buy" },
    { id: "tools", label: "Tools" },
    { id: "warnings", label: `Warnings (${plan.warnings.length})` },
  ];

  const jointsOf = (partId: string) => {
    const types = [...new Set(plan.joints.filter((j) => j.partIds.includes(partId)).map((j) => j.type))];
    return types.length === 0 ? "" : ` · ${types.map((t) => jointLabels[t]).join(", ")}`;
  };

  return (
    <div className="panel">
      <div className="tabs" role="tablist" aria-label="Build Plan">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            id={`tab-${t.id}`}
            className="tab"
            aria-selected={tab === t.id}
            aria-controls={`tabpanel-${t.id}`}
            onClick={() => {
              // The hovered ticket goes away with its tab, so it no longer lights up its group.
              onHoverPart(null);
              setTab(t.id);
            }}
          >
            {t.label}
          </button>
        ))}
      </div>
      <div className="panel-body" role="tabpanel" id={`tabpanel-${tab}`} aria-labelledby={`tab-${tab}`}>
        {tab === "cut" && (
          <>
            <p className="hint">
              {buildProgress
                ? "Tap a ticket when the Part is cut. Tap the 3D view to find a Part's tickets."
                : "Every Part to cut. Make your own copy to tick off Parts as you cut them."}
            </p>
            <ul className="tickets" aria-label="Cut List">
              {plan.cutList.flatMap((entry) =>
                entry.partIds.map((partId, i) => {
                  const part = plan.parts.find((p) => p.id === partId)!;
                  return (
                    <li key={partId}>
                      <Ticket
                        circle={`${i + 1}/${entry.quantity}`}
                        circleLabel={`${i + 1} of ${entry.quantity}`}
                        name={part.name}
                        measure={`${length(part.length)} × ${length(part.width)}`}
                        meta={`${stockName(part.stockId)} · ${length(part.thickness)} thick${jointsOf(partId)}`}
                        highlighted={highlightedPartIds.includes(partId)}
                        ticked={buildProgress?.cutPartIds.includes(partId)}
                        tickedLabel="cut"
                        onToggle={buildProgress && ((ticked) => buildProgress.onPartCutChange(partId, ticked))}
                        onHover={(hovering) => onHoverPart(hovering ? partId : null)}
                      />
                    </li>
                  );
                }),
              )}
            </ul>
          </>
        )}
        {tab === "buy" && (
          <>
            <p className="hint">
              {buildProgress
                ? "Tap a ticket when the item is in the cart."
                : "Everything to buy. Make your own copy to tick off items as you buy them."}
            </p>
            <ul className="tickets" aria-label="Shopping List">
              {plan.shoppingList.stock.map((item) => {
                const id = shoppingListItemId(item);
                const word = item.kind === "sheet" ? "sheet" : "board";
                return (
                  <li key={id}>
                    <Ticket
                      circle={`×${item.quantity}`}
                      circleLabel={`${item.quantity} ${plural(item.quantity, word)}`}
                      name={stockName(item.stockId)}
                      measure={
                        item.kind === "sheet"
                          ? `${length(item.length)} × ${length(sheetWidth(item.stockId))}`
                          : formatLumberLength(item.length, unit)
                      }
                      meta={`${item.quantity} ${plural(item.quantity, word)}`}
                      ticked={buildProgress?.boughtItemIds.includes(id)}
                      tickedLabel="bought"
                      onToggle={buildProgress && ((ticked) => buildProgress.onItemBoughtChange(id, ticked))}
                    />
                  </li>
                );
              })}
              {plan.shoppingList.hardware.map((item) => {
                const id = shoppingListItemId(item);
                return (
                  <li key={id}>
                    <Ticket
                      circle={`×${item.quantity}`}
                      circleLabel={`${item.quantity}`}
                      name={item.name}
                      meta={`Hardware · ${item.quantity}`}
                      ticked={buildProgress?.boughtItemIds.includes(id)}
                      tickedLabel="bought"
                      onToggle={buildProgress && ((ticked) => buildProgress.onItemBoughtChange(id, ticked))}
                    />
                  </li>
                );
              })}
            </ul>
          </>
        )}
        {tab === "tools" && (
          <>
            <p className="hint">Tap the tools you already own. They&apos;re remembered for every Project in Settings.</p>
            <ul className="chips" aria-label="Tool List">
              {plan.toolList.map((tool) => (
                <li key={tool.id}>
                  <button
                    type="button"
                    className="chip"
                    aria-pressed={tool.owned}
                    onClick={() =>
                      updateSettings({
                        ownedToolIds: tool.owned
                          ? ownedToolIds.filter((id) => id !== tool.id)
                          : [...ownedToolIds, tool.id],
                      })
                    }
                  >
                    {tool.owned ? `✓ ${tool.name}` : `Need · ${tool.name}`}
                  </button>
                </li>
              ))}
            </ul>
          </>
        )}
        {tab === "warnings" &&
          (plan.warnings.length === 0 ? (
            <p className="hint">No Build Warnings: nothing in this plan should build badly.</p>
          ) : (
            <ul className="stack" aria-label="Build Warnings">
              {plan.warnings.map((warning) => (
                <li key={warning.message} className="hazard">
                  <div className="hazard__body">
                    <b className="hazard__title">{warningTitles[warning.rule]}</b>
                    <p>{formatMessageLengths(warning.message, unit)}</p>
                  </div>
                </li>
              ))}
            </ul>
          ))}
      </div>
    </div>
  );
}

/**
 * A Part or a Shopping List item: a circle (`1/3` or `×20`), the name, the
 * measurement and a Stock line. With `onToggle` it is a button that ticks it
 * off; ticked, it is dimmed, struck through and its circle shows ✓.
 */
function Ticket({
  circle,
  circleLabel,
  name,
  measure,
  meta,
  highlighted = false,
  ticked = false,
  tickedLabel,
  onToggle,
  onHover,
}: {
  circle: string;
  circleLabel: string;
  name: string;
  measure?: string;
  meta: string;
  highlighted?: boolean;
  ticked?: boolean;
  tickedLabel: string;
  onToggle?: (ticked: boolean) => void;
  onHover?: (hovering: boolean) => void;
}) {
  const className = `ticket${ticked ? " ticket--done" : ""}${highlighted ? " ticket--on" : ""}`;
  const content = (
    <>
      <span className="ticket__circle">
        {ticked ? <span aria-hidden>✓</span> : <span aria-hidden>{circle}</span>}
        <span className="visually-hidden">{ticked ? `${tickedLabel}, ` : ""}{circleLabel}</span>
      </span>
      <span className="ticket__name">{name}</span>
      {measure && <span className="ticket__measure">{measure}</span>}
      <span className="ticket__meta">{meta}</span>
    </>
  );
  // Laptop hover highlights the ticket's group in 3D; touch never hovers.
  const hover = onHover && {
    onPointerEnter: (e: PointerEvent) => e.pointerType === "mouse" && onHover(true),
    onPointerLeave: (e: PointerEvent) => e.pointerType === "mouse" && onHover(false),
  };
  if (!onToggle) {
    return (
      <div className={className} {...hover}>
        {content}
      </div>
    );
  }
  return (
    <button type="button" className={className} aria-pressed={ticked} onClick={() => onToggle(!ticked)} {...hover}>
      {content}
    </button>
  );
}

"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import {
  buildProgressForPlan,
  copySampleProject,
  duplicateProject,
  getBrowserProjectStore,
  getSampleProject,
  hasTicks,
  setPartCut,
  setShoppingListItemBought,
  type BuildProgress,
  type Project,
} from "@/project-store";
import { AppHeader } from "./app-header";
import { ProjectWorkspace, useBuildPlanner, type ProjectSide } from "./build-plan-view";
import { useSettings } from "./settings";

/** How long after the last edit a Project is autosaved. */
const autosaveDelayMs = 400;

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

/** The URL of a Project, opening on `side` when given (otherwise on Plan if it has a Build Plan). */
function projectUrl(id: string, side?: ProjectSide) {
  return side ? `/p/${id}?side=${side}` : `/p/${id}`;
}

/**
 * A Project: a read-only Sample Project, or one of the user's Projects,
 * autosaved as it's edited. `side` picks the side it opens on, e.g. Edit for a
 * copy made by an edit, so the user stays in the editor.
 */
export function ProjectScreen({ id, side }: { id: string; side?: ProjectSide }) {
  const sample = getSampleProject(id);
  return sample ? <SampleProjectScreen sample={sample} /> : <SavedProjectScreen key={id} id={id} side={side} />;
}

/** A Sample Project is read-only: any edit first makes the user's own copy, then applies the edit to it. */
function SampleProjectScreen({ sample }: { sample: Project }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const copying = useRef(false);

  const editCopy = async (changes: Partial<Project> = {}, side?: ProjectSide) => {
    if (copying.current) return;
    copying.current = true;
    try {
      const copy = { ...copySampleProject(sample), ...changes };
      await getBrowserProjectStore().save(copy);
      router.push(projectUrl(copy.id, side));
    } catch (e) {
      copying.current = false;
      setError(`Couldn't make your copy: ${errorMessage(e)}`);
    }
  };

  return (
    <ProjectWorkspace
      title={<h1>{sample.name}</h1>}
      actions={
        <button type="button" className="btn btn--hot" onClick={() => void editCopy()}>
          Make my own copy
        </button>
      }
      intro={
        <>
          <p className="hint">Sample Project. It&apos;s read-only: editing it makes your own copy in Your Projects.</p>
          {sample.note && <p className="hint">{sample.note}</p>}
          {error && (
            <p role="alert" className="alert">
              {error}
            </p>
          )}
        </>
      }
      referenceImage={sample.referenceImage}
      referenceImageAlt={`Reference Image for the ${sample.name} Sample Project`}
      design={sample.design}
        targetDimensions={sample.targetDimensions}
        onTargetDimensionsChange={(targetDimensions) => void editCopy({ targetDimensions }, "edit")}
      onDesignChange={(design) => void editCopy({ design }, "edit")}
    />
  );
}

type LoadState = { status: "loading" } | { status: "missing" } | { status: "error"; message: string } | { status: "ready"; project: Project };

function SavedProjectScreen({ id, side }: { id: string; side?: ProjectSide }) {
  const [state, setState] = useState<LoadState>({ status: "loading" });

  useEffect(() => {
    let cancelled = false;
    getBrowserProjectStore()
      .get(id)
      .then(
        (project) => !cancelled && setState(project ? { status: "ready", project } : { status: "missing" }),
        (e) => !cancelled && setState({ status: "error", message: errorMessage(e) }),
      );
    return () => {
      cancelled = true;
    };
  }, [id]);

  switch (state.status) {
    case "loading":
      return <ProjectMessage>Loading…</ProjectMessage>;
    case "missing":
      return (
        <ProjectMessage>
          There&apos;s no Project here. It may have been deleted. <Link href="/">Back to your Projects</Link>
        </ProjectMessage>
      );
    case "error":
      return (
        <ProjectMessage alert>
          Couldn&apos;t open this Project: {state.message} <Link href="/">Back to your Projects</Link>
        </ProjectMessage>
      );
    case "ready":
      return <ProjectEditor initialProject={state.project} side={side} />;
  }
}

/** The header and one line of text, while a Project loads or when it can't be opened. */
export function ProjectMessage({ children, alert = false }: { children: ReactNode; alert?: boolean }) {
  return (
    <>
      <AppHeader />
      <div className="page">
        <p role={alert ? "alert" : undefined} className={alert ? "alert" : "dim"}>
          {children}
        </p>
      </div>
    </>
  );
}

type SaveStatus = "saved" | "saving" | "error";

/**
 * Keeps the edited Project and saves it to the Project Store shortly after
 * each edit, and straight away when the page is hidden or left.
 */
function useAutosavedProject(initialProject: Project) {
  const [project, setProject] = useState(initialProject);
  const [saveStatus, setSaveStatus] = useState<SaveStatus>("saved");
  const [saveError, setSaveError] = useState<string | null>(null);
  const pending = useRef<Project | null>(null);
  const latest = useRef(initialProject);

  const flush = useCallback(() => {
    const toSave = pending.current;
    if (!toSave) return;
    pending.current = null;
    getBrowserProjectStore()
      .save(toSave)
      .then(
        () => {
          if (!pending.current) setSaveStatus("saved");
        },
        (e) => {
          setSaveStatus("error");
          setSaveError(errorMessage(e));
        },
      );
  }, []);

  const update = useCallback((changes: Partial<Project>) => {
    const next = { ...latest.current, ...changes, updatedAt: new Date().toISOString() };
    latest.current = next;
    pending.current = next;
    setProject(next);
    setSaveStatus("saving");
    setSaveError(null);
  }, []);

  useEffect(() => {
    if (!pending.current) return;
    const timer = setTimeout(flush, autosaveDelayMs);
    return () => clearTimeout(timer);
  }, [project, flush]);

  useEffect(() => {
    const onHidden = () => {
      if (document.visibilityState === "hidden") flush();
    };
    window.addEventListener("pagehide", flush);
    document.addEventListener("visibilitychange", onHidden);
    return () => {
      window.removeEventListener("pagehide", flush);
      document.removeEventListener("visibilitychange", onHidden);
      flush();
    };
  }, [flush]);

  return { project, update, saveStatus, saveError };
}

/** An edit to the Design or Target Dimensions. */
type PlanEdit = Pick<Partial<Project>, "design" | "targetDimensions">;

function plural(count: number, word: string) {
  return `${count} ${word}${count === 1 ? "" : "s"}`;
}

/** The ticks in some Build Progress, e.g. "3 cut ticks and 1 bought tick". */
function describeTicks(progress: BuildProgress): string {
  return [
    progress.cutPartIds.length > 0 && plural(progress.cutPartIds.length, "cut tick"),
    progress.boughtItemIds.length > 0 && plural(progress.boughtItemIds.length, "bought tick"),
  ]
    .filter(Boolean)
    .join(" and ");
}

function ProjectEditor({ initialProject, side }: { initialProject: Project; side?: ProjectSide }) {
  const router = useRouter();
  const { project, update, saveStatus, saveError } = useAutosavedProject(initialProject);
  const [error, setError] = useState<string | null>(null);
  const { loaded: settingsLoaded } = useSettings();
  const planner = useBuildPlanner();
  const result = useMemo(
    () => planner(project.design, project.targetDimensions),
    [planner, project.design, project.targetDimensions],
  );
  const plan = result.ok ? result.plan : null;
  // The ticks as they apply to the current Build Plan: none once it has changed, e.g. after a Stock Catalog edit.
  const progress = useMemo(() => buildProgressForPlan(project.buildProgress, plan), [project.buildProgress, plan]);
  // An edit that would clear the ticks, waiting for the user to confirm it.
  const [pendingEdit, setPendingEdit] = useState<{ edit: PlanEdit; progress: BuildProgress } | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);

  // Stored ticks for a Build Plan that has since changed (through Settings) are cleared, once the Settings are known.
  // They can't be kept, but the user is told, so a Settings change never loses their progress silently.
  const staleTicks = settingsLoaded && hasTicks(project.buildProgress) && progress !== project.buildProgress;
  const [clearedBySettings, setClearedBySettings] = useState<string | null>(null);
  const staleTicksText = staleTicks ? describeTicks(project.buildProgress) : null;
  if (staleTicksText && clearedBySettings !== staleTicksText) setClearedBySettings(staleTicksText);
  useEffect(() => {
    if (staleTicks) update({ buildProgress: progress });
  }, [staleTicks, progress, update]);

  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    if (pendingEdit && !element.open) element.showModal();
    if (!pendingEdit && element.open) element.close();
  }, [pendingEdit]);

  /** The edited Project, with its Build Progress cleared if the edit changes the Build Plan. */
  const applyTo = (base: Project, edit: PlanEdit): Partial<Project> => {
    const next = planner(edit.design ?? base.design, edit.targetDimensions ?? base.targetDimensions);
    return { ...edit, buildProgress: buildProgressForPlan(progress, next.ok ? next.plan : null) };
  };

  const edit = (changes: PlanEdit) => {
    if (!settingsLoaded) {
      // Until the Settings are known the Build Plan can't be compared, so an edit to a Project with ticks asks first.
      if (hasTicks(project.buildProgress)) setPendingEdit({ edit: changes, progress: project.buildProgress });
      else update(changes);
      return;
    }
    const edited = applyTo(project, changes);
    // Every edit that would clear ticks asks first, so ticks made after a "Continue" are never lost silently.
    if (hasTicks(progress) && !hasTicks(edited.buildProgress!)) {
      setPendingEdit({ edit: changes, progress });
      return;
    }
    update(edited);
  };

  const continueEdit = () => {
    if (!pendingEdit) return;
    update(applyTo(project, pendingEdit.edit));
    setPendingEdit(null);
  };

  const saveCopy = async (copy: Project, failure: string, side?: ProjectSide) => {
    try {
      await getBrowserProjectStore().save(copy);
      router.push(projectUrl(copy.id, side));
    } catch (e) {
      setError(`${failure}: ${errorMessage(e)}`);
    }
  };

  const duplicate = () => void saveCopy(duplicateProject(project), "Couldn't duplicate this Project");

  /** Applies the pending edit to a copy of this Project, leaving this one and its ticks as they are. */
  const duplicateFirst = () => {
    if (!pendingEdit) return;
    const copy = duplicateProject(project);
    setPendingEdit(null);
    void saveCopy({ ...copy, ...applyTo(copy, pendingEdit.edit) }, "Couldn't duplicate this Project", "edit");
  };

  const ticksToClear = pendingEdit ? describeTicks(pendingEdit.progress) : "";

  return (
    <>
      <dialog ref={dialog} className="dialog" aria-labelledby="clear-build-progress" onCancel={() => setPendingEdit(null)}>
        <p id="clear-build-progress">This changes your plan and clears {ticksToClear}.</p>
        <div className="row">
          <button type="button" className="btn" onClick={duplicateFirst}>
            Duplicate first
          </button>
          <button type="button" className="btn" onClick={continueEdit}>
            Continue
          </button>
        </div>
      </dialog>
      <ProjectWorkspace
        title={<h1>{project.name || "Untitled"}</h1>}
        editTitle={
          <input
            className="title-input"
            aria-label="Project name"
            value={project.name}
            placeholder="Untitled"
            onChange={(e) => update({ name: e.target.value })}
          />
        }
        actions={
          <>
            <span aria-live="polite" className={saveStatus === "error" ? "alert" : "hint"}>
              {saveStatus === "saved" ? "Saved" : saveStatus === "saving" ? "Saving…" : `Not saved: ${saveError}`}
            </span>
            <button type="button" className="text-btn" onClick={duplicate}>
              Duplicate
            </button>
          </>
        }
        intro={
          <>
            {error && (
              <p role="alert" className="alert">
                {error}
              </p>
            )}
            {clearedBySettings && (
              <div role="status" className="card card--solid row" style={{ justifyContent: "space-between" }}>
                <span>
                  Your Settings (Stock Catalog or Kerf) changed this Project&apos;s plan since you last opened it, so its{" "}
                  {clearedBySettings} were cleared.
                </span>
                <button type="button" className="text-btn" onClick={() => setClearedBySettings(null)}>
                  OK
                </button>
              </div>
            )}
          </>
        }
        initialSide={side}
        referenceImage={project.referenceImage}
        referenceImageAlt={`Reference Image for ${project.name || "this Project"}`}
        design={project.design}
        targetDimensions={project.targetDimensions}
        onTargetDimensionsChange={(targetDimensions) => edit({ targetDimensions })}
        onDesignChange={(design) => edit({ design })}
        buildProgress={
          plan && settingsLoaded
            ? {
                cutPartIds: progress.cutPartIds,
                boughtItemIds: progress.boughtItemIds,
                onPartCutChange: (partId, cut) => update({ buildProgress: setPartCut(progress, plan, partId, cut) }),
                onItemBoughtChange: (itemId, bought) =>
                  update({ buildProgress: setShoppingListItemBought(progress, plan, itemId, bought) }),
              }
            : undefined
        }
      />
    </>
  );
}

"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { TargetDimensions } from "@/engine";
import {
  buildProgressSummary,
  createProject,
  duplicateProject,
  getBrowserProjectStore,
  sampleProjects,
  type Project,
} from "@/project-store";
import { formatLength } from "@/units/format";
import { useBuildPlanner } from "./build-planner";
import { Menu } from "./menu";
import { PlanDrawing } from "./plan-drawing";
import { ProgressBar } from "./progress-bar";
import { ReferenceImageThumbnail } from "./reference-image";
import { useDisplayUnit } from "./units";

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

function Size({ value }: { value: TargetDimensions }) {
  const unit = useDisplayUnit();
  const length = (mm: number) => formatLength(mm, unit);
  return (
    <>
      <span className="nowrap">{length(value.width)} W</span> × <span className="nowrap">{length(value.height)} H</span> ×{" "}
      <span className="nowrap">{length(value.depth)} D</span>
    </>
  );
}

/** A file name for an exported Project, e.g. `living-room-bookcase.builder-bro.json`. */
function exportFileName(name: string): string {
  const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  return `${slug || "project"}.builder-bro.json`;
}

function download(fileName: string, contents: string) {
  const url = URL.createObjectURL(new Blob([contents], { type: "application/json" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  link.click();
  URL.revokeObjectURL(url);
}

/** Where a Project started from scratch begins; the user changes it in the editor. */
const emptyProjectTargetDimensions: TargetDimensions = { width: 900, height: 900, depth: 300 };

function loadProjects(onLoad: (projects: Project[]) => void, onError: (message: string) => void) {
  return getBrowserProjectStore()
    .list()
    .then(onLoad, (e) => onError(`Couldn't load your Projects: ${errorMessage(e)}`));
}

/**
 * What an import file would replace: a saved Project, an unreadable saved record
 * with the same id (which `list` hides, so it must not be overwritten silently),
 * or nothing. The import itself reports a bad file.
 */
async function existingProjectFor(json: string): Promise<Project | "unreadable" | undefined> {
  let id: unknown;
  try {
    id = (JSON.parse(json) as { id?: unknown } | null)?.id;
  } catch {
    return undefined;
  }
  if (typeof id !== "string") return undefined;
  return getBrowserProjectStore()
    .get(id)
    .catch((): "unreadable" => "unreadable");
}

function replaceMessage(existing: Project | "unreadable"): string {
  return existing === "unreadable"
    ? "You already have a saved Project with this id that this version of the app can't open. Replace it with the imported one?"
    : `Replace your Project "${existing.name}" with the imported one?`;
}

/** Your Projects (open, rename, duplicate, export, delete, import) and the Sample Projects. */
export function ProjectList() {
  const router = useRouter();
  const [projects, setProjects] = useState<Project[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const importInput = useRef<HTMLInputElement>(null);

  const refresh = useCallback(() => loadProjects(setProjects, setError), []);

  useEffect(() => {
    void loadProjects(setProjects, setError);
  }, []);

  /** Runs a store action, then reloads the list; shows the action's error, if any. */
  const act = async (action: () => Promise<unknown>) => {
    setError(null);
    try {
      await action();
    } catch (e) {
      setError(errorMessage(e));
    }
    await refresh();
  };

  const store = () => getBrowserProjectStore();

  const rename = (project: Project, name: string) =>
    act(() => store().save({ ...project, name, updatedAt: new Date().toISOString() }));

  const duplicate = (project: Project) => act(() => store().save(duplicateProject(project)));

  const exportProject = (project: Project) =>
    act(async () => download(exportFileName(project.name), await store().export(project.id)));

  const remove = (project: Project) => {
    if (!window.confirm(`Delete "${project.name || "Untitled"}"? This can't be undone.`)) return;
    void act(() => store().delete(project.id));
  };

  const importFile = async (file: File) => {
    const json = await file.text();
    await act(async () => {
      const existing = await existingProjectFor(json);
      if (existing && !window.confirm(replaceMessage(existing))) return;
      await store().import(json);
    });
  };

  /** Starts a Project with no Reference Image and an empty Design, and opens it in the editor. */
  const startFromScratch = async () => {
    setError(null);
    try {
      const project = createProject("", emptyProjectTargetDimensions);
      await store().save(project);
      router.push(`/p/${project.id}`);
    } catch (e) {
      setError(`Couldn't start a new Project: ${errorMessage(e)}`);
    }
  };

  const firstVisit = projects !== null && projects.length === 0;

  const importButton = (
    <button type="button" className="text-btn" onClick={() => importInput.current?.click()}>
      Import ↥
    </button>
  );

  const samples = (
    <section className="stack" aria-labelledby="samples-heading">
      <div className="section-heading">
        <h2 id="samples-heading">Sample Projects</h2>
      </div>
      {firstVisit && <p>See a plan in 10 seconds.</p>}
      <ul className="card-grid">
        {sampleProjects.map((sample) => (
          <li key={sample.id}>
            <SampleCard sample={sample} />
          </li>
        ))}
      </ul>
    </section>
  );

  return (
    <div className="page">
      {error && (
        <p role="alert" className="alert">
          {error}
        </p>
      )}
      <div className="row">
        <Menu
          label="+ New Project ▾"
          buttonClassName="btn btn--hot"
          items={[
            { label: "From a photo", onSelect: () => router.push("/new") },
            { label: "From scratch", onSelect: () => void startFromScratch() },
          ]}
        />
        {firstVisit && importButton}
      </div>
      {firstVisit && samples}
      <section className="stack" aria-labelledby={firstVisit ? undefined : "your-projects-heading"}>
        {!firstVisit && (
          <div className="section-heading">
            <h2 id="your-projects-heading">Your Projects</h2>
            {importButton}
          </div>
        )}
        <input
          ref={importInput}
          type="file"
          accept=".json,application/json"
          hidden
          onChange={(event) => {
            const file = event.target.files?.[0];
            event.target.value = "";
            if (file) void importFile(file);
          }}
        />
        {projects === null ? (
          <p className="dim">Loading…</p>
        ) : (
          projects.length > 0 && (
            <ul className="card-grid">
              {projects.map((project) => (
                <ProjectCard
                  key={project.id}
                  project={project}
                  onRename={(name) => void rename(project, name)}
                  onDuplicate={() => void duplicate(project)}
                  onExport={() => void exportProject(project)}
                  onDelete={() => remove(project)}
                />
              ))}
            </ul>
          )
        )}
      </section>
      {!firstVisit && samples}
    </div>
  );
}

/** A Project's picture for its card: a line drawing of its Build Plan, else its Reference Image, else an empty box. */
function CardPicture({ project }: { project: Project }) {
  const planner = useBuildPlanner();
  const result = useMemo(() => planner(project.design, project.targetDimensions), [planner, project]);
  if (result.ok && result.plan.parts.length > 0) {
    return <PlanDrawing parts={result.plan.parts} className="project-card__drawing" />;
  }
  if (project.referenceImage) {
    return (
      <span className="project-card__drawing">
        <ReferenceImageThumbnail image={project.referenceImage} />
      </span>
    );
  }
  return <span className="project-card__drawing card" aria-hidden />;
}

/** "Cut N of M" and a bar, for a Project with a Build Plan. */
function CardProgress({ project }: { project: Project }) {
  const planner = useBuildPlanner();
  const result = useMemo(() => planner(project.design, project.targetDimensions), [planner, project]);
  if (!result.ok || result.plan.parts.length === 0) return null;
  const { cut, parts } = buildProgressSummary(project.buildProgress, result.plan);
  return <ProgressBar done={cut} total={parts} label="Cut" />;
}

function SampleCard({ sample }: { sample: Project }) {
  return (
    <Link href={`/p/${sample.id}`} className="card project-card" style={{ textDecoration: "none", gridTemplateColumns: "72px minmax(0, 1fr)" }}>
      {sample.referenceImage ? (
        <span className="project-card__drawing">
          <ReferenceImageThumbnail image={sample.referenceImage} />
        </span>
      ) : (
        <CardPicture project={sample} />
      )}
      <span className="stack" style={{ gap: 2 }}>
        <span className="project-card__name">{sample.name}</span>
        <span className="size-line">
          <Size value={sample.targetDimensions} />
        </span>
      </span>
    </Link>
  );
}

function ProjectCard({
  project,
  onRename,
  onDuplicate,
  onExport,
  onDelete,
}: {
  project: Project;
  onRename: (name: string) => void;
  onDuplicate: () => void;
  onExport: () => void;
  onDelete: () => void;
}) {
  const [draftName, setDraftName] = useState<string | null>(null);
  const name = project.name || "Untitled";

  return (
    <li className="card project-card">
      <Link href={`/p/${project.id}`} tabIndex={-1} aria-hidden>
        <CardPicture project={project} />
      </Link>
      <div className="stack" style={{ gap: 4 }}>
        {draftName === null ? (
          <Link href={`/p/${project.id}`} className="project-card__name">
            {name}
          </Link>
        ) : (
          <form
            className="stack"
            style={{ gap: 6 }}
            onSubmit={(event) => {
              event.preventDefault();
              onRename(draftName.trim());
              setDraftName(null);
            }}
          >
            <input
              className="input"
              aria-label="Project name"
              value={draftName}
              onChange={(e) => setDraftName(e.target.value)}
              autoFocus
            />
            <span className="row">
              <button type="submit" className="btn">
                Save
              </button>
              <button type="button" className="text-btn" onClick={() => setDraftName(null)}>
                Cancel
              </button>
            </span>
          </form>
        )}
        <span className="size-line">
          <Size value={project.targetDimensions} />
        </span>
        <CardProgress project={project} />
      </div>
      <Menu
        label="⋯"
        buttonLabel={`Actions for ${name}`}
        buttonClassName="btn btn--icon"
        align="end"
        items={[
          { label: "Rename", onSelect: () => setDraftName(project.name) },
          { label: "Duplicate", onSelect: onDuplicate },
          { label: "Export", onSelect: onExport },
          { label: "Delete", onSelect: onDelete },
        ]}
      />
    </li>
  );
}

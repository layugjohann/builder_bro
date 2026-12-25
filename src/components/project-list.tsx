"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import type { TargetDimensions } from "@/engine";
import { createProject, duplicateProject, getBrowserProjectStore, sampleProjects, type Project } from "@/project-store";
import { formatLength } from "@/units/format";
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
      {length(value.width)} W × {length(value.height)} H × {length(value.depth)} D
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

  const samples = (
    <section>
      <h2>Sample Projects</h2>
      {firstVisit && <p>See a plan in 10 seconds.</p>}
      <ul>
        {sampleProjects.map((sample) => (
          <li key={sample.id}>
            <Link href={`/p/${sample.id}`}>
              <ReferenceImageThumbnail image={sample.referenceImage} />
              {sample.name}
            </Link> · <Size value={sample.targetDimensions} />
          </li>
        ))}
      </ul>
    </section>
  );

  return (
    <>
      {error && <p role="alert">{error}</p>}
      <p>
        <Link href="/new">+ New Project from a photo</Link> <span>Upload a photo of furniture you like.</span>
      </p>
      <button type="button" onClick={() => void startFromScratch()}>
        + New Project from scratch
      </button>{" "}
      <span>Start from an empty Design and build it in the editor.</span>
      {firstVisit && samples}
      <section>
        {!firstVisit && <h2>Your Projects</h2>}
        <button type="button" onClick={() => importInput.current?.click()}>
          Import
        </button>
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
          <p>Loading…</p>
        ) : (
          <ul>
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
        )}
      </section>
      {!firstVisit && samples}
    </>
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

  return (
    <li>
      {draftName === null ? (
        <Link href={`/p/${project.id}`}>{project.name || "Untitled"}</Link>
      ) : (
        <form
          style={{ display: "inline" }}
          onSubmit={(event) => {
            event.preventDefault();
            onRename(draftName.trim());
            setDraftName(null);
          }}
        >
          <input aria-label="Project name" value={draftName} onChange={(e) => setDraftName(e.target.value)} autoFocus />
          <button type="submit">Save</button>
          <button type="button" onClick={() => setDraftName(null)}>
            Cancel
          </button>
        </form>
      )}{" "}
      · <Size value={project.targetDimensions} />{" "}
      {draftName === null && (
        <button type="button" onClick={() => setDraftName(project.name)}>
          Rename
        </button>
      )}
      <button type="button" onClick={onDuplicate}>
        Duplicate
      </button>
      <button type="button" onClick={onExport}>
        Export
      </button>
      <button type="button" onClick={onDelete}>
        Delete
      </button>
    </li>
  );
}

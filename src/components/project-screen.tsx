"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  copySampleProject,
  duplicateProject,
  getBrowserProjectStore,
  getSampleProject,
  type Project,
} from "@/project-store";
import { BuildPlanView } from "./build-plan-view";
import { ReferenceImageView } from "./reference-image";

/** How long after the last edit a Project is autosaved. */
const autosaveDelayMs = 400;

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

/** A Project: a read-only Sample Project, or one of the user's Projects, autosaved as it's edited. */
export function ProjectScreen({ id }: { id: string }) {
  const sample = getSampleProject(id);
  return sample ? <SampleProjectScreen sample={sample} /> : <SavedProjectScreen key={id} id={id} />;
}

/** A Sample Project is read-only: any edit first makes the user's own copy, then applies the edit to it. */
function SampleProjectScreen({ sample }: { sample: Project }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const copying = useRef(false);

  const editCopy = async (changes: Partial<Project> = {}) => {
    if (copying.current) return;
    copying.current = true;
    try {
      const copy = { ...copySampleProject(sample), ...changes };
      await getBrowserProjectStore().save(copy);
      router.push(`/p/${copy.id}`);
    } catch (e) {
      copying.current = false;
      setError(`Couldn't make your copy: ${errorMessage(e)}`);
    }
  };

  return (
    <>
      <h1>{sample.name}</h1>
      <p>Sample Project. It&apos;s read-only: editing it makes your own copy in Your Projects.</p>
      {sample.note && <p>{sample.note}</p>}
      {sample.referenceImage && (
        <ReferenceImageView image={sample.referenceImage} alt={`Reference Image for the ${sample.name} Sample Project`} />
      )}
      <button type="button" onClick={() => void editCopy()}>
        Make my own copy
      </button>
      {error && <p role="alert">{error}</p>}
      <BuildPlanView
        design={sample.design}
        targetDimensions={sample.targetDimensions}
        onTargetDimensionsChange={(targetDimensions) => void editCopy({ targetDimensions })}
        onDesignChange={(design) => void editCopy({ design })}
      />
    </>
  );
}

type LoadState = { status: "loading" } | { status: "missing" } | { status: "error"; message: string } | { status: "ready"; project: Project };

function SavedProjectScreen({ id }: { id: string }) {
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
      return <p>Loading…</p>;
    case "missing":
      return (
        <p>
          There&apos;s no Project here. It may have been deleted. <Link href="/">Back to your Projects</Link>
        </p>
      );
    case "error":
      return (
        <p role="alert">
          Couldn&apos;t open this Project: {state.message} <Link href="/">Back to your Projects</Link>
        </p>
      );
    case "ready":
      return <ProjectEditor initialProject={state.project} />;
  }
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

  const update = (changes: Partial<Project>) => {
    const next = { ...project, ...changes, updatedAt: new Date().toISOString() };
    pending.current = next;
    setProject(next);
    setSaveStatus("saving");
    setSaveError(null);
  };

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

function ProjectEditor({ initialProject }: { initialProject: Project }) {
  const router = useRouter();
  const { project, update, saveStatus, saveError } = useAutosavedProject(initialProject);
  const [error, setError] = useState<string | null>(null);

  const duplicate = async () => {
    try {
      const copy = duplicateProject(project);
      await getBrowserProjectStore().save(copy);
      router.push(`/p/${copy.id}`);
    } catch (e) {
      setError(`Couldn't duplicate this Project: ${errorMessage(e)}`);
    }
  };

  return (
    <>
      <label>
        Project name{" "}
        <input value={project.name} placeholder="Untitled" onChange={(e) => update({ name: e.target.value })} />
      </label>{" "}
      <span aria-live="polite">
        {saveStatus === "saved" ? "Saved" : saveStatus === "saving" ? "Saving…" : `Not saved: ${saveError}`}
      </span>{" "}
      <button type="button" onClick={() => void duplicate()}>
        Duplicate
      </button>
      {error && <p role="alert">{error}</p>}
      {project.referenceImage && (
        <ReferenceImageView image={project.referenceImage} alt={`Reference Image for ${project.name || "this Project"}`} />
      )}
      <BuildPlanView
        design={project.design}
        targetDimensions={project.targetDimensions}
        onTargetDimensionsChange={(targetDimensions) => update({ targetDimensions })}
        onDesignChange={(design) => update({ design })}
      />
    </>
  );
}

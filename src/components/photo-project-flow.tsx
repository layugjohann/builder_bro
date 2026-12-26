"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, type ChangeEvent } from "react";
import type { Design, TargetDimensions } from "@/engine";
import {
  AiProxyError,
  couldNotInterpretReason,
  createInterpreter,
  createProxyProvider,
  hasAiAccess,
  shrinkImage,
  type ShrunkImage,
} from "@/interpreter";
import { createProject, getBrowserProjectStore, type Project } from "@/project-store";
import { PlanViewer } from "./build-plan-view";
import { useBuildPlanner } from "./build-planner";
import { ReferenceImageView } from "./reference-image";
import { useSettings } from "./settings";
import { TargetDimensionsInput } from "./target-dimensions-input";

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

const defaultTargetDimensions: TargetDimensions = { width: 900, height: 1800, depth: 300 };

/** Shown in turn while the Interpreter runs, so a 10–30 s wait doesn't look stuck. */
const readingMessages = [
  "Sending your photo…",
  "Finding panels…",
  "Counting shelves…",
  "Checking for doors and drawers…",
  "Working out the structure…",
  "Almost there…",
];
const readingMessageMs = 3000;

const steps = ["Photo", "Size", "Reading", "Result"] as const;

type Step =
  | { name: "photo" }
  | { name: "size" }
  | { name: "reading" }
  | { name: "no-access"; message: string }
  | { name: "failed"; message: string }
  | { name: "flags"; project: Project; ignoredFeatures: string[] }
  | { name: "unsupported"; reason: string };

function stepNumber(step: Step): number {
  if (step.name === "photo") return 0;
  if (step.name === "size") return 1;
  if (step.name === "reading" || step.name === "no-access") return 2;
  return 3;
}

/** A plain-language note for a feature the Interpreter had to leave out. */
function ignoredFeatureNote(feature: string): string {
  if (feature === "doors") return "Doors aren't supported yet, so we planned the open carcass behind them.";
  if (feature === "drawers") return "Drawers aren't supported yet, so we planned the open carcass behind them.";
  return `This isn't supported yet, so it was left out: ${feature}.`;
}

function unsupportedExplanation(reason: string): string {
  return reason === couldNotInterpretReason
    ? "The AI couldn't interpret this photo as Rectilinear Furniture."
    : reason;
}

/**
 * New Project from a photo: pick or take a photo (shrunk on this device),
 * enter Target Dimensions, let the Interpreter read it, then open the Design
 * in the editor. Unsupported photos can start from an empty Design instead.
 */
export function PhotoProjectFlow() {
  const router = useRouter();
  const { settings, loaded } = useSettings();
  const [step, setStep] = useState<Step>({ name: "photo" });
  const [photo, setPhoto] = useState<ShrunkImage | null>(null);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [targetDimensions, setTargetDimensions] = useState(defaultTargetDimensions);
  const cameraInput = useRef<HTMLInputElement>(null);
  const libraryInput = useRef<HTMLInputElement>(null);
  const run = useRef(0);

  const access = { visitorApiKey: settings.visitorApiKey, ownerPasscode: settings.ownerPasscode };

  const choosePhoto = async (file: File) => {
    setPhotoError(null);
    try {
      setPhoto(await shrinkImage(file));
      setStep({ name: "size" });
    } catch (e) {
      setPhotoError(`Couldn't open this photo: ${errorMessage(e)}`);
    }
  };

  const onPhotoInput = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (file) void choosePhoto(file);
  };

  /** Saves a new Project with the photo and Target Dimensions, and returns it. */
  const saveProject = async (design?: Design) => {
    const project: Project = {
      ...createProject(name.trim(), targetDimensions, design),
      referenceImage: photo ? { src: photo.dataUrl } : null,
    };
    await getBrowserProjectStore().save(project);
    return project;
  };

  const openProject = (project: Project) => router.push(`/p/${project.id}`);

  const startEmpty = async () => {
    try {
      openProject(await saveProject());
    } catch (e) {
      setStep({ name: "failed", message: `Couldn't start a new Project: ${errorMessage(e)}` });
    }
  };

  const read = async () => {
    if (!photo) return;
    if (!hasAiAccess(access)) {
      setStep({ name: "no-access", message: "Add a Gemini key in Settings to read photos." });
      return;
    }
    const thisRun = ++run.current;
    setStep({ name: "reading" });
    try {
      const interpreter = createInterpreter({
        provider: createProxyProvider(access),
        stockCatalog: settings.stockCatalog,
      });
      const result = await interpreter.interpret(photo.image, targetDimensions);
      if (thisRun !== run.current) return;
      if (result.kind === "unsupported") {
        setStep({ name: "unsupported", reason: result.reason });
        return;
      }
      const project = await saveProject(result.design);
      if (result.ignoredFeatures.length === 0) openProject(project);
      else setStep({ name: "flags", project, ignoredFeatures: result.ignoredFeatures });
    } catch (e) {
      if (thisRun !== run.current) return;
      if (e instanceof AiProxyError && (e.code === "no-ai-access" || e.code === "wrong-passcode")) {
        setStep({ name: "no-access", message: e.message });
      } else {
        setStep({ name: "failed", message: `Couldn't read your photo: ${errorMessage(e)}` });
      }
    }
  };

  const current = stepNumber(step);

  return (
    <div className="page page--narrow">
      <h1>New Project</h1>
      <ol aria-label="Steps" className="steps">
        {steps.map((label, i) => (
          <li key={label} aria-current={i === current ? "step" : undefined}>
            {i + 1} {label}
          </li>
        ))}
      </ol>

      {step.name === "photo" && (
        <section aria-label="Photo" className="stack">
          <p>Upload a Reference Image: a photo of furniture you&apos;d like to build something like.</p>
          <div className="row">
            <button type="button" className="btn btn--hot" onClick={() => cameraInput.current?.click()}>
              Take a photo
            </button>
            <button type="button" className="btn" onClick={() => libraryInput.current?.click()}>
              Choose from library
            </button>
          </div>
          <input ref={cameraInput} type="file" accept="image/*" capture="environment" hidden onChange={onPhotoInput} />
          <input ref={libraryInput} type="file" accept="image/*" hidden onChange={onPhotoInput} />
          <p role="note" className="note">
            <strong>Don&apos;t upload sensitive photos;</strong> the free AI may use them for training.
          </p>
          {photoError && (
            <p role="alert" className="alert">
              {photoError}
            </p>
          )}
          <div>
            <button type="button" className="text-btn" onClick={() => void startEmpty()}>
              Start from scratch instead
            </button>
          </div>
        </section>
      )}

      {photo && (step.name === "size" || step.name === "no-access" || step.name === "failed" || step.name === "unsupported") && (
        <ReferenceImageView image={{ src: photo.dataUrl }} alt="Your Reference Image" />
      )}

      {step.name === "size" && (
        <section aria-label="Size" className="stack">
          <label className="field">
            <span className="field-label">Project name</span>
            <input value={name} placeholder="Untitled" onChange={(e) => setName(e.target.value)} />
          </label>
          <TargetDimensionsInput value={targetDimensions} onChange={setTargetDimensions} large />
          <p className="note">Measure to the outermost edges: tops, overhangs and legs.</p>
          <div className="row">
            <button type="button" className="btn btn--hot" disabled={!loaded} onClick={() => void read()}>
              Read photo
            </button>
            <button type="button" className="text-btn" onClick={() => setStep({ name: "photo" })}>
              Choose another photo
            </button>
          </div>
        </section>
      )}

      {step.name === "reading" && <Reading photo={photo} />}

      {step.name === "no-access" && (
        <section aria-label="No AI access" className="card card--solid stack">
          <p role="alert" className="field-label">
            {step.message}
          </p>
          <div className="row">
            <Link href="/settings" className="btn btn--hot">
              Go to Settings
            </Link>
            <button type="button" className="btn" onClick={() => void startEmpty()}>
              Start from scratch
            </button>
            <Link href="/" className="btn">
              Browse Samples
            </Link>
          </div>
        </section>
      )}

      {step.name === "failed" && (
        <section aria-label="Couldn't read the photo" className="stack">
          <p role="alert" className="alert">
            {step.message}
          </p>
          <div className="row">
            <button type="button" className="btn btn--hot" onClick={() => void read()}>
              Try again
            </button>
            <button type="button" className="btn" onClick={() => void startEmpty()}>
              Start from an empty Design
            </button>
          </div>
        </section>
      )}

      {step.name === "unsupported" && (
        <section aria-label="Not supported" className="card card--solid stack">
          <h2>We can&apos;t plan this one</h2>
          <p>{unsupportedExplanation(step.reason)}</p>
          <p className="hint">
            Builder Bro plans Rectilinear Furniture: open shelving, bookcases, open cabinets, tables, desks and benches.
          </p>
          <div className="row">
            <button type="button" className="btn btn--hot" onClick={() => void startEmpty()}>
              Start from an empty Design
            </button>
            <Link href="/" className="btn">
              Browse Samples
            </Link>
          </div>
        </section>
      )}

      {step.name === "flags" && (
        <section aria-label="Result" className="stack">
          <h2>Your Design is ready</h2>
          <DesignPreview project={step.project} />
          {step.ignoredFeatures.map((feature) => (
            <div key={feature} role="note" className="hazard">
              <div className="hazard__body">
                <b className="hazard__title">Not supported yet</b>
                <p>{ignoredFeatureNote(feature)}</p>
              </div>
            </div>
          ))}
          <div>
            <button type="button" className="btn btn--hot" onClick={() => openProject(step.project)}>
              Open in editor
            </button>
          </div>
        </section>
      )}
    </div>
  );
}

/** The 3D view of the Design the Interpreter produced, when it can be built. */
function DesignPreview({ project }: { project: Project }) {
  const planner = useBuildPlanner();
  const result = useMemo(() => planner(project.design, project.targetDimensions), [planner, project]);
  if (!result.ok) return null;
  return (
    <div className="card" style={{ padding: 0 }}>
      <PlanViewer parts={result.plan.parts} selectedPartIds={[]} onSelectPart={() => {}} label={null} />
    </div>
  );
}

/** The Interpreter is running: the photo with a grid sweeping across it, and a status line that changes every few seconds. */
function Reading({ photo }: { photo: ShrunkImage | null }) {
  const [index, setIndex] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => setIndex((i) => Math.min(i + 1, readingMessages.length - 1)), readingMessageMs);
    return () => clearInterval(timer);
  }, []);
  return (
    <section aria-label="Reading" className="stack" aria-busy="true">
      {photo && (
        <div className="reading">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={photo.dataUrl} alt="Your Reference Image, being read" />
        </div>
      )}
      <p role="status" aria-live="polite" className="status-line">
        {readingMessages[index]}
      </p>
    </section>
  );
}

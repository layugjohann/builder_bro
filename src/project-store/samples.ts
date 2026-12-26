import { exampleADesign, exampleATargetDimensions } from "@/samples/example-a";
import { exampleBDesign, exampleBTargetDimensions } from "@/samples/example-b";
import { emptyBuildProgress } from "./build-progress";
import { duplicateProject, projectSchemaVersion, type Project } from "./project";

const shippedAt = "2026-12-26T00:00:00.000Z";

const cc0 = "CC0 1.0 (https://creativecommons.org/publicdomain/zero/1.0/)";

function deepFreeze<T>(value: T): T {
  if (typeof value === "object" && value !== null) {
    Object.values(value).forEach(deepFreeze);
    Object.freeze(value);
  }
  return value;
}

function sample(
  id: string,
  name: string,
  project: Pick<Project, "referenceImage" | "targetDimensions" | "design" | "note">,
): Project {
  return deepFreeze(
    structuredClone({
      schemaVersion: projectSchemaVersion,
      id,
      name,
      createdAt: shippedAt,
      updatedAt: shippedAt,
      ...project,
      // Sample Projects are read-only, so nothing is ever ticked.
      buildProgress: emptyBuildProgress(),
    }),
  );
}

/**
 * The read-only Sample Projects shipped with the app: the spec's worked
 * Examples A and B. They are frozen, never stored, and opening one for
 * editing duplicates it into the Project Store.
 */
export const sampleProjects: readonly Project[] = deepFreeze([
  sample("sample-bookcase", "Bookcase", {
    // Source and licence also recorded in public/samples/SOURCES.md.
    referenceImage: {
      src: "/samples/bookcase.webp",
      sourceUrl: "https://wordpress.org/photos/photo/583682723b/",
      licence: cc0,
    },
    targetDimensions: exampleATargetDimensions,
    design: exampleADesign,
    note: "Example A: a 3/4\" plywood carcass with three Shelves and a 1/4\" plywood Back Panel.",
  }),
  sample("sample-desk", "Desk", {
    referenceImage: {
      src: "/samples/desk.webp",
      sourceUrl: "https://commons.wikimedia.org/wiki/File:Furnitures_in_the_sunlight_(Unsplash).jpg",
      licence: cc0,
    },
    targetDimensions: exampleBTargetDimensions,
    design: exampleBDesign,
    note: "Example B: a 3/4\" plywood Top on a Table Base of 2x2 legs and 1x4 aprons.",
  }),
]);

export function isSampleProjectId(id: string): boolean {
  return sampleProjects.some((p) => p.id === id);
}

export function getSampleProject(id: string): Project | undefined {
  return sampleProjects.find((p) => p.id === id);
}

/** An editable copy of a Sample Project, to save into the Project Store. */
export function copySampleProject(sampleProject: Project, now = new Date()): Project {
  return duplicateProject(sampleProject, sampleProject.name, now);
}

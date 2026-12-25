import { describe, expect, it } from "vitest";
import projectV1Fixture from "./fixtures/project-v1.json";
import {
  copySampleProject,
  createProject,
  defaultAppSettings,
  duplicateProject,
  getSampleProject,
  sampleProjects,
  type Project,
  type ProjectStore,
  type ProjectStoreAdapter,
} from "./index";
import { createProjectStore } from "./store";

/** Makes a fresh, empty adapter. Calling `reopen` gives a second adapter on the same storage, if it persists. */
export type AdapterFactory = () => Promise<{ adapter: ProjectStoreAdapter; reopen?: () => ProjectStoreAdapter }>;

function bookcase(overrides: Partial<Project> = {}): Project {
  const sample = getSampleProject("sample-bookcase")!;
  return {
    ...createProject("Bookcase", { ...sample.targetDimensions }, structuredClone(sample.design), new Date("2026-12-24T10:00:00Z")),
    ...overrides,
  };
}

const v1Fixture = projectV1Fixture as unknown as Project;

/** The one contract every Project Store adapter must pass. */
export function projectStoreContract(name: string, makeAdapter: AdapterFactory) {
  const freshStore = async (): Promise<ProjectStore> => createProjectStore((await makeAdapter()).adapter);

  describe(`Project Store contract: ${name}`, () => {
    describe("CRUD", () => {
      it("starts with no Projects", async () => {
        expect(await (await freshStore()).list()).toEqual([]);
      });

      it("saves a Project and gets it back unchanged", async () => {
        const store = await freshStore();
        const project = bookcase();
        await store.save(project);
        expect(await store.get(project.id)).toEqual(project);
      });

      it("returns undefined for an unknown id", async () => {
        expect(await (await freshStore()).get("no-such-project")).toBeUndefined();
      });

      it("lists Projects, most recently updated first", async () => {
        const store = await freshStore();
        const older = bookcase({ id: "a", updatedAt: "2026-12-01T00:00:00.000Z" });
        const newer = bookcase({ id: "b", updatedAt: "2026-12-02T00:00:00.000Z" });
        await store.save(older);
        await store.save(newer);
        expect(await store.list()).toEqual([newer, older]);
      });

      it("replaces a Project saved again with the same id (rename)", async () => {
        const store = await freshStore();
        const project = bookcase();
        await store.save(project);
        const renamed = { ...project, name: "Living-room bookcase", updatedAt: "2026-12-25T00:00:00.000Z" };
        await store.save(renamed);
        expect(await store.list()).toEqual([renamed]);
      });

      it("keeps a duplicate as a separate Project", async () => {
        const store = await freshStore();
        const project = bookcase();
        const copy = duplicateProject(project, "Bookcase 120 cm", new Date("2026-12-25T00:00:00Z"));
        await store.save(project);
        await store.save({ ...copy, targetDimensions: { ...copy.targetDimensions, width: 1200 } });
        expect(copy.id).not.toBe(project.id);
        expect((await store.get(project.id))?.targetDimensions.width).toBe(900);
        expect((await store.get(copy.id))?.targetDimensions.width).toBe(1200);
        expect((await store.list()).map((p) => p.name)).toEqual(["Bookcase 120 cm", "Bookcase"]);
      });

      it("deletes a Project", async () => {
        const store = await freshStore();
        const keep = bookcase({ id: "keep" });
        await store.save(keep);
        await store.save(bookcase({ id: "gone" }));
        await store.delete("gone");
        expect(await store.get("gone")).toBeUndefined();
        expect(await store.list()).toEqual([keep]);
      });

      it("rejects saving an invalid Project", async () => {
        const store = await freshStore();
        const invalid = bookcase({ targetDimensions: { width: -1, height: 1800, depth: 300 } });
        await expect(store.save(invalid)).rejects.toThrow(/invalid at targetDimensions\.width/);
        expect(await store.list()).toEqual([]);
      });
    });

    describe("export and import", () => {
      it("round-trips a Project exactly", async () => {
        const source = await freshStore();
        const project = bookcase({ note: "Paint it white." });
        await source.save(project);
        const file = await source.export(project.id);

        const target = await freshStore();
        expect(await target.import(file)).toEqual(project);
        expect(await target.get(project.id)).toEqual(project);
        expect(await target.export(project.id)).toBe(file);
      });

      it("rejects a file that isn't JSON", async () => {
        await expect((await freshStore()).import("not json")).rejects.toThrow("it isn't valid JSON");
      });

      it("rejects a JSON file that isn't a Project", async () => {
        await expect((await freshStore()).import('{"hello":"world"}')).rejects.toThrow("no valid schemaVersion");
      });

      it("rejects exporting an unknown Project", async () => {
        await expect((await freshStore()).export("nope")).rejects.toThrow('There is no Project with id "nope"');
      });
    });

    describe("migration", () => {
      it("imports a v1 fixture through the migration chain", async () => {
        const store = await freshStore();
        const project = await store.import(JSON.stringify(projectV1Fixture));
        expect(project).toEqual(v1Fixture);
        expect(project.name).toBe("My bookcase");
        expect(await store.get("fixture-v1-bookcase")).toEqual(v1Fixture);
      });

      it("gets a stored v1 record through the migration chain", async () => {
        const { adapter } = await makeAdapter();
        await adapter.putProjectRecord(v1Fixture.id, projectV1Fixture);
        expect(await createProjectStore(adapter).get(v1Fixture.id)).toEqual(v1Fixture);
      });

      it("rejects importing a Project from a newer, unknown version with a clear message", async () => {
        const store = await freshStore();
        const future = JSON.stringify({ ...projectV1Fixture, schemaVersion: 99 });
        await expect(store.import(future)).rejects.toThrow(
          "This Project was saved by a newer version of Builder Bro (Project schema version 99). " +
            "This app reads Projects up to schema version 1. Update the app, then try again.",
        );
        expect(await store.list()).toEqual([]);
      });

      it("rejects getting a stored record from a newer version, and leaves it out of the list", async () => {
        const { adapter } = await makeAdapter();
        await adapter.putProjectRecord("future", { ...projectV1Fixture, id: "future", schemaVersion: 2 });
        const store = createProjectStore(adapter);
        await expect(store.get("future")).rejects.toThrow("newer version of Builder Bro");
        expect(await store.list()).toEqual([]);
      });
    });

    describe("Sample Projects", () => {
      it("ships Examples A and B", () => {
        expect(sampleProjects.map((p) => p.name)).toEqual(["Bookcase", "Desk"]);
        expect(sampleProjects.map((p) => p.targetDimensions)).toEqual([
          { width: 900, height: 1800, depth: 300 },
          { width: 1200, height: 750, depth: 600 },
        ]);
      });

      it("can't be saved, deleted or imported over", async () => {
        const store = await freshStore();
        const sample = getSampleProject("sample-bookcase")!;
        await expect(store.save({ ...sample, name: "Mine now" })).rejects.toThrow("Sample Projects are read-only");
        await expect(store.delete(sample.id)).rejects.toThrow("Sample Projects are read-only");
        await expect(store.import(JSON.stringify(sample))).rejects.toThrow("Sample Projects are read-only");
        expect(await store.list()).toEqual([]);
      });

      it("can't be modified in place", () => {
        const sample = getSampleProject("sample-desk")!;
        expect(() => {
          (sample as { name: string }).name = "Changed";
        }).toThrow(TypeError);
        expect(() => {
          (sample.targetDimensions as { width: number }).width = 1;
        }).toThrow(TypeError);
        expect(getSampleProject("sample-desk")!.name).toBe("Desk");
      });

      it("editing creates a copy in the store and leaves the Sample unchanged", async () => {
        const store = await freshStore();
        const sample = getSampleProject("sample-bookcase")!;
        const copy = copySampleProject(sample, new Date("2026-12-26T12:00:00Z"));
        const edited = { ...copy, targetDimensions: { ...copy.targetDimensions, width: 1200 } };
        await store.save(edited);

        expect(copy.id).not.toBe(sample.id);
        expect(copy.design).toEqual(sample.design);
        expect(await store.get(copy.id)).toEqual(edited);
        expect(getSampleProject("sample-bookcase")!.targetDimensions.width).toBe(900);
      });
    });

    describe("Settings", () => {
      it("starts with the default Settings", async () => {
        expect(await (await freshStore()).getSettings()).toEqual(defaultAppSettings);
      });

      it("saves Settings alongside Projects", async () => {
        const store = await freshStore();
        const settings = { ...defaultAppSettings, kerf: 2.5, ownedToolIds: ["clamps"], displayUnit: "mm" as const };
        await store.saveSettings(settings);
        expect(await store.getSettings()).toEqual(settings);
      });

      it("rejects invalid Settings", async () => {
        const store = await freshStore();
        await expect(store.saveSettings({ ...defaultAppSettings, kerf: -1 })).rejects.toThrow(/invalid at kerf/);
      });
    });

    it("keeps Projects and Settings when the store is opened again (a page reload)", async (ctx) => {
      const { adapter, reopen } = await makeAdapter();
      if (!reopen) return ctx.skip();
      const project = bookcase();
      const settings = { ...defaultAppSettings, kerf: 2 };
      await createProjectStore(adapter).save(project);
      await createProjectStore(adapter).saveSettings(settings);

      const reloaded = createProjectStore(reopen());
      expect(await reloaded.get(project.id)).toEqual(project);
      expect(await reloaded.getSettings()).toEqual(settings);
    });
  });
}

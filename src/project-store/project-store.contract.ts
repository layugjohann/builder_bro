import { describe, expect, it } from "vitest";
import projectV1Fixture from "./fixtures/project-v1.json";
import {
  copySampleProject,
  createProject,
  defaultAppSettings,
  duplicateProject,
  getSampleProject,
  sampleProjects,
  type AppSettings,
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

/** The v1 fixture as it reads after the migration chain: schema version 2, with empty Build Progress. */
const v1FixtureMigrated: Project = {
  ...(projectV1Fixture as unknown as Omit<Project, "schemaVersion" | "buildProgress">),
  schemaVersion: 2,
  buildProgress: { planFingerprint: null, cutPartIds: [], boughtItemIds: [] },
};

/** The default Stock Catalog with 3/4" plywood measured at 17.5 mm, MDF removed and a marine plywood added. */
function editedCatalog(): AppSettings["stockCatalog"] {
  return [
    ...defaultAppSettings.stockCatalog
      .filter((s) => s.id !== "mdf-3/4")
      .map((s) => (s.id === "plywood-3/4" ? { ...s, thickness: 17.5 } : s)),
    { id: "marine-3/4", name: 'Marine plywood 3/4"', kind: "sheet", thickness: 19, width: 1220, lengths: [2440], preferredLength: 2440 },
  ];
}

const customSettings: AppSettings = {
  ...defaultAppSettings,
  stockCatalog: editedCatalog(),
  kerf: 2.5,
  ownedToolIds: ["clamps", "miter-saw"],
  displayUnit: "mm",
};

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
        expect(project).toEqual(v1FixtureMigrated);
        expect(project.name).toBe("My bookcase");
        expect(await store.get("fixture-v1-bookcase")).toEqual(v1FixtureMigrated);
      });

      it("gets a stored v1 record through the migration chain", async () => {
        const { adapter } = await makeAdapter();
        await adapter.putProjectRecord(v1FixtureMigrated.id, projectV1Fixture);
        expect(await createProjectStore(adapter).get(v1FixtureMigrated.id)).toEqual(v1FixtureMigrated);
      });

      it("gives a v1 Project empty Build Progress, which then saves and reads back as v2", async () => {
        const { adapter } = await makeAdapter();
        await adapter.putProjectRecord(v1FixtureMigrated.id, projectV1Fixture);
        const store = createProjectStore(adapter);
        const project = (await store.get(v1FixtureMigrated.id))!;
        expect(project.schemaVersion).toBe(2);
        expect(project.buildProgress).toEqual({ planFingerprint: null, cutPartIds: [], boughtItemIds: [] });
        await store.save(project);
        expect(await adapter.getProjectRecord(project.id)).toEqual(v1FixtureMigrated);
      });

      it("rejects importing a Project from a newer, unknown version with a clear message", async () => {
        const store = await freshStore();
        const future = JSON.stringify({ ...projectV1Fixture, schemaVersion: 99 });
        await expect(store.import(future)).rejects.toThrow(
          "This Project was saved by a newer version of Builder Bro (Project schema version 99). " +
            "This app reads Projects up to schema version 2. Update the app, then try again.",
        );
        expect(await store.list()).toEqual([]);
      });

      it("rejects getting a stored record from a newer version, and leaves it out of the list", async () => {
        const { adapter } = await makeAdapter();
        await adapter.putProjectRecord("future", { ...projectV1Fixture, id: "future", schemaVersion: 3 });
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

    describe("Build Progress", () => {
      const ticked = { planFingerprint: "plan-1", cutPartIds: ["left-side", "shelf-2"], boughtItemIds: ["hardware:wood-glue"] };

      it("starts a new Project with nothing ticked", () => {
        expect(bookcase().buildProgress).toEqual({ planFingerprint: null, cutPartIds: [], boughtItemIds: [] });
      });

      it("saves ticks with the Project and reads them back after the store is reopened", async (ctx) => {
        const { adapter, reopen } = await makeAdapter();
        const project = bookcase({ buildProgress: ticked });
        await createProjectStore(adapter).save(project);
        expect((await createProjectStore(adapter).get(project.id))?.buildProgress).toEqual(ticked);
        if (!reopen) return ctx.skip();
        expect((await createProjectStore(reopen()).get(project.id))?.buildProgress).toEqual(ticked);
      });

      it("round-trips ticks through export and import", async () => {
        const source = await freshStore();
        const project = bookcase({ buildProgress: ticked });
        await source.save(project);
        const target = await freshStore();
        expect((await target.import(await source.export(project.id))).buildProgress).toEqual(ticked);
      });

      it("rejects a Project with invalid Build Progress", async () => {
        const store = await freshStore();
        const invalid = { ...bookcase(), buildProgress: { cutPartIds: "all" } } as unknown as Project;
        await expect(store.save(invalid)).rejects.toThrow(/invalid at buildProgress/);
      });

      it("Sample Projects have no Build Progress", () => {
        for (const sample of sampleProjects) {
          expect(sample.buildProgress).toEqual({ planFingerprint: null, cutPartIds: [], boughtItemIds: [] });
        }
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

      it("saves an edited Stock Catalog: changed actual sizes, added and removed Stock", async () => {
        const store = await freshStore();
        const settings = { ...defaultAppSettings, stockCatalog: editedCatalog() };
        await store.saveSettings(settings);
        expect(await store.getSettings()).toEqual(settings);
      });

      it("rejects a Stock Catalog with two Stock items sharing an id", async () => {
        const store = await freshStore();
        const [first] = defaultAppSettings.stockCatalog;
        const stockCatalog = [...defaultAppSettings.stockCatalog, { ...first, name: "Another" }];
        await expect(store.saveSettings({ ...defaultAppSettings, stockCatalog })).rejects.toThrow(
          `invalid at stockCatalog.${stockCatalog.length - 1}.id: another Stock already has the id "${first.id}"`,
        );
      });

      it("rejects Stock whose preferred length isn't one of its lengths", async () => {
        const store = await freshStore();
        const stockCatalog = defaultAppSettings.stockCatalog.map((s, i) => (i === 0 ? { ...s, preferredLength: 1000 } : s));
        await expect(store.saveSettings({ ...defaultAppSettings, stockCatalog })).rejects.toThrow(
          /invalid at stockCatalog\.0\.preferredLength/,
        );
      });

      it("rejects Stock with a non-positive actual size", async () => {
        const store = await freshStore();
        const stockCatalog = defaultAppSettings.stockCatalog.map((s, i) => (i === 2 ? { ...s, thickness: 0 } : s));
        await expect(store.saveSettings({ ...defaultAppSettings, stockCatalog })).rejects.toThrow(
          /invalid at stockCatalog\.2\.thickness/,
        );
      });
    });

    describe("Settings export and import", () => {
      it("round-trips Settings, leaving out the visitor API key", async () => {
        const source = await freshStore();
        await source.saveSettings({ ...customSettings, visitorApiKey: "visitor-secret" });
        const file = await source.exportSettings();
        expect(file).not.toContain("visitor-secret");
        expect(JSON.parse(file)).not.toHaveProperty("visitorApiKey");

        const target = await freshStore();
        expect(await target.importSettings(file)).toEqual(customSettings);
        expect(await target.getSettings()).toEqual(customSettings);
        expect(await target.exportSettings()).toBe(file);
      });

      it("keeps this browser's visitor API key on import", async () => {
        const source = await freshStore();
        await source.saveSettings(customSettings);
        const target = await freshStore();
        await target.saveSettings({ ...defaultAppSettings, visitorApiKey: "mine" });
        await target.importSettings(await source.exportSettings());
        expect(await target.getSettings()).toEqual({ ...customSettings, visitorApiKey: "mine" });
      });

      it("stores the visitor API key and owner passcode only in this browser: never in an export", async () => {
        const store = await freshStore();
        await store.saveSettings({ ...customSettings, visitorApiKey: "visitor-secret", ownerPasscode: "owner-secret" });
        const project = createProject("Bookcase", { width: 900, height: 1800, depth: 300 });
        await store.save(project);

        expect(await store.getSettings()).toMatchObject({ visitorApiKey: "visitor-secret", ownerPasscode: "owner-secret" });
        const exports = [await store.exportSettings(), await store.export(project.id)].join("\n");
        expect(exports).not.toContain("visitor-secret");
        expect(exports).not.toContain("owner-secret");

        const otherBrowser = await freshStore();
        await otherBrowser.saveSettings({ ...defaultAppSettings, ownerPasscode: "theirs" });
        await otherBrowser.importSettings(await store.exportSettings());
        expect(await otherBrowser.getSettings()).toMatchObject({ visitorApiKey: null, ownerPasscode: "theirs" });
      });

      it("reads Settings saved before the owner passcode existed", async () => {
        const { adapter } = await makeAdapter();
        const { ownerPasscode: _omitted, ...older } = { ...customSettings, visitorApiKey: "mine" };
        void _omitted;
        await adapter.putSettingsRecord(older);
        expect(await createProjectStore(adapter).getSettings()).toEqual(older);
      });

      it("rejects a file that isn't JSON", async () => {
        await expect((await freshStore()).importSettings("nope")).rejects.toThrow(
          "This file isn't Builder Bro Settings: it isn't valid JSON.",
        );
      });

      it("rejects a Project file", async () => {
        const store = await freshStore();
        await expect(store.importSettings(JSON.stringify(projectV1Fixture))).rejects.toThrow(
          "This file isn't valid Builder Bro Settings",
        );
        expect(await store.getSettings()).toEqual(defaultAppSettings);
      });

      it("rejects Settings from a newer, unknown version with a clear message", async () => {
        const store = await freshStore();
        const future = JSON.stringify({ ...JSON.parse(await store.exportSettings()), schemaVersion: 99 });
        await expect(store.importSettings(future)).rejects.toThrow(
          "These Settings were saved by a newer version of Builder Bro (Settings schema version 99). " +
            "This app reads Settings up to schema version 1. Update the app, then try again.",
        );
      });

      it("rejects invalid Settings and keeps the current ones", async () => {
        const store = await freshStore();
        await store.saveSettings(customSettings);
        const invalid = JSON.stringify({ ...JSON.parse(await store.exportSettings()), kerf: -2 });
        await expect(store.importSettings(invalid)).rejects.toThrow(/invalid at kerf/);
        expect(await store.getSettings()).toEqual(customSettings);
      });
    });

    it("keeps Projects and Settings when the store is opened again (a page reload)", async (ctx) => {
      const { adapter, reopen } = await makeAdapter();
      if (!reopen) return ctx.skip();
      const project = bookcase();
      const settings = customSettings;
      await createProjectStore(adapter).save(project);
      await createProjectStore(adapter).saveSettings(settings);

      const reloaded = createProjectStore(reopen());
      expect(await reloaded.get(project.id)).toEqual(project);
      expect(await reloaded.getSettings()).toEqual(settings);
    });
  });
}

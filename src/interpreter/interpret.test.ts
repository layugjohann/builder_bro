import { z } from "zod";
import { describe, expect, it } from "vitest";
import { assemblyRegistry, buildPlan, defaultSettings, defaultStockCatalog, defineAssembly, designSchema } from "@/engine";
import { couldNotInterpretReason, createFakeProvider, createInterpreter, fakeAnswers } from ".";

const photo = { mimeType: "image/jpeg" as const, base64: "/9j/AAAA" };
const bookcaseSize = { width: 900, height: 1800, depth: 300 };

/** A copy of a canned answer whose root Assembly's params a test can change. */
type EditableAnswer = { design: { assemblies: { params: object }[] } };

const interpreterWith = (...answers: unknown[]) => {
  const provider = createFakeProvider(answers);
  return { provider, interpreter: createInterpreter({ provider }) };
};

describe("interpret (Fake adapter)", () => {
  it("returns a valid Design, which the Engine can build", async () => {
    const { interpreter, provider } = interpreterWith(fakeAnswers.bookcase);

    const result = await interpreter.interpret(photo, bookcaseSize);

    expect(result.kind).toBe("design");
    if (result.kind !== "design") return;
    expect(designSchema.safeParse(result.design).success).toBe(true);
    expect(result.ignoredFeatures).toEqual([]);
    expect(provider.requests).toHaveLength(1);
    expect(provider.requests[0].image).toEqual(photo);
    const plan = buildPlan(result.design, bookcaseSize, defaultStockCatalog, defaultSettings);
    expect(plan.ok).toBe(true);
    if (plan.ok) expect(plan.plan.parts.filter((p) => p.name.startsWith("Shelf"))).toHaveLength(3);
  });

  it("retries once when the first answer is invalid, then returns the valid Design", async () => {
    const { interpreter, provider } = interpreterWith(fakeAnswers.invalid, fakeAnswers.bookcase);

    const result = await interpreter.interpret(photo, bookcaseSize);

    expect(result.kind).toBe("design");
    expect(provider.requests).toHaveLength(2);
    expect(provider.requests[1].prompt).toContain("Your previous answer was rejected");
  });

  it("retries an answer that isn't JSON", async () => {
    const { interpreter, provider } = interpreterWith("Sure! Here is the design: {", fakeAnswers.desk);

    const result = await interpreter.interpret(photo, { width: 1200, height: 750, depth: 600 });

    expect(result.kind).toBe("design");
    expect(provider.requests).toHaveLength(2);
  });

  it("returns Unsupported (couldn't interpret) when the answer is invalid twice, without a third try", async () => {
    const { interpreter, provider } = interpreterWith(fakeAnswers.invalid, "not json", fakeAnswers.bookcase);

    const result = await interpreter.interpret(photo, bookcaseSize);

    expect(result).toEqual({ kind: "unsupported", reason: couldNotInterpretReason });
    expect(provider.requests).toHaveLength(2);
  });

  it("treats Stock that isn't in the Stock Catalog as invalid", async () => {
    const unknownStock = structuredClone(fakeAnswers.bookcase) as unknown as EditableAnswer;
    unknownStock.design.assemblies[0].params = { stockId: "oak-slab" };
    const { interpreter } = interpreterWith(unknownStock, unknownStock);

    expect(await interpreter.interpret(photo, bookcaseSize)).toEqual({
      kind: "unsupported",
      reason: couldNotInterpretReason,
    });
  });

  it("treats a fixed Bay (a measurement) as invalid", async () => {
    const fixedBay = structuredClone(fakeAnswers.bookcase) as unknown as EditableAnswer;
    fixedBay.design.assemblies[0].params = { stockId: "plywood-3/4", bays: [{ mode: "fixed", size: 330 }] };
    const { interpreter } = interpreterWith(fixedBay, fixedBay);

    expect((await interpreter.interpret(photo, bookcaseSize)).kind).toBe("unsupported");
  });

  it("leaves out measurement params such as a Top's overhangs", async () => {
    const withOverhang = structuredClone(fakeAnswers.desk) as unknown as EditableAnswer;
    withOverhang.design.assemblies[0].params = { stockId: "plywood-3/4", overhangFront: 40 };
    const { interpreter } = interpreterWith(withOverhang);

    const result = await interpreter.interpret(photo, { width: 1200, height: 750, depth: 600 });

    expect(result.kind).toBe("design");
    if (result.kind === "design") expect(result.design.assemblies[0].params).not.toHaveProperty("overhangFront");
  });

  it("surfaces doors and drawers as ignored features, with the open carcass planned", async () => {
    const { interpreter } = interpreterWith({ ...fakeAnswers["cabinet-with-doors"], ignoredFeatures: ["Doors", "drawers", "doors"] });

    const result = await interpreter.interpret(photo, bookcaseSize);

    expect(result.kind).toBe("design");
    if (result.kind !== "design") return;
    expect(result.ignoredFeatures).toEqual(["doors", "drawers"]);
    expect(result.design.assemblies[0].assembly).toBe("carcass");
  });

  it("passes on the AI's reason when the photo isn't Rectilinear Furniture", async () => {
    const { interpreter } = interpreterWith(fakeAnswers.armchair);

    expect(await interpreter.interpret(photo, bookcaseSize)).toEqual(fakeAnswers.armchair);
  });

  it("sends a prompt that forbids measurements and describes every registered Assembly", async () => {
    const { interpreter, provider } = interpreterWith(fakeAnswers.bookcase);
    await interpreter.interpret(photo, bookcaseSize);
    const { prompt, responseSchema } = provider.requests[0];

    expect(prompt).toMatch(/never output a measurement/i);
    expect(prompt).toContain('Never use the "fixed" Bay mode');
    expect(prompt).toContain('exactly "doors" or "drawers"');
    for (const def of assemblyRegistry) {
      expect(prompt).toContain(`\`${def.name}\``);
      expect(prompt).toContain(def.interpreterDescription);
      expect(JSON.stringify(responseSchema)).toContain(`"const":"${def.name}"`);
    }
    for (const stock of defaultStockCatalog) expect(prompt).toContain(`\`${stock.id}\``);
    expect(JSON.stringify(responseSchema)).not.toContain("overhangFront");
    expect(JSON.stringify(responseSchema)).not.toContain('"fixed"');
  });
});

describe("the prompt and schema follow the Assembly registry", () => {
  const bench = defineAssembly({
    name: "bench-seat",
    paramsSchema: z.object({ stockId: z.string(), slats: z.enum(["two", "three"]).default("two") }),
    root: true,
    childAssemblies: [],
    size: () => ({ parts: [], joints: [], childBoxes: [] }),
    editorHints: {
      label: "Bench Seat",
      params: { stockId: { label: "Stock", control: "stock" }, slats: { label: "Slats", control: "select" } },
    },
    interpreterDescription: "A slatted bench seat made of boards laid side by side.",
  });
  const registry = [...assemblyRegistry, bench];
  const benchAnswer = {
    kind: "design",
    design: { schemaVersion: 1, assemblies: [{ assembly: "bench-seat", params: { stockId: "1x4", slats: "three" } }] },
    ignoredFeatures: [],
  };

  it("describes a newly registered Assembly in the prompt and the response schema", async () => {
    const provider = createFakeProvider([benchAnswer]);
    await createInterpreter({ provider, registry }).interpret(photo, bookcaseSize);
    const { prompt, responseSchema } = provider.requests[0];

    expect(prompt).toContain("`bench-seat` (Bench Seat)");
    expect(prompt).toContain("A slatted bench seat made of boards laid side by side.");
    expect(prompt).toContain('`slats` (Slats): one of "two", "three"');
    expect(JSON.stringify(responseSchema)).toContain('"const":"bench-seat"');
  });

  it("accepts a Design using the new Assembly only when it is registered", async () => {
    const withBench = await createInterpreter({ provider: createFakeProvider([benchAnswer]), registry }).interpret(
      photo,
      bookcaseSize,
    );
    const withoutBench = await createInterpreter({ provider: createFakeProvider([benchAnswer]) }).interpret(
      photo,
      bookcaseSize,
    );

    expect(withBench.kind).toBe("design");
    expect(withoutBench).toEqual({ kind: "unsupported", reason: couldNotInterpretReason });
  });
});

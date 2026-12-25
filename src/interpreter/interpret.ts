import {
  assemblyRegistry,
  defaultStockCatalog,
  designSchema as appDesignSchema,
  createDesignSchema,
  type RegisteredAssembly,
  type StockCatalog,
  type TargetDimensions,
} from "@/engine";
import {
  createAnswerSchema,
  createInterpreterPrompt,
  createResponseJsonSchema,
  unknownStockChoices,
} from "./prompt";
import type { InterpretResult, InterpreterProvider, InterpreterRequest, ReferenceImageData } from "./types";

export type InterpreterOptions = {
  provider: InterpreterProvider;
  /** The Assemblies the AI may use. Defaults to the Engine's registry. */
  registry?: readonly RegisteredAssembly[];
  /** The Stock the AI may choose from. Defaults to the default Stock Catalog. */
  stockCatalog?: StockCatalog;
};

export interface Interpreter {
  /** Turns a Reference Image into a Design (structure only, no sizes), or says why it can't. */
  interpret(referenceImage: ReferenceImageData, targetDimensions: TargetDimensions): Promise<InterpretResult>;
  /** The request `interpret` sends to the provider, for these Target Dimensions. */
  request(referenceImage: ReferenceImageData, targetDimensions: TargetDimensions): InterpreterRequest;
}

/** The reason given when the AI's answer is invalid twice. */
export const couldNotInterpretReason = "couldn't interpret";

type Checked = { ok: true; result: InterpretResult } | { ok: false; problem: string };

/**
 * Builds the Interpreter on an AI provider. The prompt and the answer schema
 * are generated from the Assembly registry. An invalid answer is retried
 * once; a second invalid answer is `unsupported` ("couldn't interpret").
 * Provider failures (network, no AI access) are thrown, not retried.
 */
export function createInterpreter(options: InterpreterOptions): Interpreter {
  const registry = options.registry ?? assemblyRegistry;
  const stockCatalog = options.stockCatalog ?? defaultStockCatalog;
  const answerSchema = createAnswerSchema(registry);
  const responseSchema = createResponseJsonSchema(answerSchema);
  const designSchema = options.registry ? createDesignSchema(registry) : appDesignSchema;

  const check = (text: string): Checked => {
    let raw: unknown;
    try {
      raw = JSON.parse(text);
    } catch {
      return { ok: false, problem: "the answer wasn't valid JSON" };
    }
    const parsed = answerSchema.safeParse(raw);
    if (!parsed.success) {
      const issue = parsed.error.issues[0];
      return { ok: false, problem: `the answer is invalid at ${issue.path.join(".") || "its root"}: ${issue.message}` };
    }
    const answer = parsed.data;
    if (answer.kind === "unsupported") return { ok: true, result: answer };
    const unknownStock = unknownStockChoices(answer.design, registry, stockCatalog);
    if (unknownStock.length > 0) {
      return { ok: false, problem: `it uses Stock that isn't in the Stock Catalog: ${unknownStock.join(", ")}` };
    }
    // The answer schema is a stricter Design schema; the Design must also be one the app can store and edit.
    if (!designSchema.safeParse(answer.design).success) {
      return { ok: false, problem: "the Design doesn't match the Design schema" };
    }
    const ignoredFeatures = [...new Set(answer.ignoredFeatures.map((f) => f.trim().toLowerCase()).filter(Boolean))];
    return { ok: true, result: { kind: "design", design: answer.design, ignoredFeatures } };
  };

  const request = (image: ReferenceImageData, targetDimensions: TargetDimensions): InterpreterRequest => ({
    prompt: createInterpreterPrompt(registry, stockCatalog, targetDimensions),
    responseSchema,
    image,
  });

  return {
    request,
    async interpret(referenceImage, targetDimensions) {
      const first = request(referenceImage, targetDimensions);
      const firstCheck = check(await options.provider.generate(first));
      if (firstCheck.ok) return firstCheck.result;

      const retry: InterpreterRequest = {
        ...first,
        prompt: `${first.prompt}\n\n## Your previous answer was rejected\nBecause ${firstCheck.problem}. Answer again, following the rules and the schema exactly.`,
      };
      const secondCheck = check(await options.provider.generate(retry));
      if (secondCheck.ok) return secondCheck.result;
      return { kind: "unsupported", reason: couldNotInterpretReason };
    },
  };
}

export { createInterpreter, couldNotInterpretReason, type Interpreter, type InterpreterOptions } from "./interpret";
export { knownIgnoredFeatures } from "./prompt";
export { createFakeProvider, type FakeProvider } from "./fake";
export { createGeminiProvider, defaultGeminiModel, GeminiError, type GeminiOptions } from "./gemini";
export { fakeAnswers, type FakeAnswerName } from "./fixtures";
export { AiProxyError, createProxyProvider, hasAiAccess, type AiAccess } from "./proxy/client";
export { maxImageEdge, shrinkImage, shrunkSize, type ShrunkImage } from "./shrink-image";
export type { InterpretResult, InterpreterProvider, InterpreterRequest, ReferenceImageData } from "./types";

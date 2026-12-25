import type { InterpreterProvider, InterpreterRequest } from "./types";

/** A Fake provider: returns canned answers in order and records every request it was sent. */
export type FakeProvider = InterpreterProvider & {
  readonly requests: InterpreterRequest[];
};

/**
 * Builds the Fake adapter. Each answer is returned once, in order; the last
 * one repeats. An answer that's a string is returned as the raw model text
 * (so tests can send malformed JSON); anything else is sent as JSON.
 */
export function createFakeProvider(answers: readonly unknown[]): FakeProvider {
  if (answers.length === 0) throw new Error("The Fake provider needs at least one answer.");
  const requests: InterpreterRequest[] = [];
  return {
    requests,
    async generate(request) {
      const answer = answers[Math.min(requests.length, answers.length - 1)];
      requests.push(request);
      return typeof answer === "string" ? answer : JSON.stringify(answer);
    },
  };
}

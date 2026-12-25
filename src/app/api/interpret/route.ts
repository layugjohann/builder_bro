import { handleInterpretRequest } from "@/interpreter/proxy/handler";
import { proxyConfigFromEnv } from "@/interpreter/proxy/server-config";

/**
 * Seconds the AI proxy may run: double a 30 s vision call, and Vercel Hobby's
 * ceiling even without fluid compute (ADR-0003). Each request is one Gemini
 * call; the Interpreter's retry is a second request from the browser.
 */
export const maxDuration = 60;

/** The AI proxy: forwards one Interpreter request to the AI provider. */
export async function POST(request: Request): Promise<Response> {
  return handleInterpretRequest(request, proxyConfigFromEnv());
}

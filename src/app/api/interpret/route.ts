import { handleInterpretRequest } from "@/interpreter/proxy/handler";
import { proxyConfigFromEnv } from "@/interpreter/proxy/server-config";

/** The AI proxy: forwards one Interpreter request to the AI provider. */
export async function POST(request: Request): Promise<Response> {
  return handleInterpretRequest(request, proxyConfigFromEnv());
}

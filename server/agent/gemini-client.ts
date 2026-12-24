import "server-only";

import { getServerEnv } from "@/server/env";
import { GEMINI_FUNCTION_DECLARATIONS } from "@/server/agent/tool-declarations";

export class AiUnavailableError extends Error {
  constructor(message = "Layanan AI sedang tidak tersedia.") {
    super(message);
    this.name = "AiUnavailableError";
  }
}

export const DEFAULT_GEMINI_MODEL = "gemini-3.5-flash-lite";

export interface GeminiFunctionCall {
  id?: string;
  name: string;
  args: Record<string, unknown>;
}

export type GeminiPart =
  | { text: string }
  | { functionCall: GeminiFunctionCall; [key: string]: unknown }
  | {
      functionResponse: {
        id?: string;
        name: string;
        response: Record<string, unknown>;
      };
    }
  | Record<string, unknown>;

export interface GeminiContent {
  role: "user" | "model";
  parts: GeminiPart[];
}

export interface LlmTurnResult {
  text: string;
  functionCalls: GeminiFunctionCall[];
  rawModelContent: GeminiContent;
}

export interface LlmProvider {
  generateTurn(input: {
    systemInstruction: string;
    contents: GeminiContent[];
  }): Promise<LlmTurnResult>;
}

interface GeminiApiResponse {
  candidates?: Array<{
    content?: {
      role?: string;
      parts?: GeminiPart[];
    };
  }>;
  error?: {
    message?: string;
    code?: number;
  };
}

async function callGenerateContent(params: {
  model: string;
  apiKey: string;
  systemInstruction: string;
  contents: GeminiContent[];
}): Promise<Response> {
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    params.model
  )}:generateContent`;

  return fetch(endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      // Kunci selalu dikirim lewat header, tidak pernah lewat URL query string.
      "x-goog-api-key": params.apiKey,
    },
    body: JSON.stringify({
      systemInstruction: {
        parts: [{ text: params.systemInstruction }],
      },
      contents: params.contents,
      tools: [
        {
          functionDeclarations: GEMINI_FUNCTION_DECLARATIONS,
        },
      ],
      generationConfig: {
        temperature: 0.2,
      },
    }),
    signal: AbortSignal.timeout(25_000),
  });
}

export function createGeminiProvider(): LlmProvider {
  const { geminiApiKey, geminiModel } = getServerEnv();

  if (!geminiApiKey) {
    throw new AiUnavailableError("GEMINI_API_KEY belum dikonfigurasi di server.");
  }

  return {
    async generateTurn({ systemInstruction, contents }) {
      let activeModel = geminiModel;
      let response: Response;
      try {
        response = await callGenerateContent({
          model: activeModel,
          apiKey: geminiApiKey,
          systemInstruction,
          contents,
        });

        // Fallback otomatis bila model lama mengembalikan 404 (mis. gemini-2.5-flash).
        if (response.status === 404 && activeModel !== DEFAULT_GEMINI_MODEL) {
          console.error("[SmartSpend AI] Model tidak ditemukan, mencoba fallback:", {
            status: response.status,
            model: activeModel,
            fallbackModel: DEFAULT_GEMINI_MODEL,
          });
          activeModel = DEFAULT_GEMINI_MODEL;
          response = await callGenerateContent({
            model: activeModel,
            apiKey: geminiApiKey,
            systemInstruction,
            contents,
          });
        }
      } catch {
        console.error("[SmartSpend AI] Gagal menghubungi penyedia AI:", {
          model: activeModel,
        });
        throw new AiUnavailableError("Gagal menghubungi penyedia AI (timeout/jaringan).");
      }

      if (!response.ok) {
        console.error("[SmartSpend AI] Gemini request failed:", {
          status: response.status,
          model: activeModel,
        });
        throw new AiUnavailableError(
          `Penyedia AI mengembalikan status ${response.status}.`
        );
      }

      let data: GeminiApiResponse;
      try {
        data = (await response.json()) as GeminiApiResponse;
      } catch {
        throw new AiUnavailableError("Respons penyedia AI tidak dapat dibaca.");
      }

      const rawParts = data.candidates?.[0]?.content?.parts ?? [];
      if (rawParts.length === 0) {
        throw new AiUnavailableError("Penyedia AI tidak mengembalikan konten.");
      }

      const functionCalls: GeminiFunctionCall[] = [];
      const textParts: string[] = [];

      for (const part of rawParts) {
        if ("functionCall" in part && part.functionCall) {
          const fc = part.functionCall as Partial<GeminiFunctionCall>;
          if (typeof fc.name === "string") {
            const rawArgs =
              fc.args && typeof fc.args === "object" && !Array.isArray(fc.args)
                ? (fc.args as Record<string, unknown>)
                : {};
            functionCalls.push({
              ...(typeof fc.id === "string" ? { id: fc.id } : {}),
              name: fc.name,
              args: rawArgs,
            });
          }
        } else if ("text" in part && typeof part.text === "string") {
          textParts.push(part.text);
        }
      }

      return {
        text: textParts.join("\n").trim(),
        functionCalls,
        rawModelContent: {
          role: "model",
          parts: rawParts,
        },
      };
    },
  };
}

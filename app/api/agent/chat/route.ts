import { NextResponse } from "next/server";
import { chatRequestSchema } from "@/lib/agent/schemas";
import { checkAgentRateLimit } from "@/server/agent/rate-limit";
import {
  AI_UNAVAILABLE_MESSAGE,
  runAgentWorkflow,
} from "@/server/agent/orchestrator";
import { requireAuthenticatedUser } from "@/server/auth/session";
import { ServiceError } from "@/server/services/errors";

export async function POST(request: Request) {
  const { user, errorResponse } = await requireAuthenticatedUser();
  if (errorResponse) {
    return errorResponse;
  }

  const rateLimit = checkAgentRateLimit(user.id);
  if (!rateLimit.allowed) {
    return NextResponse.json(
      {
        error: `Terlalu banyak permintaan ke SmartSpend AI. Coba lagi dalam ${rateLimit.retryAfterSec ?? 60} detik.`,
      },
      { status: 429 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Format permintaan tidak valid." },
      { status: 400 }
    );
  }

  const parsed = chatRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Instruksi belum valid.",
        fieldErrors: parsed.error.flatten().fieldErrors,
      },
      { status: 400 }
    );
  }

  try {
    const result = await runAgentWorkflow(user.id, parsed.data.instruction);
    return NextResponse.json(result);
  } catch (error) {
    if (error instanceof ServiceError) {
      return NextResponse.json(
        { error: error.message, code: error.code },
        { status: error.status }
      );
    }
    return NextResponse.json(
      { error: AI_UNAVAILABLE_MESSAGE, code: "AI_UNAVAILABLE" },
      { status: 503 }
    );
  }
}

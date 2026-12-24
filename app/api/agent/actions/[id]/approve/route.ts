import { NextResponse } from "next/server";
import { uuidSchema } from "@/lib/validations/transaction";
import { requireAuthenticatedUser } from "@/server/auth/session";
import { approveAgentBudgetAction } from "@/server/services/agent-actions";
import { ServiceError } from "@/server/services/errors";

export async function POST(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { user, errorResponse } = await requireAuthenticatedUser();
  if (errorResponse) {
    return errorResponse;
  }

  const { id } = await context.params;
  const parsedId = uuidSchema.safeParse(id);
  if (!parsedId.success) {
    return NextResponse.json(
      { error: "ID proposal tidak valid." },
      { status: 400 }
    );
  }

  try {
    const result = await approveAgentBudgetAction(user.id, parsedId.data);
    return NextResponse.json(result);
  } catch (error) {
    if (error instanceof ServiceError) {
      return NextResponse.json(
        { error: error.message, code: error.code },
        { status: error.status }
      );
    }
    return NextResponse.json(
      { error: "Gagal menyetujui proposal budget." },
      { status: 500 }
    );
  }
}

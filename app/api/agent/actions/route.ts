import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { requireAuthenticatedUser } from "@/server/auth/session";
import { listUserAgentActions } from "@/server/services/agent-actions";
import { ServiceError } from "@/server/services/errors";

const actionStatusSchema = z.enum([
  "pending",
  "approved",
  "rejected",
  "cancelled",
  "executed",
  "failed",
]);

export async function GET(request: NextRequest) {
  const { user, errorResponse } = await requireAuthenticatedUser();
  if (errorResponse) {
    return errorResponse;
  }

  const rawStatus = request.nextUrl.searchParams.get("status");
  let statusFilter: z.infer<typeof actionStatusSchema> | undefined;
  if (rawStatus) {
    const parsed = actionStatusSchema.safeParse(rawStatus);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Filter status aksi tidak valid." },
        { status: 400 }
      );
    }
    statusFilter = parsed.data;
  }

  try {
    const actions = await listUserAgentActions(user.id, statusFilter);
    return NextResponse.json({ actions });
  } catch (error) {
    if (error instanceof ServiceError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.status }
      );
    }
    return NextResponse.json(
      { error: "Gagal memuat daftar proposal Agent." },
      { status: 500 }
    );
  }
}

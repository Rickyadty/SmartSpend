import { NextResponse, type NextRequest } from "next/server";
import {
  createBudgetSchema,
  monthPeriodSchema,
} from "@/lib/validations/budget";
import { requireAuthenticatedUser } from "@/server/auth/session";
import {
  createUserBudget,
  listUserBudgetsWithUsage,
} from "@/server/services/budgets";
import { ServiceError } from "@/server/services/errors";

export async function GET(request: NextRequest) {
  const { user, errorResponse } = await requireAuthenticatedUser();
  if (errorResponse) {
    return errorResponse;
  }

  const rawPeriod = request.nextUrl.searchParams.get("period");
  let period: string | undefined;
  if (rawPeriod) {
    const parsedPeriod = monthPeriodSchema.safeParse(rawPeriod);
    if (!parsedPeriod.success) {
      return NextResponse.json(
        { error: "Format periode harus YYYY-MM yang valid." },
        { status: 400 }
      );
    }
    period = parsedPeriod.data;
  }

  try {
    const result = await listUserBudgetsWithUsage(user.id, period);
    return NextResponse.json({ ...result, period: period ?? null });
  } catch (error) {
    if (error instanceof ServiceError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.status }
      );
    }
    return NextResponse.json(
      { error: "Gagal memuat daftar budget." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  const { user, errorResponse } = await requireAuthenticatedUser();
  if (errorResponse) {
    return errorResponse;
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

  const parsed = createBudgetSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Data budget belum valid.",
        fieldErrors: parsed.error.flatten().fieldErrors,
      },
      { status: 400 }
    );
  }

  try {
    const budget = await createUserBudget(user.id, parsed.data);
    return NextResponse.json({ budget }, { status: 201 });
  } catch (error) {
    if (error instanceof ServiceError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.status }
      );
    }
    return NextResponse.json(
      { error: "Gagal menyimpan budget baru." },
      { status: 500 }
    );
  }
}

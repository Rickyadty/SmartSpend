import { NextResponse, type NextRequest } from "next/server";
import { getCurrentMonthValue } from "@/lib/utils/date";
import { monthPeriodSchema } from "@/lib/validations/budget";
import { requireAuthenticatedUser } from "@/server/auth/session";
import { getDashboardSummary } from "@/server/services/dashboard";
import { ServiceError } from "@/server/services/errors";

export async function GET(request: NextRequest) {
  const { user, errorResponse } = await requireAuthenticatedUser();
  if (errorResponse) {
    return errorResponse;
  }

  const rawPeriod =
    request.nextUrl.searchParams.get("period") || getCurrentMonthValue();
  const parsedPeriod = monthPeriodSchema.safeParse(rawPeriod);
  if (!parsedPeriod.success) {
    return NextResponse.json(
      { error: "Format periode harus YYYY-MM yang valid." },
      { status: 400 }
    );
  }

  try {
    const dashboard = await getDashboardSummary(user.id, parsedPeriod.data);
    return NextResponse.json({ dashboard });
  } catch (error) {
    if (error instanceof ServiceError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.status }
      );
    }
    return NextResponse.json(
      { error: "Gagal memuat ringkasan dashboard." },
      { status: 500 }
    );
  }
}

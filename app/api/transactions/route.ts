import { NextResponse, type NextRequest } from "next/server";
import {
  transactionFilterSchema,
  transactionSchema,
} from "@/lib/validations/transaction";
import { requireAuthenticatedUser } from "@/server/auth/session";
import { ServiceError } from "@/server/services/errors";
import {
  createUserTransaction,
  listUserTransactions,
} from "@/server/services/transactions";

export async function GET(request: NextRequest) {
  const { user, errorResponse } = await requireAuthenticatedUser();
  if (errorResponse) {
    return errorResponse;
  }

  const sp = request.nextUrl.searchParams;
  const rawLimit = sp.get("limit");
  const candidate = {
    type: sp.get("type") || undefined,
    categoryId: sp.get("categoryId") || undefined,
    startDate: sp.get("startDate") || undefined,
    endDate: sp.get("endDate") || undefined,
    q: sp.get("q") || undefined,
    limit: rawLimit ? Number(rawLimit) : undefined,
  };

  const parsed = transactionFilterSchema.safeParse(candidate);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Filter transaksi tidak valid.",
        fieldErrors: parsed.error.flatten().fieldErrors,
      },
      { status: 400 }
    );
  }

  try {
    const result = await listUserTransactions(user.id, parsed.data);
    return NextResponse.json(result);
  } catch (error) {
    if (error instanceof ServiceError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.status }
      );
    }
    return NextResponse.json(
      { error: "Gagal memuat daftar transaksi." },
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

  const parsed = transactionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Data transaksi belum valid.",
        fieldErrors: parsed.error.flatten().fieldErrors,
      },
      { status: 400 }
    );
  }

  try {
    const transaction = await createUserTransaction(user.id, parsed.data);
    return NextResponse.json({ transaction }, { status: 201 });
  } catch (error) {
    if (error instanceof ServiceError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.status }
      );
    }
    return NextResponse.json(
      { error: "Gagal menyimpan transaksi baru." },
      { status: 500 }
    );
  }
}

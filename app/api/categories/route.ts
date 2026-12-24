import { NextResponse, type NextRequest } from "next/server";
import {
  categorySchema,
  transactionTypeSchema,
} from "@/lib/validations/transaction";
import { requireAuthenticatedUser } from "@/server/auth/session";
import {
  createUserCategory,
  listUserCategories,
} from "@/server/services/categories";
import { ServiceError } from "@/server/services/errors";

export async function GET(request: NextRequest) {
  const { user, errorResponse } = await requireAuthenticatedUser();
  if (errorResponse) {
    return errorResponse;
  }

  const rawType = request.nextUrl.searchParams.get("type");
  let typeFilter: "income" | "expense" | undefined;
  if (rawType) {
    const parsedType = transactionTypeSchema.safeParse(rawType);
    if (!parsedType.success) {
      return NextResponse.json(
        { error: "Filter jenis kategori tidak valid." },
        { status: 400 }
      );
    }
    typeFilter = parsedType.data;
  }

  try {
    const categories = await listUserCategories(user.id, typeFilter);
    return NextResponse.json({ categories });
  } catch (error) {
    if (error instanceof ServiceError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.status }
      );
    }
    return NextResponse.json(
      { error: "Gagal memuat daftar kategori." },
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

  const parsed = categorySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Data kategori belum valid.",
        fieldErrors: parsed.error.flatten().fieldErrors,
      },
      { status: 400 }
    );
  }

  try {
    const category = await createUserCategory(user.id, parsed.data);
    return NextResponse.json({ category }, { status: 201 });
  } catch (error) {
    if (error instanceof ServiceError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.status }
      );
    }
    return NextResponse.json(
      { error: "Gagal menambahkan kategori." },
      { status: 500 }
    );
  }
}

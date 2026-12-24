import { NextResponse } from "next/server";
import { profileSchema } from "@/lib/validations/profile";
import { requireAuthenticatedUser } from "@/server/auth/session";
import {
  getOrCreateUserProfile,
  updateUserProfile,
} from "@/server/services/profile";

export async function GET() {
  const { user, errorResponse } = await requireAuthenticatedUser();
  if (errorResponse) {
    return errorResponse;
  }

  try {
    const profile = await getOrCreateUserProfile(user);
    return NextResponse.json({
      profile: {
        ...profile,
        email: user.email ?? "",
      },
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Gagal memuat profil.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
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

  const parsed = profileSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Data profil belum valid.",
        fieldErrors: parsed.error.flatten().fieldErrors,
      },
      { status: 400 }
    );
  }

  try {
    const profile = await updateUserProfile(user.id, parsed.data);
    return NextResponse.json({
      profile: {
        ...profile,
        email: user.email ?? "",
      },
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Gagal menyimpan profil.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

const pushMock = vi.fn();
const refreshMock = vi.fn();
let currentSearchParams = new URLSearchParams();

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: pushMock,
    refresh: refreshMock,
  }),
  useSearchParams: () => currentSearchParams,
  usePathname: () => "/masuk",
}));

import { LoginForm } from "@/components/auth/login-form";
import { RegisterForm } from "@/components/auth/register-form";
import { ProfileForm } from "@/components/profile/profile-form";

describe("LoginForm", () => {
  beforeEach(() => {
    pushMock.mockReset();
    refreshMock.mockReset();
    currentSearchParams = new URLSearchParams();
  });

  it("shows inline validation errors on empty submit", async () => {
    const user = userEvent.setup();
    render(<LoginForm />);

    await user.click(screen.getByRole("button", { name: "Masuk" }));

    expect(await screen.findByText("Email wajib diisi.")).toBeInTheDocument();
    expect(screen.getByText("Kata sandi wajib diisi.")).toBeInTheDocument();
  });

  it("preserves user input when email format is invalid", async () => {
    const user = userEvent.setup();
    render(<LoginForm />);

    const emailInput = screen.getByLabelText("Email");
    await user.type(emailInput, "salah-format");
    await user.click(screen.getByRole("button", { name: "Masuk" }));

    expect(
      await screen.findByText("Format email tidak valid.")
    ).toBeInTheDocument();
    expect(emailInput).toHaveValue("salah-format");
  });

  it("toggles password visibility via accessible button", async () => {
    const user = userEvent.setup();
    render(<LoginForm />);

    const passwordInput = screen.getByLabelText("Kata Sandi");
    expect(passwordInput).toHaveAttribute("type", "password");

    await user.click(
      screen.getByRole("button", { name: "Tampilkan kata sandi" })
    );
    expect(passwordInput).toHaveAttribute("type", "text");

    await user.click(
      screen.getByRole("button", { name: "Sembunyikan kata sandi" })
    );
    expect(passwordInput).toHaveAttribute("type", "password");
  });
});

describe("RegisterForm", () => {
  it("shows inline error for short password and mismatched confirmation", async () => {
    const user = userEvent.setup();
    render(<RegisterForm />);

    await user.type(screen.getByLabelText("Nama Tampilan"), "Dina Pratama");
    await user.type(screen.getByLabelText("Email"), "dina@kampus.ac.id");
    await user.type(screen.getByLabelText("Kata Sandi"), "12345");
    await user.type(screen.getByLabelText("Konfirmasi Kata Sandi"), "54321");

    await user.click(screen.getByRole("button", { name: "Buat Akun" }));

    expect(
      await screen.findByText("Kata sandi minimal 8 karakter.")
    ).toBeInTheDocument();
    expect(
      screen.getByText("Konfirmasi kata sandi tidak sama.")
    ).toBeInTheDocument();
  });
});

describe("ProfileForm", () => {
  beforeEach(() => {
    pushMock.mockReset();
    refreshMock.mockReset();
    vi.restoreAllMocks();
  });

  it("renders Rupiah preview and rejects negative allowance", async () => {
    const user = userEvent.setup();
    render(
      <ProfileForm
        mode="settings"
        initialName="Dina Pratama"
        initialAllowance={2500000}
      />
    );

    expect(screen.getByText("Pratinjau: Rp2.500.000")).toBeInTheDocument();

    const allowanceInput = screen.getByLabelText(
      "Uang Saku / Pemasukan Bulanan (Rp)"
    );
    await user.clear(allowanceInput);
    await user.type(allowanceInput, "-1000");
    await user.click(screen.getByRole("button", { name: "Simpan Perubahan" }));

    expect(
      await screen.findByText("Nominal uang saku tidak boleh negatif.")
    ).toBeInTheDocument();
  });

  it("submits valid profile changes via PATCH /api/profile and shows status", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(JSON.stringify({ profile: { id: "u1" } }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      })
    );

    const user = userEvent.setup();
    render(
      <ProfileForm
        mode="settings"
        initialName="Dina"
        initialAllowance={1500000}
      />
    );

    const nameInput = screen.getByLabelText("Nama Tampilan");
    await user.clear(nameInput);
    await user.type(nameInput, "Dina Pratama");
    await user.click(screen.getByRole("button", { name: "Simpan Perubahan" }));

    await waitFor(() => {
      expect(fetchSpy).toHaveBeenCalledWith(
        "/api/profile",
        expect.objectContaining({
          method: "PATCH",
        })
      );
    });

    expect(
      await screen.findByText("Profil keuangan berhasil disimpan.")
    ).toBeInTheDocument();
    expect(refreshMock).toHaveBeenCalled();
  });
});

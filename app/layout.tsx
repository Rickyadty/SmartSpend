import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import { MotionProvider } from "@/components/providers/motion-provider";
import "./globals.css";

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-plus-jakarta",
  display: "swap",
});

export const viewport: Viewport = {
  viewportFit: "cover",
};

export const metadata: Metadata = {
  title: "SmartSpend | Asisten Keuangan Mahasiswa",
  description:
    "Catat pemasukan dan pengeluaran, pantau budget kategori, dan susun rencana anggaran dengan persetujuan Anda.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id" className={`${plusJakartaSans.variable} h-full`}>
      <body className="min-h-full bg-[var(--bg)] font-sans text-[var(--text)] antialiased">
        <MotionProvider>{children}</MotionProvider>
      </body>
    </html>
  );
}

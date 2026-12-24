# SmartSpend

SmartSpend adalah aplikasi web pengelolaan keuangan pribadi untuk mahasiswa (MVP P0) dengan antarmuka berbahasa Indonesia, mata uang Rupiah (IDR), dan asisten AI berbasis tool allowlist yang selalu membutuhkan persetujuan pengguna sebelum mengubah budget.

SmartSpend adalah alat perencanaan anggaran dan edukasi. SmartSpend bukan bank, penyedia pembayaran, platform investasi, atau penasihat keuangan berlisensi.

## Fitur MVP (P0)

- **Autentikasi & Profil Keuangan (`/masuk`, `/daftar`, `/onboarding`, `/settings`)**: daftar, masuk, keluar, nama tampilan, dan patokan uang saku/pemasukan bulanan.
- **Transaksi & Kategori (`/transactions`)**: tambah, ubah, hapus (dengan dialog konfirmasi), filter bulan/jenis/kategori, serta pengelolaan kategori pemasukan dan pengeluaran milik pengguna.
- **Budget Kategori (`/budgets`)**: batas pengeluaran per kategori per periode, indikator pemakaian dengan ikon dan label status (`Aman`, `Hampir habis` >= 80%, `Terlewat` > 100%).
- **Dashboard Deterministik (`/dashboard`)**: pemasukan, pengeluaran, arus kas bersih (paling atas di ponsel), grafik pengeluaran per kategori beserta ringkasan teks, progress budget, dan 5 transaksi terbaru. Dihitung langsung dari database tanpa memanggil LLM.
- **SmartSpend AI & Persetujuan Proposal (`/assistant`, `/approvals`)**: analisis data lewat tool allowlist, pembuatan proposal budget berstatus `pending`, tombol **Setujui / Tolak / Minta Revisi**, pengecekan proposal usang, eksekusi atomik idempoten, dan audit timestamp.
- **Ketahanan tanpa AI**: jika penyedia AI sedang tidak tersedia, pencatatan transaksi, pengelolaan kategori, budget, dan dashboard tetap berjalan penuh.

## Stack Teknologi

- **Framework**: Next.js 16 (App Router, `cacheComponents`, `partialPrefetching`, `proxy.ts`) + TypeScript
- **UI**: React 19, Tailwind CSS v4 (Soft UI aksesibel, aksen navy `#0A1F4D`, Plus Jakarta Sans), Recharts, Lucide Icons
- **Validasi & Form**: React Hook Form + Zod v4
- **Database & Auth**: Supabase PostgreSQL + Supabase Auth + Row Level Security (RLS)
- **AI Provider**: Google Gemini REST API (`gemini-3.5-flash-lite`, fallback otomatis 404) dengan tool/function calling
- **Testing**: Vitest + Testing Library

## Keamanan & Tool Allowlist Agent

Identitas pengguna (`user_id`) selalu diambil dari sesi terverifikasi di server dan tidak pernah diterima dari argumen model. Semua perhitungan uang memakai aritmatika integer sen di backend dan tipe `NUMERIC(15,2)` di PostgreSQL.

| Tool | Tujuan | Akses |
|---|---|---|
| `get_transactions` | Membaca transaksi milik pengguna dalam rentang tanggal | Read |
| `get_budget_summary` | Membaca kategori pengeluaran, batas budget, dan pemakaian | Read |
| `analyze_expenses` | Menghitung total, arus kas bersih, dan distribusi kategori secara deterministik | Read/Compute |
| `calculate_savings_capacity` | Menghitung kapasitas tabungan aman (70% dari surplus) dan asumsi | Compute |
| `propose_budget` | Menyimpan proposal perubahan budget berstatus `pending` | Draft proposal |
| `apply_budget` | Diblokir dari panggilan langsung model; eksekusi hanya via tombol **Setujui** dan RPC atomik `approve_and_apply_budget_action` | Approval required |

## Setup Lokal

### 1. Prasyarat
- Node.js 20+ dan npm
- Proyek Supabase (Auth Email aktif)
- Google Gemini API Key (untuk fitur SmartSpend AI)

### 2. Instalasi & Environment Variable

```bash
npm install
cp .env.example .env.local
```

Isi `.env.local`:

| Variabel | Scope | Keterangan |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Publik | URL proyek Supabase |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Publik | Anon / Publishable key Supabase |
| `SUPABASE_SERVICE_ROLE_KEY` | Server-only | Opsional (jangan diberi awalan `NEXT_PUBLIC_`) |
| `GEMINI_API_KEY` | Server-only | API key Gemini (dikirim via header `x-goog-api-key`) |
| `GEMINI_MODEL` | Server-only | Default `gemini-3.5-flash-lite` |

### 3. Migrasi Database & RLS
1. Buka **Supabase Dashboard -> SQL Editor**.
2. Jalankan isi file `supabase/migrations/20261224000001_initial_schema.sql`.
3. (Opsional, disarankan) Jalankan `supabase/tests/verify_rls_two_users.sql` untuk memverifikasi isolasi RLS dua pengguna, idempotensi eksekusi, dan penolakan proposal `rejected`. Script berjalan dalam `BEGIN ... ROLLBACK` sehingga tidak meninggalkan data sisa.

### 4. Jalankan Aplikasi

```bash
npm run dev
```

Cek `http://localhost:3000/api/health` dan pastikan `"supabaseConfigured": true`.

## Pengujian

```bash
npm run typecheck   # Pemeriksaan tipe TypeScript
npm run lint        # Pemeriksaan ESLint
npm test            # Seluruh unit, keamanan, kontras WCAG, dan UI test (Vitest)
npm run build       # Build produksi Next.js 16
```

## Panduan Deploy (Vercel + Supabase)

1. Push repositori ke GitHub (pastikan `.env.local` tidak ikut ter-commit).
2. Buat proyek baru di **Vercel** dan hubungkan repositori.
3. Tambahkan environment variables produksi di **Project Settings -> Environment Variables**:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `GEMINI_API_KEY`
   - `GEMINI_MODEL=gemini-3.5-flash-lite`
   - *(Opsional)* `SUPABASE_SERVICE_ROLE_KEY`
4. Di **Supabase Dashboard -> Authentication -> URL Configuration**:
   - Set **Site URL** ke URL produksi Vercel (`https://nama-app.vercel.app`).
   - Tambahkan **Redirect URLs**: `https://nama-app.vercel.app/auth/callback`.
5. Jalankan migrasi `supabase/migrations/20261224000001_initial_schema.sql` dan verifikasi `supabase/tests/verify_rls_two_users.sql` pada database produksi (atau staging).
6. Setelah deploy selesai, uji:
   - `GET /api/health` mengembalikan `supabaseConfigured: true`.
   - Daftar, masuk, onboarding profil, dan keluar.
   - Tambah/ubah/hapus transaksi dan cek total di `/dashboard`.
   - Kirim instruksi di `/assistant`, pastikan proposal berstatus `Menunggu persetujuan`, lalu uji **Setujui** dan **Tolak**.

## Skenario Demo Utama

1. Masuk sebagai mahasiswa.
2. Tunjukkan ringkasan pemasukan, pengeluaran, dan arus kas bersih di `/dashboard`.
3. Buka `/transactions` dan `/budgets`.
4. Di `/assistant`, kirim: *"Analisis pengeluaran saya bulan ini dan buatkan rencana anggaran bulan depan agar saya bisa menabung."*
5. Tunjukkan **Langkah Agent** aktual (pengambilan transaksi, analisis, perhitungan kapasitas tabungan, penyusunan proposal).
6. Tunjukkan kartu proposal dengan tabel **Saat Ini -> Usulan -> Selisih** berstatus **Menunggu persetujuan**.
7. Pastikan budget di `/budgets` belum berubah.
8. Klik **Setujui** (atau **Tolak** / **Minta Revisi**).
9. Bila disetujui, tampilkan perubahan batas budget terbaru di `/budgets`.
10. Tunjukkan riwayat status dan timestamp di `/approvals`.

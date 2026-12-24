# 💸 SmartSpend

**Kelola uang saku dengan lebih cerdas, tanpa ribet.**

SmartSpend adalah aplikasi web yang membantu mahasiswa mencatat pemasukan dan pengeluaran, mengatur batas belanja, serta merencanakan tabungan dengan bantuan AI. Semua menggunakan bahasa Indonesia dan mata uang Rupiah.

## Kenapa SmartSpend?

Pernah merasa uang saku cepat habis, tetapi tidak tahu digunakan untuk apa? SmartSpend membantu kamu melihat kebiasaan belanja dan menentukan pengeluaran mana yang perlu dikurangi.

## Fitur utama

| Fitur | Manfaat |
| --- | --- |
| 📝 Pencatatan transaksi | Catat uang masuk dan keluar, misalnya uang saku, makan, atau transportasi. |
| 📊 Dashboard keuangan | Lihat total pemasukan, pengeluaran, sisa uang, dan grafik pengeluaran. |
| 🎯 Batas anggaran | Tentukan batas belanja untuk setiap kategori. |
| 🤖 Asisten AI | Analisis pengeluaran dan minta saran untuk menabung. |
| 🔐 Akun pribadi | Masuk dan kelola data keuangan milikmu sendiri. |

Status anggaran:
- 🟢 **Aman:** penggunaan di bawah 80%.
- 🟡 **Hampir habis:** penggunaan minimal 80%.
- 🔴 **Melewati batas:** penggunaan lebih dari 100%.

## Cara menggunakan SmartSpend

1. **Daftar atau masuk** ke akun.
2. **Isi profil keuangan**, seperti uang saku bulanan.
3. **Catat transaksi** setiap kali menerima atau mengeluarkan uang.
4. **Atur anggaran**, misalnya Rp500.000 per bulan untuk makan.
5. **Pantau dashboard** untuk mengetahui kondisi keuanganmu.
6. **Gunakan AI** jika membutuhkan saran pengelolaan uang.

### Contoh penggunaan AI

Kamu bisa mengetik:

> Analisis pengeluaran saya bulan ini dan bantu saya membuat anggaran bulan depan agar bisa menabung.

AI akan menganalisis data dan mengusulkan perubahan anggaran. **AI tidak dapat langsung mengubah anggaran tanpa persetujuanmu.** Kamu bisa menyetujui, menolak, atau meminta revisi. Fitur pencatatan dan dashboard tetap dapat digunakan ketika AI tidak tersedia.

## Menjalankan proyek di laptop

Bagian ini ditujukan untuk pengembang yang ingin menjalankan aplikasi secara lokal.

### Persiapan

- Node.js 20 atau lebih baru
- npm
- Proyek Supabase
- API key Google Gemini (untuk fitur AI)

### Instalasi

```bash
git clone https://github.com/Rickyadty/SmartSpend.git
cd SmartSpend
npm install
cp .env.example .env.local
```

Isi file `.env.local`:

```env
NEXT_PUBLIC_SUPABASE_URL=URL_SUPABASE
NEXT_PUBLIC_SUPABASE_ANON_KEY=KEY_SUPABASE
GEMINI_API_KEY=API_KEY_GEMINI
GEMINI_MODEL=gemini-3.5-flash-lite
```

Jalankan migrasi `supabase/migrations/20261224000001_initial_schema.sql` melalui SQL Editor di Supabase, kemudian jalankan:

```bash
npm run dev
```

Buka `http://localhost:3000` di browser.

> Jangan membagikan atau mengunggah file `.env.local` ke GitHub karena berisi kredensial pribadi.

## Teknologi yang digunakan

- **Next.js, React, dan TypeScript** — membangun aplikasi web.
- **Tailwind CSS** — mengatur tampilan aplikasi.
- **Supabase** — menyimpan data dan mengelola akun pengguna.
- **Google Gemini** — menjalankan fitur asisten AI.

---

SmartSpend adalah alat bantu perencanaan anggaran dan edukasi keuangan, bukan bank, layanan pembayaran, atau penasihat keuangan berlisensi.

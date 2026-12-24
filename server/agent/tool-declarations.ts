import "server-only";

export interface GeminiFunctionDeclaration {
  name: string;
  description: string;
  parameters: Record<string, unknown>;
}

/**
 * Deklarasi tool allowlist yang dikirim ke Gemini API.
 * `user_id` tidak pernah ada di parameter karena selalu diinjeksi server.
 * `apply_budget` sengaja tidak dibuka untuk dipanggil otomatis oleh model.
 */
export const GEMINI_FUNCTION_DECLARATIONS: GeminiFunctionDeclaration[] = [
  {
    name: "get_transactions",
    description:
      "Mengambil daftar transaksi milik pengguna pada rentang tanggal tertentu beserta ringkasan deterministik dari server.",
    parameters: {
      type: "OBJECT",
      properties: {
        start_date: {
          type: "STRING",
          description: "Tanggal awal dalam format YYYY-MM-DD.",
        },
        end_date: {
          type: "STRING",
          description: "Tanggal akhir dalam format YYYY-MM-DD.",
        },
        type: {
          type: "STRING",
          enum: ["income", "expense"],
          description: "Filter opsional jenis transaksi.",
        },
        category_name: {
          type: "STRING",
          description: "Filter opsional nama kategori.",
        },
        limit: {
          type: "INTEGER",
          description: "Maksimal jumlah catatan transaksi (1-100).",
        },
      },
      required: ["start_date", "end_date"],
    },
  },
  {
    name: "get_budget_summary",
    description:
      "Mengambil daftar kategori pengeluaran milik pengguna (beserta category_id asli), batas budget, pemakaian, sisa, dan status pada satu bulan.",
    parameters: {
      type: "OBJECT",
      properties: {
        period: {
          type: "STRING",
          description: "Bulan periode dalam format YYYY-MM.",
        },
      },
      required: ["period"],
    },
  },
  {
    name: "analyze_expenses",
    description:
      "Menjalankan analisis pengeluaran deterministik untuk satu bulan: total pemasukan, pengeluaran, arus kas bersih, distribusi per kategori, dan daftar category_id pengeluaran.",
    parameters: {
      type: "OBJECT",
      properties: {
        period: {
          type: "STRING",
          description: "Bulan periode dalam format YYYY-MM.",
        },
      },
      required: ["period"],
    },
  },
  {
    name: "calculate_savings_capacity",
    description:
      "Menghitung kapasitas tabungan aman dan kelayakan target tabungan menggunakan aturan backend deterministik.",
    parameters: {
      type: "OBJECT",
      properties: {
        period: {
          type: "STRING",
          description: "Bulan periode dalam format YYYY-MM.",
        },
        target_savings: {
          type: "NUMBER",
          description: "Target nominal tabungan opsional dalam Rupiah (> 0).",
        },
      },
      required: ["period"],
    },
  },
  {
    name: "propose_budget",
    description:
      "Menyimpan proposal perubahan budget sebagai status pending (BELUM diterapkan). Wajib memakai category_id asli dari get_budget_summary atau analyze_expenses.",
    parameters: {
      type: "OBJECT",
      properties: {
        period_start: {
          type: "STRING",
          description: "Tanggal mulai periode budget YYYY-MM-DD.",
        },
        period_end: {
          type: "STRING",
          description: "Tanggal selesai periode budget YYYY-MM-DD.",
        },
        summary: {
          type: "STRING",
          description: "Penjelasan ringkas alasan proposal dalam Bahasa Indonesia.",
        },
        assumptions: {
          type: "ARRAY",
          items: { type: "STRING" },
          description: "Daftar asumsi perhitungan yang digunakan (opsional).",
        },
        items: {
          type: "ARRAY",
          description: "Daftar batas budget kategori yang diusulkan.",
          items: {
            type: "OBJECT",
            properties: {
              category_id: {
                type: "STRING",
                description: "UUID kategori pengeluaran milik pengguna.",
              },
              proposed_limit: {
                type: "NUMBER",
                description: "Batas budget usulan dalam Rupiah (> 0).",
              },
              reason: {
                type: "STRING",
                description: "Alasan singkat untuk kategori ini (opsional).",
              },
            },
            required: ["category_id", "proposed_limit"],
          },
        },
      },
      required: ["period_start", "period_end", "summary", "items"],
    },
  },
];

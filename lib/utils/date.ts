const MONTH_SHORT_ID = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "Mei",
  "Jun",
  "Jul",
  "Agu",
  "Sep",
  "Okt",
  "Nov",
  "Des",
] as const;

const MONTH_LONG_ID = [
  "Januari",
  "Februari",
  "Maret",
  "April",
  "Mei",
  "Juni",
  "Juli",
  "Agustus",
  "September",
  "Oktober",
  "November",
  "Desember",
] as const;

function pad2(value: number): string {
  return String(value).padStart(2, "0");
}

/**
 * Mengembalikan tanggal hari ini sesuai waktu lokal dalam format YYYY-MM-DD.
 */
export function getTodayIsoDate(now = new Date()): string {
  return `${now.getFullYear()}-${pad2(now.getMonth() + 1)}-${pad2(
    now.getDate()
  )}`;
}

/**
 * Mengembalikan bulan berjalan sesuai waktu lokal dalam format YYYY-MM.
 */
export function getCurrentMonthValue(now = new Date()): string {
  return `${now.getFullYear()}-${pad2(now.getMonth() + 1)}`;
}

/**
 * Memeriksa apakah string YYYY-MM-DD merupakan tanggal kalender yang valid.
 */
export function isValidIsoDate(value: string): boolean {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) {
    return false;
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31) {
    return false;
  }
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

/**
 * Menghitung rentang tanggal awal dan akhir untuk nilai bulan YYYY-MM
 * termasuk tahun kabisat.
 */
export function getMonthDateRange(
  monthValue: string
): { startDate: string; endDate: string } | null {
  const match = /^(\d{4})-(\d{2})$/.exec(monthValue.trim());
  if (!match) {
    return null;
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  if (!Number.isInteger(year) || year < 1900 || year > 2100) {
    return null;
  }
  if (!Number.isInteger(month) || month < 1 || month > 12) {
    return null;
  }

  const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate();
  return {
    startDate: `${year}-${pad2(month)}-01`,
    endDate: `${year}-${pad2(month)}-${pad2(lastDay)}`,
  };
}

/**
 * Memformat YYYY-MM-DD menjadi "24 Des 2026" tanpa pergeseran zona waktu.
 */
export function formatTanggalIndonesia(isoDate: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate);
  if (!match) {
    return isoDate;
  }
  const year = Number(match[1]);
  const monthIndex = Number(match[2]) - 1;
  const day = Number(match[3]);
  const monthName = MONTH_SHORT_ID[monthIndex];
  if (!monthName) {
    return isoDate;
  }
  return `${day} ${monthName} ${year}`;
}

/**
 * Memformat YYYY-MM menjadi "Desember 2026" tanpa pergeseran zona waktu.
 */
export function formatBulanIndonesia(monthValue: string): string {
  const match = /^(\d{4})-(\d{2})$/.exec(monthValue);
  if (!match) {
    return monthValue;
  }
  const year = Number(match[1]);
  const monthIndex = Number(match[2]) - 1;
  const monthName = MONTH_LONG_ID[monthIndex];
  if (!monthName) {
    return monthValue;
  }
  return `${monthName} ${year}`;
}

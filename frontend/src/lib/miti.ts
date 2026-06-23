/**
 * Nepali Bikram Sambat (Miti) Date Utility
 * =========================================
 * Pure conversion & formatting — no React dependency.
 * Reference epoch: BS 2000-01-01 (Baisakh 1) = AD 1943-04-14
 */

// ─── Month & Day Names ────────────────────────────────────────────────

const BS_MONTH_NAMES = [
  'Baisakh', 'Jestha', 'Ashadh', 'Shrawan', 'Bhadra', 'Ashwin',
  'Kartik', 'Mangsir', 'Poush', 'Magh', 'Falgun', 'Chaitra',
] as const;

const BS_DAY_NAMES = [
  'Aaitabar', 'Sombar', 'Mangalbar', 'Budhabar', 'Bihibar', 'Sukrabar', 'Sanibar',
] as const;

// ─── Calendar Data ────────────────────────────────────────────────────
// Index 0 → Baisakh, 11 → Chaitra.  Covers BS 2000 – 2099.
// Source: well-known Nepali calendar reference tables.

const BS_DATA: Record<number, readonly number[]> = {
  2000: [30, 32, 31, 32, 31, 30, 30, 30, 29, 30, 29, 31],
  2001: [31, 31, 32, 31, 31, 31, 30, 29, 30, 29, 30, 30],
  2002: [31, 31, 32, 32, 31, 30, 30, 29, 30, 29, 30, 30],
  2003: [31, 32, 31, 32, 31, 30, 30, 30, 29, 29, 30, 31],
  2004: [30, 32, 31, 32, 31, 30, 30, 30, 29, 30, 29, 31],
  2005: [31, 31, 32, 31, 31, 31, 30, 29, 30, 29, 30, 30],
  2006: [31, 31, 32, 32, 31, 30, 30, 29, 30, 29, 30, 30],
  2007: [31, 32, 31, 32, 31, 30, 30, 30, 29, 29, 30, 31],
  2008: [31, 31, 31, 32, 31, 31, 29, 30, 30, 29, 29, 31],
  2009: [31, 31, 32, 31, 31, 31, 30, 29, 30, 29, 30, 30],
  2010: [31, 31, 32, 32, 31, 30, 30, 29, 30, 29, 30, 30],
  2011: [31, 32, 31, 32, 31, 30, 30, 30, 29, 29, 30, 31],
  2012: [31, 31, 31, 32, 31, 31, 29, 30, 30, 29, 30, 30],
  2013: [31, 31, 32, 31, 31, 31, 30, 29, 30, 29, 30, 30],
  2014: [31, 31, 32, 32, 31, 30, 30, 29, 30, 29, 30, 30],
  2015: [31, 32, 31, 32, 31, 30, 30, 30, 29, 29, 30, 31],
  2016: [31, 31, 31, 32, 31, 31, 29, 30, 30, 29, 30, 30],
  2017: [31, 31, 32, 31, 31, 31, 30, 29, 30, 29, 30, 30],
  2018: [31, 32, 31, 32, 31, 30, 30, 29, 30, 29, 30, 30],
  2019: [31, 32, 31, 32, 31, 30, 30, 30, 29, 30, 29, 31],
  2020: [31, 31, 31, 32, 31, 31, 30, 29, 30, 29, 30, 30],
  2021: [31, 31, 32, 31, 31, 31, 30, 29, 30, 29, 30, 30],
  2022: [31, 32, 31, 32, 31, 30, 30, 30, 29, 29, 30, 30],
  2023: [31, 32, 31, 32, 31, 30, 30, 30, 29, 30, 29, 31],
  2024: [31, 31, 31, 32, 31, 31, 30, 29, 30, 29, 30, 30],
  2025: [31, 31, 32, 31, 31, 31, 30, 29, 30, 29, 30, 30],
  2026: [31, 32, 31, 32, 31, 30, 30, 30, 29, 29, 30, 31],
  2027: [30, 32, 31, 32, 31, 30, 30, 30, 29, 30, 29, 31],
  2028: [31, 31, 32, 31, 31, 31, 30, 29, 30, 29, 30, 30],
  2029: [31, 31, 32, 31, 32, 30, 30, 29, 30, 29, 30, 30],
  2030: [31, 32, 31, 32, 31, 30, 30, 30, 29, 29, 30, 31],
  2031: [30, 32, 31, 32, 31, 30, 30, 30, 29, 30, 29, 31],
  2032: [31, 31, 32, 31, 31, 31, 30, 29, 30, 29, 30, 30],
  2033: [31, 31, 32, 32, 31, 30, 30, 29, 30, 29, 30, 30],
  2034: [31, 32, 31, 32, 31, 30, 30, 30, 29, 29, 30, 31],
  2035: [30, 32, 31, 32, 31, 31, 29, 30, 30, 29, 29, 31],
  2036: [31, 31, 32, 31, 31, 31, 30, 29, 30, 29, 30, 30],
  2037: [31, 31, 32, 32, 31, 30, 30, 29, 30, 29, 30, 30],
  2038: [31, 32, 31, 32, 31, 30, 30, 30, 29, 29, 30, 31],
  2039: [31, 31, 31, 32, 31, 31, 29, 30, 30, 29, 30, 30],
  2040: [31, 31, 32, 31, 31, 31, 30, 29, 30, 29, 30, 30],
  2041: [31, 31, 32, 32, 31, 30, 30, 29, 30, 29, 30, 30],
  2042: [31, 32, 31, 32, 31, 30, 30, 30, 29, 29, 30, 31],
  2043: [31, 31, 31, 32, 31, 31, 29, 30, 30, 29, 30, 30],
  2044: [31, 31, 32, 31, 31, 31, 30, 29, 30, 29, 30, 30],
  2045: [31, 32, 31, 32, 31, 30, 30, 29, 30, 29, 30, 30],
  2046: [31, 32, 31, 32, 31, 30, 30, 30, 29, 29, 30, 31],
  2047: [31, 31, 31, 32, 31, 31, 30, 29, 30, 29, 30, 30],
  2048: [31, 31, 32, 31, 31, 31, 30, 29, 30, 29, 30, 30],
  2049: [31, 32, 31, 32, 31, 30, 30, 30, 29, 29, 30, 30],
  2050: [31, 32, 31, 32, 31, 30, 30, 30, 29, 30, 29, 31],
  2051: [31, 31, 31, 32, 31, 31, 30, 29, 30, 29, 30, 30],
  2052: [31, 31, 32, 31, 31, 31, 30, 29, 30, 29, 30, 30],
  2053: [31, 32, 31, 32, 31, 30, 30, 30, 29, 29, 30, 30],
  2054: [31, 32, 31, 32, 31, 30, 30, 30, 29, 30, 29, 31],
  2055: [31, 31, 32, 31, 31, 31, 30, 29, 30, 29, 30, 30],
  2056: [31, 31, 32, 31, 32, 30, 30, 29, 30, 29, 30, 30],
  2057: [31, 32, 31, 32, 31, 30, 30, 30, 29, 29, 30, 31],
  2058: [30, 32, 31, 32, 31, 30, 30, 30, 29, 30, 29, 31],
  2059: [31, 31, 32, 31, 31, 31, 30, 29, 30, 29, 30, 30],
  2060: [31, 31, 32, 32, 31, 30, 30, 29, 30, 29, 30, 30],
  2061: [31, 32, 31, 32, 31, 30, 30, 30, 29, 29, 30, 31],
  2062: [30, 32, 31, 32, 31, 30, 30, 30, 29, 30, 29, 31],
  2063: [31, 31, 32, 31, 31, 31, 30, 29, 30, 29, 30, 30],
  2064: [31, 31, 32, 32, 31, 30, 30, 29, 30, 29, 30, 30],
  2065: [31, 32, 31, 32, 31, 30, 30, 30, 29, 29, 30, 31],
  2066: [30, 32, 31, 32, 31, 31, 29, 30, 30, 29, 29, 31],
  2067: [31, 31, 32, 31, 31, 31, 30, 29, 30, 29, 30, 30],
  2068: [31, 31, 32, 32, 31, 30, 30, 29, 30, 29, 30, 30],
  2069: [31, 32, 31, 32, 31, 30, 30, 30, 29, 29, 30, 31],
  2070: [31, 31, 31, 32, 31, 31, 29, 30, 30, 29, 30, 30],
  2071: [31, 31, 32, 31, 31, 31, 30, 29, 30, 29, 30, 30],
  2072: [31, 31, 32, 32, 31, 30, 30, 29, 30, 29, 30, 30],
  2073: [31, 32, 31, 32, 31, 30, 30, 30, 29, 29, 30, 31],
  2074: [31, 31, 31, 32, 31, 31, 29, 30, 30, 29, 30, 30],
  2075: [31, 31, 32, 31, 31, 31, 30, 29, 30, 29, 30, 30],
  2076: [31, 32, 31, 32, 31, 30, 30, 29, 30, 29, 30, 30],
  2077: [31, 32, 31, 32, 31, 30, 30, 30, 29, 29, 30, 31],
  2078: [31, 31, 31, 32, 31, 31, 30, 29, 30, 29, 30, 30],
  2079: [31, 31, 32, 31, 31, 31, 30, 29, 30, 29, 30, 30],
  2080: [31, 32, 31, 32, 31, 30, 30, 30, 29, 29, 30, 30],
  2081: [31, 32, 31, 32, 31, 30, 30, 30, 29, 30, 29, 31],
  2082: [31, 31, 32, 31, 31, 31, 30, 29, 30, 29, 30, 30],
  2083: [31, 31, 32, 31, 31, 31, 30, 29, 30, 29, 30, 30],
  2084: [31, 32, 31, 32, 31, 30, 30, 30, 29, 29, 30, 31],
  2085: [30, 32, 31, 32, 31, 30, 30, 30, 29, 30, 29, 31],
  2086: [31, 31, 32, 31, 31, 31, 30, 29, 30, 29, 30, 30],
  2087: [31, 31, 32, 32, 31, 30, 30, 29, 30, 29, 30, 30],
  2088: [31, 32, 31, 32, 31, 30, 30, 30, 29, 29, 30, 31],
  2089: [30, 32, 31, 32, 31, 30, 30, 30, 29, 30, 29, 31],
  2090: [31, 31, 32, 31, 31, 31, 30, 29, 30, 29, 30, 30],
  2091: [31, 31, 32, 32, 31, 30, 30, 29, 30, 29, 30, 30],
  2092: [31, 32, 31, 32, 31, 30, 30, 30, 29, 29, 30, 31],
  2093: [30, 32, 31, 32, 31, 31, 29, 30, 30, 29, 29, 31],
  2094: [31, 31, 32, 31, 31, 31, 30, 29, 30, 29, 30, 30],
  2095: [31, 31, 32, 32, 31, 30, 30, 29, 30, 29, 30, 30],
  2096: [31, 32, 31, 32, 31, 30, 30, 30, 29, 29, 30, 31],
  2097: [30, 32, 31, 32, 31, 31, 29, 30, 30, 29, 30, 30],
  2098: [31, 31, 32, 31, 31, 31, 30, 29, 30, 29, 30, 30],
  2099: [31, 31, 32, 32, 31, 30, 30, 29, 30, 29, 30, 30],
};

// ─── Reference Epoch ──────────────────────────────────────────────────
// BS 2000-01-01 (Baisakh 1) = AD 1943-04-14
const REF_BS_YEAR = 2000;
const REF_BS_MONTH = 1;
const REF_BS_DAY = 1;
const REF_AD = new Date(1943, 3, 14); // month is 0-indexed

// ─── Internal Helpers ─────────────────────────────────────────────────

function _monthDays(bsYear: number): readonly number[] {
  const data = BS_DATA[bsYear];
  if (data) return data;
  const closest = Object.keys(BS_DATA)
    .map(Number)
    .find((y) => Math.abs(y - bsYear) <= 5);
  return BS_DATA[closest ?? 2080]!;
}

function _totalBsDaysUpToYear(bsYear: number): number {
  let total = 0;
  const start = Math.min(bsYear, REF_BS_YEAR);
  const end = Math.max(bsYear, REF_BS_YEAR);
  for (let y = start; y < end; y++) {
    const days = _monthDays(y).reduce((a, b) => a + b, 0);
    total += days;
  }
  return bsYear >= REF_BS_YEAR ? total : -total;
}

function _toAdDate(bsYear: number, bsMonth: number, bsDay: number): Date {
  let totalDays = 0;
  const months = _monthDays(bsYear);
  for (let m = 0; m < bsMonth - 1; m++) {
    totalDays += months[m];
  }
  totalDays += bsDay - 1;
  const offset = _totalBsDaysUpToYear(bsYear);
  const adMs = REF_AD.getTime() + (offset + totalDays) * 86400000;
  return new Date(adMs);
}

function _pad(n: number): string {
  return String(n).padStart(2, '0');
}

// ─── Exported API ─────────────────────────────────────────────────────

/** Convert Bikram Sambat to AD (Gregorian) date string `YYYY-MM-DD`. */
export function bsToAd(bsYear: number, bsMonth: number, bsDay: number): string {
  const d = _toAdDate(bsYear, bsMonth, bsDay);
  return `${d.getFullYear()}-${_pad(d.getMonth() + 1)}-${_pad(d.getDate())}`;
}

/** Convert AD date string to Bikram Sambat details. */
export function adToBs(
  adDate: string,
): { year: number; month: number; day: number; monthName: string; dayName: string } {
  const target = new Date(adDate);
  const targetMs = target.getTime();
  const diffMs = targetMs - REF_AD.getTime();
  let totalDays = Math.floor(diffMs / 86400000);

  let year = REF_BS_YEAR;
  while (true) {
    const annual = _monthDays(year).reduce((a, b) => a + b, 0);
    if (totalDays < annual) break;
    totalDays -= annual;
    year++;
  }

  const months = _monthDays(year);
  let month = 1;
  for (const daysInMonth of months) {
    if (totalDays < daysInMonth) break;
    totalDays -= daysInMonth;
    month++;
  }

  const day = totalDays + 1;
  return {
    year,
    month,
    day,
    monthName: getBSMonthName(month),
    dayName: getBSDayName(target.getDay()),
  };
}

/** Format as "BS 2081-Chaitra-15". */
export function formatBS(bsDate: { year: number; month: number; day: number }): string {
  const monthName = getBSMonthName(bsDate.month);
  return `BS ${bsDate.year}-${monthName}-${bsDate.day}`;
}

/** Get current date in BS. */
export function getCurrentBS(): { year: number; month: number; day: number; monthName: string } {
  const today = new Date();
  const bs = adToBs(today.toISOString().slice(0, 10));
  return { year: bs.year, month: bs.month, day: bs.day, monthName: bs.monthName };
}

/** Get Nepali month name (1 → Baisakh … 12 → Chaitra). */
export function getBSMonthName(month: number): string {
  return BS_MONTH_NAMES[month - 1] ?? '';
}

/** Get Nepali day name (0 → Aaitabar … 6 → Sanibar). */
export function getBSDayName(day: number): string {
  return BS_DAY_NAMES[day] ?? '';
}

// ─── IRD Fiscal Year Utilities ────────────────────────────────────────

const FISCAL_YEAR_RE = /^(\d{4})\/(\d{2})$/;

/**
 * Determine fiscal year for a given BS date.
 * Nepal fiscal year starts on BS Chaitra 32 / AD Apr 15.
 * If month > 3 (Chaitra) or (month === 3 and day >= 32) → next FY.
 * Otherwise → current FY.
 */
function _bsFiscalYear(bsYear: number, bsMonth: number, bsDay: number): string {
  const isNewFy = bsMonth > 3 || (bsMonth === 3 && bsDay >= 32);
  const fyStart = isNewFy ? bsYear : bsYear - 1;
  const fyEndShort = String((fyStart + 1) % 100).padStart(2, '0');
  return `${fyStart}/${fyEndShort}`;
}

/** Return current Nepal fiscal year e.g. "2081/82". */
export function getCurrentFiscalYear(): string {
  const bs = getCurrentBS();
  return _bsFiscalYear(bs.year, bs.month, bs.day);
}

/** Get the number of days in a given BS year/month (1-indexed month). */
export function getDaysInBSMonth(bsYear: number, bsMonth: number): number {
  const months = _monthDays(bsYear);
  return months[bsMonth - 1] ?? 30;
}

/** Get fiscal year range with BS and AD start/end dates. */
export function getFiscalYearRange(
  fiscalYear: string,
): { startBs: string; endBs: string; startAd: string; endAd: string } {
  const m = fiscalYear.match(FISCAL_YEAR_RE);
  if (!m) throw new Error(`Invalid fiscal year format: "${fiscalYear}" (expected e.g. "2081/82")`);
  const startYear = Number(m[1]);
  const endYear = Number(`20${m[2]}`);

  // FY starts on Chaitra 32 of startYear
  const startBs = `${startYear}-03-32`;
  const endBs = `${endYear}-03-31`; // Chaitra 31 of endYear

  const startAd = bsToAd(startYear, 3, 32);
  const endAd = bsToAd(endYear, 3, 31);

  return { startBs, endBs, startAd, endAd };
}

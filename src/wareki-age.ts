export type EraKey = "reiwa" | "heisei" | "showa" | "taisho";

export interface EraDefinition {
  key: EraKey;
  label: string;
  offset: number;
  minYear: number;
  maxYear: number;
  startYmd: number;
  endYmd: number;
  rangeNote: string;
}

export const ERA_DEFS: readonly EraDefinition[] = [
  {
    key: "reiwa",
    label: "令和",
    offset: 2018,
    minYear: 1,
    maxYear: 99,
    startYmd: 20190501,
    endYmd: 21171231,
    rangeNote: "2019年5月1日〜2117年12月31日（令和99年）",
  },
  {
    key: "heisei",
    label: "平成",
    offset: 1988,
    minYear: 1,
    maxYear: 31,
    startYmd: 19890108,
    endYmd: 20190430,
    rangeNote: "1989年1月8日〜2019年4月30日",
  },
  {
    key: "showa",
    label: "昭和",
    offset: 1925,
    minYear: 1,
    maxYear: 64,
    startYmd: 19261225,
    endYmd: 19890107,
    rangeNote: "1926年12月25日〜1989年1月7日",
  },
  {
    key: "taisho",
    label: "大正",
    offset: 1911,
    minYear: 1,
    maxYear: 15,
    startYmd: 19120730,
    endYmd: 19261224,
    rangeNote: "1912年7月30日〜1926年12月24日",
  },
] as const;

export function getDaysInMonth(year: number, month: number): number {
  const d = new Date(0);
  d.setFullYear(year, month, 0);
  d.setHours(0, 0, 0, 0);
  return d.getDate();
}

export function parseIsoDate(str: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(str);
  if (!m) return null;
  const y = Number(m[1]);
  const mo = Number(m[2]);
  const da = Number(m[3]);
  const d = new Date(0);
  d.setFullYear(y, mo - 1, da);
  d.setHours(0, 0, 0, 0);
  if (d.getFullYear() !== y || d.getMonth() !== mo - 1 || d.getDate() !== da) {
    return null;
  }
  return d;
}

function toUtcMidnightMs(d: Date): number {
  const utc = new Date(0);
  utc.setUTCFullYear(d.getFullYear(), d.getMonth(), d.getDate());
  utc.setUTCHours(0, 0, 0, 0);
  return utc.getTime();
}

function isValidYmd(y: number, m: number, d: number): boolean {
  if (!Number.isInteger(y) || !Number.isInteger(m) || !Number.isInteger(d)) {
    return false;
  }
  if (m < 1 || m > 12) return false;
  const maxDay = getDaysInMonth(y, m);
  return d >= 1 && d <= maxDay;
}

/**
 * 西暦（大正〜令和99年）を和暦文字列へ変換する。
 * 存在しない日付や対象範囲外は null を返す。
 */
export function toWareki(y: number, m: number, d: number): string | null {
  if (!isValidYmd(y, m, d)) return null;
  const ymd = y * 10000 + m * 100 + d;
  for (const def of ERA_DEFS) {
    if (ymd >= def.startYmd && ymd <= def.endYmd) {
      const n = y - def.offset;
      return `${def.label}${n === 1 ? "元" : n}年`;
    }
  }
  return null;
}

/**
 * 和暦（大正〜令和99年）を西暦へ変換する。
 * 存在しない和暦日付や対象範囲外は null を返す。
 */
export function warekiToSeireki(
  era: EraKey,
  eraYear: number,
  month: number,
  day: number
): { year: number; month: number; day: number; iso: string } | null {
  const def = ERA_DEFS.find((e) => e.key === era);
  if (!def) return null;
  if (!Number.isInteger(eraYear) || eraYear < def.minYear || eraYear > def.maxYear) {
    return null;
  }

  const year = def.offset + eraYear;
  if (!isValidYmd(year, month, day)) return null;

  const ymd = year * 10000 + month * 100 + day;
  if (ymd < def.startYmd || ymd > def.endYmd) return null;

  const iso = `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
  return { year, month, day, iso };
}

/**
 * 4月1日生まれまでを「早生まれ」として前年度学年へ振り分ける基準年を返す。
 */
export function isEarlyBorn(birthDate: Date): boolean {
  const m = birthDate.getMonth() + 1;
  const day = birthDate.getDate();
  return m < 4 || (m === 4 && day === 1);
}

export function getAcademicBaseYear(birthDate: Date): number {
  return isEarlyBorn(birthDate)
    ? birthDate.getFullYear() - 1
    : birthDate.getFullYear();
}

/**
 * 月末クランプ付きの年月加算（移動先の月にその日が存在しない場合は月末日へ丸める）。
 */
export function addYearsMonths(base: Date, addY: number, addM: number): Date {
  const totalM = base.getMonth() + addM;
  const targetY = base.getFullYear() + addY + Math.floor(totalM / 12);
  const targetM = ((totalM % 12) + 12) % 12;
  const maxD = getDaysInMonth(targetY, targetM + 1);
  const result = new Date(0);
  result.setFullYear(targetY, targetM, Math.min(base.getDate(), maxD));
  result.setHours(0, 0, 0, 0);
  return result;
}

/**
 * 満年齢・経過年月判定用の年月加算（日付の開始時点 0:00 基準）。
 * 移動先の月に応当日がない場合（例：うるう日 2/29 の平年、1/31 の 2 月など）は、
 * 民法第143条第2項の「末日24時満了＝翌月1日0時」に合わせて翌月1日へ繰り送る。
 */
export function addYearsMonthsForAge(
  base: Date,
  addY: number,
  addM: number
): Date {
  const totalM = base.getMonth() + addM;
  const targetY = base.getFullYear() + addY + Math.floor(totalM / 12);
  const targetM = ((totalM % 12) + 12) % 12;
  const maxD = getDaysInMonth(targetY, targetM + 1);
  const result = new Date(0);
  if (base.getDate() > maxD) {
    result.setFullYear(targetY, targetM + 1, 1);
  } else {
    result.setFullYear(targetY, targetM, base.getDate());
  }
  result.setHours(0, 0, 0, 0);
  return result;
}

/**
 * 2つの日付の年月日の差（older <= newer）を求める。
 * Invalid Date または newer < older の場合は null を返す。
 * 基準日の開始時点（0:00）で満了を判定するため、うるう日（2月29日）生まれは
 * 平年の2月28日24時（＝3月1日0時）を境界として3月1日に加齢する。
 */
export function calcExactAgeDiff(
  older: Date,
  newer: Date
): { years: number; months: number; days: number; totalDays: number } | null {
  if (Number.isNaN(older.getTime()) || Number.isNaN(newer.getTime())) {
    return null;
  }
  if (toUtcMidnightMs(newer) < toUtcMidnightMs(older)) {
    return null;
  }

  let years = newer.getFullYear() - older.getFullYear();
  let months = newer.getMonth() - older.getMonth();
  if (months < 0) {
    years -= 1;
    months += 12;
  }

  let anchor = addYearsMonthsForAge(older, years, months);
  if (toUtcMidnightMs(anchor) > toUtcMidnightMs(newer)) {
    months -= 1;
    if (months < 0) {
      years -= 1;
      months += 12;
    }
    anchor = addYearsMonthsForAge(older, years, months);
  }

  const days = Math.max(
    0,
    Math.round((toUtcMidnightMs(newer) - toUtcMidnightMs(anchor)) / 86400000)
  );
  const totalDays = Math.round(
    (toUtcMidnightMs(newer) - toUtcMidnightMs(older)) / 86400000
  );
  return { years, months, days, totalDays };
}

export interface SchoolMilestone {
  label: string;
  year: number;
  month: number;
  wareki: string;
}

export function getSchoolMilestones(birthDate: Date): SchoolMilestone[] {
  const baseYear = getAcademicBaseYear(birthDate);
  const defs = [
    { label: "小学校 入学", year: baseYear + 7, month: 4 },
    { label: "小学校 卒業", year: baseYear + 13, month: 3 },
    { label: "中学校 入学", year: baseYear + 13, month: 4 },
    { label: "中学校 卒業", year: baseYear + 16, month: 3 },
    { label: "高校 入学", year: baseYear + 16, month: 4 },
    { label: "高校 卒業", year: baseYear + 19, month: 3 },
    { label: "大学（4年制）入学", year: baseYear + 19, month: 4 },
    { label: "大学（4年制）卒業", year: baseYear + 23, month: 3 },
  ];

  return defs.map((item) => ({
    ...item,
    wareki: `${toWareki(item.year, item.month, 1) ?? `${item.year}年`}${item.month}月`,
  }));
}

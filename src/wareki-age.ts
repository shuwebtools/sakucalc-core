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
    endYmd: 99991231,
    rangeNote: "2019年5月1日以降",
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
  return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate());
}

export function toWareki(y: number, m: number, d: number): string {
  const ymd = y * 10000 + m * 100 + d;
  if (ymd >= 20190501) {
    const n = y - 2018;
    return `令和${n === 1 ? "元" : n}年`;
  }
  if (ymd >= 19890108) {
    const n = y - 1988;
    return `平成${n === 1 ? "元" : n}年`;
  }
  if (ymd >= 19261225) {
    const n = y - 1925;
    return `昭和${n === 1 ? "元" : n}年`;
  }
  if (ymd >= 19120730) {
    const n = y - 1911;
    return `大正${n === 1 ? "元" : n}年`;
  }
  if (ymd >= 18680125) {
    const n = y - 1867;
    return `明治${n === 1 ? "元" : n}年`;
  }
  return `${y}年`;
}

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
  if (!Number.isInteger(month) || month < 1 || month > 12) return null;

  const year = def.offset + eraYear;
  const maxDay = getDaysInMonth(year, month);
  if (!Number.isInteger(day) || day < 1 || day > maxDay) return null;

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

export function calcExactAgeDiff(
  older: Date,
  newer: Date
): { years: number; months: number; days: number; totalDays: number } {
  let years = newer.getFullYear() - older.getFullYear();
  let months = newer.getMonth() - older.getMonth();
  if (months < 0) {
    years -= 1;
    months += 12;
  }

  let anchor = addYearsMonths(older, years, months);
  if (toUtcMidnightMs(anchor) > toUtcMidnightMs(newer)) {
    months -= 1;
    if (months < 0) {
      years -= 1;
      months += 12;
    }
    anchor = addYearsMonths(older, years, months);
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
    wareki: `${toWareki(item.year, item.month, 1)}${item.month}月`,
  }));
}

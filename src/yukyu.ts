export type WorkPattern = "full" | "d4" | "d3" | "d2" | "d1";

/**
 * 労働基準法第39条に基づく年次有給休暇の法定付与日数表
 * インデックス: 0=6か月, 1=1年6か月, 2=2年6か月, 3=3年6か月, 4=4年6か月, 5=5年6か月, 6=6年6か月以降
 */
export const YUKYU_GRANT_TABLE: Readonly<Record<WorkPattern, readonly number[]>> = {
  full: [10, 11, 12, 14, 16, 18, 20],
  d4: [7, 8, 9, 10, 12, 13, 15],
  d3: [5, 6, 6, 8, 9, 10, 11],
  d2: [3, 4, 4, 5, 6, 6, 7],
  d1: [1, 2, 2, 2, 3, 3, 3],
} as const;

/**
 * 民法第143条第2項ただし書に対応した月加算。
 * 応当日がない月（例：8月31日の6か月後＝2月）は末日で期間満了し、翌月1日を法定付与日とする。
 */
export function addMonthsForYukyu(base: Date, months: number): Date {
  const targetYear = base.getFullYear();
  const targetMonth = base.getMonth() + months;
  const lastDay = new Date(targetYear, targetMonth + 1, 0).getDate();
  if (base.getDate() > lastDay) {
    return new Date(targetYear, targetMonth + 1, 1);
  }
  return new Date(targetYear, targetMonth, base.getDate());
}

/**
 * 初回（入社6か月後）の付与日を起点に、以降は1年ごとの法定付与日を返す。
 */
export function getYukyuGrantDate(joinDate: Date, grantIndex: number): Date {
  const firstGrant = addMonthsForYukyu(joinDate, 6);
  return grantIndex === 0
    ? firstGrant
    : addMonthsForYukyu(firstGrant, grantIndex * 12);
}

export interface YukyuResult {
  grantCount: number;
  currentGrantDays: number;
  lastGrantDate: Date | null;
  expireDate: Date | null;
  nextGrantDate: Date;
  nextGrantDays: number;
  hasFiveDayObligation: boolean;
}

export function calcYukyuGrant(
  joinDate: Date,
  refDate: Date,
  pattern: WorkPattern = "full"
): YukyuResult {
  if (refDate.getTime() < joinDate.getTime()) {
    throw new RangeError("refDate must be on or after joinDate");
  }

  const table = YUKYU_GRANT_TABLE[pattern];
  let grantCount = 0;
  while (getYukyuGrantDate(joinDate, grantCount).getTime() <= refDate.getTime()) {
    grantCount += 1;
    if (grantCount > 100) break;
  }

  const stageIdx = grantCount > 0 ? Math.min(grantCount - 1, 6) : -1;
  const currentGrantDays = stageIdx >= 0 ? table[stageIdx] : 0;
  const lastGrantDate =
    grantCount > 0 ? getYukyuGrantDate(joinDate, grantCount - 1) : null;
  const expireDate = lastGrantDate ? addMonthsForYukyu(lastGrantDate, 24) : null;

  const nextGrantDate = getYukyuGrantDate(joinDate, grantCount);
  const nextGrantDays = table[Math.min(grantCount, 6)];

  return {
    grantCount,
    currentGrantDays,
    lastGrantDate,
    expireDate,
    nextGrantDate,
    nextGrantDays,
    hasFiveDayObligation: currentGrantDays >= 10,
  };
}

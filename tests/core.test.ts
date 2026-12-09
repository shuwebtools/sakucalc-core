import test from "node:test";
import assert from "node:assert/strict";

import {
  parseIsoDate,
  toWareki,
  warekiToSeireki,
  isEarlyBorn,
  getAcademicBaseYear,
  getSchoolMilestones,
  addYearsMonths,
  addYearsMonthsForAge,
  calcExactAgeDiff,
} from "../src/wareki-age.ts";
import {
  addMonthsForYukyu,
  getYukyuGrantDate,
  calcYukyuGrant,
} from "../src/yukyu.ts";
import {
  SQM_PER_TSUBO,
  convertArea,
  tsuboPriceToSqmPrice,
  sqmPriceToTsuboPrice,
} from "../src/tsubo.ts";
import {
  calcExclToIncl,
  calcInclToExcl,
  calcMixedTaxCart,
} from "../src/tax.ts";
import {
  calcEqualWarikan,
  calcWeightedWarikan,
} from "../src/warikan.ts";

test("wareki-age: 改元日境界と存在しない和暦・西暦日付の判定", () => {
  assert.equal(toWareki(2019, 4, 30), "平成31年");
  assert.equal(toWareki(2019, 5, 1), "令和元年");
  assert.equal(toWareki(1989, 1, 7), "昭和64年");
  assert.equal(toWareki(1989, 1, 8), "平成元年");
  assert.equal(toWareki(2117, 12, 31), "令和99年");
  // 存在しない西暦日付・対象範囲外は null（双方向で対称）
  assert.equal(toWareki(2019, 4, 31), null);
  assert.equal(toWareki(1912, 7, 29), null);
  assert.equal(toWareki(2118, 1, 1), null);

  assert.deepEqual(warekiToSeireki("heisei", 1, 1, 8), {
    year: 1989,
    month: 1,
    day: 8,
    iso: "1989-01-08",
  });
  assert.deepEqual(warekiToSeireki("heisei", 31, 4, 30), {
    year: 2019,
    month: 4,
    day: 30,
    iso: "2019-04-30",
  });
  // 存在しない和暦日付
  assert.equal(warekiToSeireki("heisei", 31, 5, 1), null);
  assert.equal(warekiToSeireki("reiwa", 1, 4, 30), null);
  assert.equal(warekiToSeireki("showa", 64, 1, 8), null);
  assert.equal(warekiToSeireki("reiwa", 100, 1, 1), null);
  // 存在しない平年2月29日
  assert.equal(warekiToSeireki("reiwa", 5, 2, 29), null);
});

test("wareki-age: 4月1日早生まれと学年・入学卒業年", () => {
  const apr1 = new Date(2000, 3, 1); // 2000-04-01
  const apr2 = new Date(2000, 3, 2); // 2000-04-02

  assert.equal(isEarlyBorn(apr1), true);
  assert.equal(isEarlyBorn(apr2), false);
  assert.equal(getAcademicBaseYear(apr1), 1999);
  assert.equal(getAcademicBaseYear(apr2), 2000);

  const milestonesApr1 = getSchoolMilestones(apr1);
  assert.equal(milestonesApr1[0].year, 2006); // 小学校入学 2006年4月
  assert.equal(milestonesApr1[0].wareki, "平成18年4月");
});

test("wareki-age: 月末・うるう日の加算と満年齢差分", () => {
  const jan31 = new Date(2025, 0, 31);
  const plus1m = addYearsMonths(jan31, 0, 1);
  assert.equal(plus1m.getFullYear(), 2025);
  assert.equal(plus1m.getMonth(), 1);
  assert.equal(plus1m.getDate(), 28);

  // 日付の開始時点（0:00）基準では、応当日がない場合は末日24時＝翌月1日0時
  const plus1mAge = addYearsMonthsForAge(jan31, 0, 1);
  assert.equal(plus1mAge.getFullYear(), 2025);
  assert.equal(plus1mAge.getMonth(), 2);
  assert.equal(plus1mAge.getDate(), 1);

  const leapBirth = new Date(2000, 1, 29);
  // 平年：2月28日はまだ満25歳にならず、3月1日（2月28日24時＝3月1日0時）で加齢
  assert.deepEqual(calcExactAgeDiff(leapBirth, new Date(2025, 1, 28)), {
    years: 24,
    months: 11,
    days: 30,
    totalDays: 9131,
  });
  assert.deepEqual(calcExactAgeDiff(leapBirth, new Date(2025, 2, 1)), {
    years: 25,
    months: 0,
    days: 0,
    totalDays: 9132,
  });
  // うるう年：2月28日は23歳、2月29日で24歳
  assert.deepEqual(calcExactAgeDiff(leapBirth, new Date(2024, 1, 28)), {
    years: 23,
    months: 11,
    days: 30,
    totalDays: 8765,
  });
  assert.deepEqual(calcExactAgeDiff(leapBirth, new Date(2024, 1, 29)), {
    years: 24,
    months: 0,
    days: 0,
    totalDays: 8766,
  });
  // 4月2日生まれも同じく「日付の開始時点（0:00）」で4月2日に加齢
  const apr2Birth = new Date(2000, 3, 2);
  assert.equal(calcExactAgeDiff(apr2Birth, new Date(2025, 3, 1))?.years, 24);
  assert.equal(calcExactAgeDiff(apr2Birth, new Date(2025, 3, 2))?.years, 25);

  // 夏時間切替日（2025-03-09 → 2025-03-10）でも日数がずれないこと
  const dstStart = parseIsoDate("2025-03-09")!;
  const dstNext = parseIsoDate("2025-03-10")!;
  const dstDiff = calcExactAgeDiff(dstStart, dstNext);
  assert.ok(dstDiff !== null);
  assert.equal(dstDiff.days, 1);
  assert.equal(dstDiff.totalDays, 1);

  // 基準日が誕生日前・Invalid Date は null
  assert.equal(calcExactAgeDiff(dstNext, dstStart), null);
  assert.equal(calcExactAgeDiff(new Date("invalid"), dstNext), null);

  // 西暦 0000〜0099 年の ISO 日付解析と 0099-12-31 → 0100-01-01 の年齢差
  const year99End = parseIsoDate("0099-12-31")!;
  const year100Start = parseIsoDate("0100-01-01")!;
  assert.deepEqual(calcExactAgeDiff(year99End, year100Start), {
    years: 0,
    months: 0,
    days: 1,
    totalDays: 1,
  });

  // 西暦 0000〜0099 年の ISO 日付解析（99年が1999年に化けないこと）
  const year99 = parseIsoDate("0099-01-01");
  assert.ok(year99 !== null);
  assert.equal(year99.getFullYear(), 99);
  assert.equal(year99.getMonth(), 0);
  assert.equal(year99.getDate(), 1);
  assert.equal(parseIsoDate("0000-02-29")?.getFullYear(), 0);
  assert.equal(parseIsoDate("0099-02-29"), null);
});

test("yukyu: 月末入社の応当日なし（民法第143条第2項ただし書）と比例付与", () => {
  // 2024-08-31 入社 → 6か月後は2025年2月（28日まで）→ 翌月1日の 2025-03-01 が法定付与日
  const join = new Date(2024, 7, 31);
  const firstGrant = getYukyuGrantDate(join, 0);
  assert.equal(firstGrant.getFullYear(), 2025);
  assert.equal(firstGrant.getMonth(), 2);
  assert.equal(firstGrant.getDate(), 1);

  const beforeGrant = calcYukyuGrant(join, new Date(2025, 1, 28), "full");
  assert.equal(beforeGrant.currentGrantDays, 0);

  const onGrant = calcYukyuGrant(join, new Date(2025, 2, 1), "full");
  assert.equal(onGrant.currentGrantDays, 10);
  assert.equal(onGrant.hasFiveDayObligation, true);

  // 週3日パートの初回付与（5日・年5日義務なし）
  const partTime = calcYukyuGrant(join, new Date(2025, 2, 1), "d3");
  assert.equal(partTime.currentGrantDays, 5);
  assert.equal(partTime.hasFiveDayObligation, false);
  assert.equal(addMonthsForYukyu(new Date(2024, 3, 1), 6).getMonth(), 9);
});

test("tsubo: 400/121 換算と地域畳規格・坪単価", () => {
  const conv = convertArea(1, "tsubo", "fudosan");
  assert.ok(Math.abs(conv.sqm - 400 / 121) < 1e-10);
  assert.ok(Math.abs(conv.jo - SQM_PER_TSUBO / 1.62) < 1e-10);

  const kyoma = convertArea(6, "jo", "kyoma");
  assert.ok(Math.abs(kyoma.sqm - 6 * 1.82405) < 1e-10);

  assert.ok(Math.abs(sqmPriceToTsuboPrice(tsuboPriceToSqmPrice(1000000)) - 1000000) < 1e-6);
});

test("tax: 8%・10% 計算とインボイス複数税率合算の端数処理", () => {
  assert.deepEqual(calcExclToIncl(298, 0.08, "floor"), {
    excl: 298,
    tax: 23,
    incl: 321,
  });
  assert.deepEqual(calcInclToExcl(1100, 0.1, "floor"), {
    excl: 1000,
    tax: 100,
    incl: 1100,
  });

  // 税抜8% 580円 + 税抜10% 1,200円 + 税込10% 990円
  const cart = calcMixedTaxCart(
    [
      { price: 580, qty: 1, taxType: "excl8" },
      { price: 1200, qty: 1, taxType: "excl10" },
      { price: 990, qty: 1, taxType: "incl10" },
    ],
    "floor"
  );
  assert.equal(cart.total8Incl, 626);
  assert.equal(cart.total8Tax, 46);
  assert.equal(cart.total10Incl, 2310);
  assert.equal(cart.total10Tax, 210);
  assert.equal(cart.grandTotal, 2936);
});

test("warikan: 均等割り勘・補助差引・傾斜割り勘の端数処理", () => {
  const eq = calcEqualWarikan({
    total: 24000,
    subsidy: 4000,
    people: 6,
    roundUnit: 100,
    roundDir: "ceil",
  });
  assert.equal(eq.targetTotal, 20000);
  assert.equal(eq.perPerson, 3400);
  assert.equal(eq.collected, 20400);
  assert.equal(eq.diff, 400);
  assert.equal(eq.organizerPay, 3000);

  const weighted = calcWeightedWarikan({
    total: 25000,
    groups: [
      { label: "多め", count: 2, weight: 1.3 },
      { label: "標準", count: 2, weight: 1.0 },
      { label: "少なめ", count: 1, weight: 0.7 },
    ],
    roundUnit: 500,
    roundDir: "ceil",
  });
  assert.equal(weighted.totalPeople, 5);
  assert.ok(weighted.collected >= 25000);
  assert.ok(weighted.rows[0].perPerson > weighted.rows[1].perPerson);
  assert.ok(weighted.rows[1].perPerson > weighted.rows[2].perPerson);
});

export type TatamiType = "fudosan" | "edoma" | "chukyoma" | "kyoma" | "danchima";

/** 1坪 = 400 / 121 ㎡（約3.305785124㎡） */
export const SQM_PER_TSUBO = 400 / 121;
/** 1反 = 300坪 */
export const SQM_PER_TAN = SQM_PER_TSUBO * 300;

export interface TatamiSpec {
  id: TatamiType;
  label: string;
  sqm: number;
}

export const TATAMI_SPECS: readonly TatamiSpec[] = [
  { id: "fudosan", label: "不動産広告基準（1.62㎡）", sqm: 1.62 },
  { id: "edoma", label: "江戸間（約1.549㎡）", sqm: 1.5488 },
  { id: "chukyoma", label: "中京間（約1.656㎡）", sqm: 1.6562 },
  { id: "kyoma", label: "京間・本間（約1.824㎡）", sqm: 1.82405 },
  { id: "danchima", label: "団地間（1.445㎡）", sqm: 1.445 },
] as const;

export interface AreaConversion {
  sqm: number;
  tsubo: number;
  jo: number;
  are: number;
  hectare: number;
  tan: number;
}

export function convertArea(
  value: number,
  unit: "sqm" | "tsubo" | "jo",
  tatamiType: TatamiType = "fudosan"
): AreaConversion {
  const spec = TATAMI_SPECS.find((t) => t.id === tatamiType) ?? TATAMI_SPECS[0];
  let sqm: number;
  if (unit === "sqm") sqm = value;
  else if (unit === "tsubo") sqm = value * SQM_PER_TSUBO;
  else sqm = value * spec.sqm;

  return {
    sqm,
    tsubo: sqm / SQM_PER_TSUBO,
    jo: sqm / spec.sqm,
    are: sqm / 100,
    hectare: sqm / 10000,
    tan: sqm / SQM_PER_TAN,
  };
}

export function tsuboPriceToSqmPrice(tsuboPrice: number): number {
  return tsuboPrice / SQM_PER_TSUBO;
}

export function sqmPriceToTsuboPrice(sqmPrice: number): number {
  return sqmPrice * SQM_PER_TSUBO;
}

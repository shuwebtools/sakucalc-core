export type RoundUnit = 1 | 10 | 100 | 500 | 1000;
export type RoundDir = "ceil" | "floor" | "round";

export interface WarikanGroupInput {
  label: string;
  count: number;
  weight: number;
}

export function roundToUnit(value: number, unit: RoundUnit, dir: RoundDir): number {
  const clean = (v: number) => Math.round(v * 1e8) / 1e8;
  if (unit <= 1) {
    const c = clean(value);
    if (dir === "ceil") return Math.ceil(c);
    if (dir === "floor") return Math.floor(c);
    return Math.round(c);
  }
  const scaled = clean(value / unit);
  if (dir === "ceil") return Math.ceil(scaled) * unit;
  if (dir === "floor") return Math.floor(scaled) * unit;
  return Math.round(scaled) * unit;
}

export function calcEqualWarikan(options: {
  total: number;
  people: number;
  subsidy?: number;
  roundUnit?: RoundUnit;
  roundDir?: RoundDir;
}) {
  const { total, people, subsidy = 0, roundUnit = 100, roundDir = "ceil" } = options;
  if (people <= 0) throw new RangeError("people must be > 0");

  const targetTotal = Math.max(0, total - Math.max(0, subsidy));
  const exact = targetTotal / people;
  const perPerson = roundToUnit(exact, roundUnit, roundDir);
  const collected = perPerson * people;
  const diff = collected - targetTotal;
  const organizerPay = Math.max(0, perPerson - diff);

  return {
    targetTotal,
    exact,
    perPerson,
    collected,
    diff,
    organizerPay,
  };
}

export function calcWeightedWarikan(options: {
  total: number;
  groups: readonly WarikanGroupInput[];
  subsidy?: number;
  roundUnit?: RoundUnit;
  roundDir?: RoundDir;
}) {
  const { total, groups, subsidy = 0, roundUnit = 100, roundDir = "ceil" } = options;
  const targetTotal = Math.max(0, total - Math.max(0, subsidy));
  const validGroups = groups.filter((g) => g.count > 0 && g.weight >= 0);

  const totalPeople = validGroups.reduce((sum, g) => sum + g.count, 0);
  const totalWeight = validGroups.reduce((sum, g) => sum + g.count * g.weight, 0);
  if (totalPeople <= 0 || totalWeight <= 0) {
    throw new RangeError("groups must contain at least one positive count and weight");
  }

  const unitCost = targetTotal / totalWeight;
  const rows = validGroups.map((g) => {
    const exact = unitCost * g.weight;
    const perPerson = roundToUnit(exact, roundUnit, roundDir);
    const subtotal = perPerson * g.count;
    return { ...g, exact, perPerson, subtotal };
  });

  const collected = rows.reduce((sum, r) => sum + r.subtotal, 0);
  const diff = collected - targetTotal;

  return {
    targetTotal,
    totalPeople,
    rows,
    collected,
    diff,
  };
}

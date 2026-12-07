export type TaxRounding = "floor" | "round" | "ceil" | "none";
export type ItemTaxType = "excl10" | "excl8" | "incl10" | "incl8" | "exempt";

export interface CartTaxItem {
  price: number;
  qty: number;
  taxType: ItemTaxType;
}

export function cleanFloat(val: number): number {
  return Math.round(val * 1e8) / 1e8;
}

export function applyTaxRounding(val: number, mode: TaxRounding): number {
  const c = cleanFloat(val);
  if (mode === "none") return c;
  if (mode === "floor") return Math.floor(c);
  if (mode === "ceil") return Math.ceil(c);
  return Math.round(c);
}

export function calcExclToIncl(
  exclAmount: number,
  rate: 0.08 | 0.1,
  rounding: TaxRounding = "floor"
): { excl: number; tax: number; incl: number } {
  const rawTax = cleanFloat(exclAmount * rate);
  const tax = applyTaxRounding(rawTax, rounding);
  const incl = rounding === "none" ? cleanFloat(exclAmount + rawTax) : cleanFloat(exclAmount + tax);
  return { excl: exclAmount, tax, incl };
}

export function calcInclToExcl(
  inclAmount: number,
  rate: 0.08 | 0.1,
  rounding: TaxRounding = "floor"
): { excl: number; tax: number; incl: number } {
  const rawTax = cleanFloat((inclAmount * rate) / (1 + rate));
  const tax = applyTaxRounding(rawTax, rounding);
  const excl = rounding === "none" ? cleanFloat(inclAmount - rawTax) : cleanFloat(inclAmount - tax);
  return { excl, tax, incl: inclAmount };
}

/**
 * インボイス制度の端数処理ルールに合わせ、税率ごと（10%・8%）に1回だけ端数処理を行う。
 */
export function calcMixedTaxCart(
  items: readonly CartTaxItem[],
  rounding: TaxRounding = "floor"
) {
  let excl10Base = 0;
  let incl10Base = 0;
  let excl8Base = 0;
  let incl8Base = 0;
  let exemptBase = 0;

  for (const item of items) {
    if (!Number.isFinite(item.price) || item.price < 0 || !Number.isFinite(item.qty) || item.qty <= 0) {
      continue;
    }
    const lineTotal = cleanFloat(item.price * item.qty);
    if (item.taxType === "excl10") excl10Base = cleanFloat(excl10Base + lineTotal);
    else if (item.taxType === "incl10") incl10Base = cleanFloat(incl10Base + lineTotal);
    else if (item.taxType === "excl8") excl8Base = cleanFloat(excl8Base + lineTotal);
    else if (item.taxType === "incl8") incl8Base = cleanFloat(incl8Base + lineTotal);
    else exemptBase = cleanFloat(exemptBase + lineTotal);
  }

  const rawTotal10Incl = cleanFloat(excl10Base * 1.1 + incl10Base);
  const total10Tax = applyTaxRounding(cleanFloat((rawTotal10Incl * 10) / 110), rounding);
  const total10Incl =
    rounding === "none" ? rawTotal10Incl : applyTaxRounding(rawTotal10Incl, rounding);

  const rawTotal8Incl = cleanFloat(excl8Base * 1.08 + incl8Base);
  const total8Tax = applyTaxRounding(cleanFloat((rawTotal8Incl * 8) / 108), rounding);
  const total8Incl =
    rounding === "none" ? rawTotal8Incl : applyTaxRounding(rawTotal8Incl, rounding);

  const grandTotal = cleanFloat(total10Incl + total8Incl + exemptBase);
  const totalTax = cleanFloat(total10Tax + total8Tax);
  const totalExcl = cleanFloat(grandTotal - totalTax);

  return {
    total10Incl,
    total10Tax,
    total8Incl,
    total8Tax,
    exemptBase,
    grandTotal,
    totalTax,
    totalExcl,
  };
}

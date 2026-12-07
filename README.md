# sakucalc-core

オンライン計算ツール集「[サクッと計算（SakuCalc）](https://sakucalc.com/)」で使用している、依存ゼロの TypeScript 計算コアロジック集です。

改元日境界・4月1日早生まれ・労基法第39条の有給休暇比例付与・計量慣用換算（1坪＝400/121㎡）・インボイス準拠の消費税端数処理・傾斜割り勘など、実務で境界条件のバグが出やすい計算を単体で再利用できる純粋関数として切り出しています。

> Zero-dependency TypeScript utilities for Japanese calendar (`wareki` / `hayauumare`), statutory paid leave (`yukyu`), `tsubo` / `tatami` area conversion, consumption tax (8%/10% invoice rounding), and weighted bill splitting.

## モジュール一覧とオンラインデモ

| ファイル | 主な機能 | オンラインデモ |
| :--- | :--- | :--- |
| [`src/wareki-age.ts`](./src/wareki-age.ts) | 和暦⇔西暦（改元日境界・存在しない和暦日付チェック）、4月1日早生まれ・入学卒業年、満年齢 | [年齢・和暦計算ツール](https://sakucalc.com/age/) |
| [`src/yukyu.ts`](./src/yukyu.ts) | 労働基準法第39条の有給休暇付与日数（通常・比例付与）、月末入社時の応当日処理、年5日取得義務判定 | [有給休暇付与計算ツール](https://sakucalc.com/yukyu/) |
| [`src/tsubo.ts`](./src/tsubo.ts) | 1坪＝`400/121`㎡の厳密換算、5規格の畳（不動産広告基準・江戸間・中京間・京間・団地間）、坪単価⇔平米単価 | [坪・平米・畳換算ツール](https://sakucalc.com/tsubo/) / [坪単価計算ツール](https://sakucalc.com/tsubo-price/) |
| [`src/tax.ts`](./src/tax.ts) | 消費税8%・10%の税抜⇔税込、端数処理（切り捨て・切り上げ・四捨五入）、税率ごと1回の端数処理（インボイス準拠） | [消費税計算ツール](https://sakucalc.com/tax/) |
| [`src/warikan.ts`](./src/warikan.ts) | 均等割り勘・傾斜割り勘、補助・カンパ差引、100円/500円/1,000円単位の端数調整 | [割り勘計算ツール](https://sakucalc.com/warikan/) |

## 使い方

各ファイルは外部パッケージに依存していないため、必要なファイルだけコピーしてプロジェクトへ組み込めます。

```ts
import {
  toWareki,
  warekiToSeireki,
  isEarlyBorn,
  getSchoolMilestones,
} from "./src/wareki-age.ts";

toWareki(2019, 5, 1); // "令和元年"
warekiToSeireki("heisei", 31, 5, 1); // null（存在しない和暦日付）

const apr1 = new Date(2000, 3, 1);
isEarlyBorn(apr1); // true（4月1日生まれは前年度学年）
getSchoolMilestones(apr1)[0]; // { label: "小学校 入学", year: 2006, month: 4, wareki: "平成18年4月" }
```

```ts
import { calcYukyuGrant } from "./src/yukyu.ts";

// 2024年8月31日入社（応当日がない2月は末日満了・3月1日付与）
const res = calcYukyuGrant(new Date(2024, 7, 31), new Date(2025, 2, 1), "full");
// res.currentGrantDays === 10, res.hasFiveDayObligation === true
```

## テスト実行（Node.js 22+）

追加パッケージのインストールなしで、Node.js 標準のテストランナーからそのまま実行できます。

```bash
npm test
```

## License

MIT

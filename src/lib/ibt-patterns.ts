export type IBTPatternId =
  | "trap"
  | "ifvg"
  | "fvg-sweep"
  | "gap-mitigated"
  | "bag-cfvg"
  | "st-bag"
  | "st-cfvg";

export interface IBTPatternDef {
  id: IBTPatternId;
  name: string;
  folderName: string;
  courseCount: number;
  tagMatch: string[]; // matches Trade.smcConcepts or Trade.setupName
  idealExpiry: "1m" | "2m" | "3m";
  summary: string;
  bullishRule: string;
  bearishRule: string;
  refImages: [string, string];
}

export const IBT_PATTERNS: IBTPatternDef[] = [
  {
    id: "trap",
    name: "TRAP",
    folderName: "TRAP",
    courseCount: 63,
    tagMatch: ["trap"],
    idealExpiry: "1m",
    summary: "Retail breakout trap reversed immediately by a strong engulfing opposing candle leaving a Trap FVG.",
    bullishRule: "Bear Trap: brief dip breaks minor low, strong green candle slams back up through it → UP",
    bearishRule: "Bull Trap: brief push breaks minor high, strong red candle slams back down through it → DOWN",
    refImages: ["/ibt-patterns/trap-1.jpg", "/ibt-patterns/trap-2.jpg"],
  },
  {
    id: "fvg-sweep",
    name: "FVG SWEEP",
    folderName: "FVG SWEEP",
    courseCount: 44,
    tagMatch: ["gap sweep", "liquidity sweep", "fvg"],
    idealExpiry: "1m",
    summary: "Wick sweeps into an active FVG boundary without closing strongly through it — grabs liquidity then reverses.",
    bullishRule: "Lower wick dips into bullish FVG & closes above gap edge → UP",
    bearishRule: "Upper wick spikes into bearish FVG & closes below gap edge → DOWN",
    refImages: ["/ibt-patterns/fvg-sweep-1.jpg", "/ibt-patterns/fvg-sweep-2.jpg"],
  },
  {
    id: "gap-mitigated",
    name: "GAP MITIGATED & GAP",
    folderName: "GAP MIGITATED AND GAP",
    courseCount: 21,
    tagMatch: ["gap sweep", "fvg", "mitigation"],
    idealExpiry: "2m",
    summary: "Prior micro-gap is cleanly mitigated (50–100%), followed immediately by a fresh gap in trend direction.",
    bullishRule: "Prior bullish gap mitigated by wick, new upward displacement gap prints → UP",
    bearishRule: "Prior bearish gap mitigated by wick, new downward displacement gap prints → DOWN",
    refImages: ["/ibt-patterns/gap-mitigated-1.jpg", "/ibt-patterns/gap-mitigated-2.jpg"],
  },
  {
    id: "bag-cfvg",
    name: "BAG + CFVG",
    folderName: "BAG+CFVG",
    courseCount: 19,
    tagMatch: ["bag", "cfvg"],
    idealExpiry: "2m",
    summary: "Displacement candle breaks prior opposing gap and creates an overlapping Continuation FVG (CFVG) + BAG zone.",
    bullishRule: "Strong green close breaks opposing gap + leaves overlapping bullish CFVG → UP",
    bearishRule: "Strong red close breaks opposing gap + leaves overlapping bearish CFVG → DOWN",
    refImages: ["/ibt-patterns/bag-cfvg-1.jpg", "/ibt-patterns/bag-cfvg-2.jpg"],
  },
  {
    id: "st-bag",
    name: "ST + BAG",
    folderName: "ST+BAG",
    courseCount: 19,
    tagMatch: ["bag", "bos", "order block"],
    idealExpiry: "2m",
    summary: "Structure break / sweep (ST) followed by a clean tap into the mitigated BAG/OB rejection zone.",
    bullishRule: "Bullish structure sweep + rejection tap on demand BAG → UP",
    bearishRule: "Bearish structure sweep + rejection tap on supply BAG → DOWN",
    refImages: ["/ibt-patterns/st-bag-1.jpg", "/ibt-patterns/st-bag-2.jpg"],
  },
  {
    id: "ifvg",
    name: "IFVG",
    folderName: "IFVG",
    courseCount: 15,
    tagMatch: ["ifvg"],
    idealExpiry: "1m",
    summary: "Inverse Fair Value Gap: an old FVG invalidated by strong displacement flips from support to resistance (or vice versa).",
    bullishRule: "Old bearish FVG broken upward by strong green close → retest flips to support → UP",
    bearishRule: "Old bullish FVG broken downward by strong red close → retest flips to resistance → DOWN",
    refImages: ["/ibt-patterns/ifvg-1.jpg", "/ibt-patterns/ifvg-2.jpg"],
  },
  {
    id: "st-cfvg",
    name: "ST + C.FVG",
    folderName: "ST+C.FVG",
    courseCount: 11,
    tagMatch: ["cfvg", "bos", "liquidity sweep"],
    idealExpiry: "2m",
    summary: "Major swing liquidity sweep (ST) immediately followed by displacement creating a fresh Continuation FVG.",
    bullishRule: "Swing low swept + strong green displacement leaving bullish CFVG → UP",
    bearishRule: "Swing high swept + strong red displacement leaving bearish CFVG → DOWN",
    refImages: ["/ibt-patterns/st-cfvg-1.jpg", "/ibt-patterns/st-cfvg-2.jpg"],
  },
];

export const IBT_PATTERN_MAP: Record<IBTPatternId, IBTPatternDef> = Object.fromEntries(
  IBT_PATTERNS.map((p) => [p.id, p])
) as Record<IBTPatternId, IBTPatternDef>;

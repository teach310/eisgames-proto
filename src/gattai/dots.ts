// 体の点の並べ方。5 つで 1 段にして、6 なら「5 と 1」に見えるようにする。どの子も点の大きさは同じ。

export const DOT_SIZE = 30;
export const DOT_STEP = 35;
export const ROW = 5;

/** 点の真ん中の場所。並び全体の真ん中が (0, 0) */
export function dotPlaces(count: number): { x: number; y: number }[] {
  const rows = Math.ceil(count / ROW);
  const columns = Math.min(count, ROW);
  return Array.from({ length: count }, (_, i) => ({
    x: ((i % ROW) - (columns - 1) / 2) * DOT_STEP,
    y: (Math.floor(i / ROW) - (rows - 1) / 2) * (DOT_STEP + 3),
  }));
}

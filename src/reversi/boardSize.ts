// 遊ぶ盤の大きさ（1 辺のマスの数）。前に選んだものを、遊んでいる端末の中（localStorage）に覚えておく。

export const BOARD_SIZES = [6, 8] as const;
export type BoardSize = (typeof BOARD_SIZES)[number];

const STORAGE_KEY = 'eisgames.reversi.boardSize';

/** 選んでいる大きさ。localStorage が使えなくても、ページを閉じるまでは覚えておく。 */
let selected: BoardSize = 6;

export function loadBoardSize(): BoardSize {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    // 壊れた記録や、選べない大きさは無視する。
    selected = BOARD_SIZES.find((size) => String(size) === saved) ?? selected;
  } catch {
    // 読めないときは、開いている間に選んだものを使う。
  }
  return selected;
}

export function saveBoardSize(size: BoardSize) {
  selected = size;
  try {
    localStorage.setItem(STORAGE_KEY, String(size));
  } catch {
    // 保存できなくても、ゲームは続けられる。
  }
}

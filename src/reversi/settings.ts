import type { Stone } from './rules';

// 相手を選ぶ画面で選ぶもの。前に選んだものを、遊んでいる端末の中（localStorage）に覚えておく。

export const BOARD_SIZES = [6, 8] as const;
export const STONES: readonly Stone[] = ['black', 'white'];

/** 遊ぶ盤の大きさ（1 辺のマスの数） */
export const boardSize = createSetting('eisgames.reversi.boardSize', BOARD_SIZES, 6);
/** コンピューターと遊ぶときの、遊ぶ人の石の色。二人のときは両方の色を打つので使わない。 */
export const playerStone = createSetting('eisgames.reversi.playerStone', STONES, 'black');

export interface Setting<T> {
  values: readonly T[];
  load: () => T;
  save: (value: T) => void;
}

function createSetting<T extends string | number>(key: string, values: readonly T[], initial: T): Setting<T> {
  // localStorage が使えなくても、ページを閉じるまでは覚えておく。
  let selected = initial;
  return {
    values,
    load() {
      try {
        const saved = localStorage.getItem(key);
        // 壊れた記録や、選べない値は無視する。
        selected = values.find((value) => String(value) === saved) ?? selected;
      } catch {
        // 読めないときは、開いている間に選んだものを使う。
      }
      return selected;
    },
    save(value) {
      selected = value;
      try {
        localStorage.setItem(key, String(value));
      } catch {
        // 保存できなくても、ゲームは続けられる。
      }
    },
  };
}

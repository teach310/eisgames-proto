import type { Level } from './cpu';

// どの相手に勝ったかの記録。遊んでいる端末の中（localStorage）だけに残す。

const STORAGE_KEY = 'eisgames.reversi.beaten';
const LEVELS: readonly Level[] = ['weak', 'normal', 'strong'];

/** 開いている間の記録。localStorage が使えなくても、ページを閉じるまでは覚えておく。 */
const beaten = new Set<Level>();

/** 勝ったことのある相手 */
export function loadBeaten(): ReadonlySet<Level> {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]');
    // 壊れた記録や、知らない名前は無視する。
    if (Array.isArray(saved)) LEVELS.filter((level) => saved.includes(level)).forEach((level) => beaten.add(level));
  } catch {
    // 読めないときは、開いている間の記録だけを使う。
  }
  return new Set(beaten);
}

export function recordWin(level: Level) {
  loadBeaten();
  beaten.add(level);
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify([...beaten]));
  } catch {
    // 保存できなくても、ゲームは続けられる。
  }
}

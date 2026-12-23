import type { PictureId } from './pictures/picture';

// 全部見つけた絵の記録。遊んでいる端末の中（localStorage）だけに残す。

const STORAGE_KEY = 'eisgames.machigai.finished';
const IDS: readonly PictureId[] = ['umi', 'doubutsuen', 'uchuu'];

/** 開いている間の記録。localStorage が使えなくても、ページを閉じるまでは覚えておく。 */
const finished = new Set<PictureId>();

/** 全部見つけたことのある絵 */
export function loadFinished(): ReadonlySet<PictureId> {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]');
    // 壊れた記録や、知らない名前は無視する。
    if (Array.isArray(saved)) IDS.filter((id) => saved.includes(id)).forEach((id) => finished.add(id));
  } catch {
    // 読めないときは、開いている間の記録だけを使う。
  }
  return new Set(finished);
}

export function recordFinished(id: PictureId) {
  loadFinished();
  finished.add(id);
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify([...finished]));
  } catch {
    // 保存できなくても、ゲームは続けられる。
  }
}

import Phaser from 'phaser';

// メニューとゲームの間の、全画面の切り替え。幕で全部隠してから画面を入れ替えて、また見せる。
// ゲームの画面の外側（余白）まで隠せるように、幕はページ全体に広がる要素で作る。見た目と動きは、ゲームごとに用意する。

/** 連打が続いている間は、開いたあとも押せないままにする。最後に押してから空ける時間と、待つ限度（ミリ秒） */
const QUIET_TIME = 350;
const QUIET_LIMIT = 1500;

interface Curtain {
  /** createCurtainLayer で作ったもの */
  layer: HTMLElement;
  /** 全部隠し終わったら終わる */
  close: (scene: Phaser.Scene) => Promise<unknown>;
  /** 隠したままの長さ（ミリ秒） */
  hold: number;
  open: (scene: Phaser.Scene) => Promise<unknown>;
}

let isMoving = false;
let lastPressedAt = -Infinity;

/** 幕を置く要素を作って、隠しておく。出ている間は、下のボタンを押せない。 */
export function createCurtainLayer(className: string): HTMLElement {
  const layer = document.createElement('div');
  layer.className = className;
  layer.style.visibility = 'hidden';
  // Phaser はページ全体でも押したことを見ているので、伝えない。
  for (const type of ['mousedown', 'mouseup', 'touchstart', 'touchend', 'touchmove']) {
    layer.addEventListener(type, (event) => event.stopPropagation());
  }
  layer.addEventListener('pointerdown', () => (lastPressedAt = performance.now()));
  document.body.append(layer);
  return layer;
}

/** 幕を閉めて、シーンを切り替えて、開ける。動いている間にもう一度呼ばれても、何もしない。 */
export async function changeSceneBehind(getCurtain: () => Curtain, scene: Phaser.Scene, key: string) {
  if (isMoving) return;
  isMoving = true;
  const { layer, close, hold, open } = getCurtain();
  layer.style.visibility = 'visible';
  try {
    await close(scene);
    // 次の画面ができあがるまで開けない。
    const next = scene.scene.get(key);
    const created = new Promise((resolve) => next.events.once(Phaser.Scenes.Events.CREATE, resolve));
    scene.scene.start(key);
    await Promise.all([created, sleep(hold)]);
    await nextFrame();
    await nextFrame();
    await open(next);
    await waitForQuiet();
  } finally {
    layer.style.visibility = 'hidden';
    layer.getAnimations({ subtree: true }).forEach((animation) => animation.cancel());
    isMoving = false;
  }
}

/** 要素を動かし、終わるまで待つ。 */
export function animate(element: Element, frames: Keyframe[], duration: number, easing = 'linear') {
  return element.animate(frames, { duration, easing, fill: 'forwards' }).finished;
}

async function waitForQuiet() {
  const limit = performance.now() + QUIET_LIMIT;
  while (performance.now() < Math.min(limit, lastPressedAt + QUIET_TIME)) await sleep(50);
}

function sleep(milliseconds: number) {
  return new Promise((resolve) => window.setTimeout(resolve, milliseconds));
}

export function nextFrame() {
  return new Promise<number>((resolve) => requestAnimationFrame(resolve));
}

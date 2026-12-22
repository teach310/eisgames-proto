import Phaser from 'phaser';
import { prefersReducedMotion } from '../common';
import { playSlide, playTone } from '../sound';
import { ball, cloud, paper, toCssImage, waves } from './washiArt';

// メニューとリバーシの間の、全画面の切り替え。左右からふすまが閉まり、閉まっている間に画面を入れ替えて、また開く。
// ゲームの画面の外側（余白）まで隠せるように、ページ全体に広がる要素で作る。見た目は index.html の CSS にある。

/** かかる時間（ミリ秒）。hold は、閉まったままの長さ。 */
const TIMES = {
  enter: { close: 420, hold: 200, open: 520 },
  leave: { close: 260, hold: 80, open: 320 },
};
const FADE = 160;
/** 連打が続いている間は、開いたあとも押せないままにする。最後に押してから空ける時間と、待つ限度（ミリ秒） */
const QUIET_TIME = 350;
const QUIET_LIMIT = 1500;

let doors: HTMLElement | null = null;
let isMoving = false;
let lastPressedAt = -Infinity;

/** ふすまを先に作っておき、動き出しで引っかからないようにする。 */
export function prepareFusuma(): HTMLElement {
  if (doors) return doors;
  doors = document.createElement('div');
  doors.className = 'fusuma';
  doors.style.visibility = 'hidden';
  for (const [side, colors] of [['left', ['#d9523f', '#f6c445']], ['right', ['#3f7fb5', '#f4a6b5']]] as const) {
    const door = document.createElement('div');
    door.className = `door ${side}`;
    const parts = [['paper', paper()], ['waves', waves()], ['cloud high', cloud()], ['cloud low', cloud()], ['ball', ball(colors[0], colors[1])]];
    for (const [className, picture] of parts) {
      const part = document.createElement('span');
      part.className = className;
      part.style.backgroundImage = toCssImage(picture);
      door.append(part);
    }
    const handle = document.createElement('i');
    door.append(handle);
    doors.append(door);
  }
  // 動いている間は、下のボタンを押せないようにする。Phaser はページ全体でも押したことを見ているので、伝えない。
  for (const type of ['mousedown', 'mouseup', 'touchstart', 'touchend', 'touchmove']) {
    doors.addEventListener(type, (event) => event.stopPropagation());
  }
  doors.addEventListener('pointerdown', () => (lastPressedAt = performance.now()));
  document.body.append(doors);
  return doors;
}

/** ふすまを閉めて、シーンを切り替えて、開ける。動いている間にもう一度呼ばれても、何もしない。 */
export async function changeSceneBehindFusuma(scene: Phaser.Scene, key: string, kind: keyof typeof TIMES) {
  if (isMoving) return;
  isMoving = true;
  const layer = prepareFusuma();
  const times = TIMES[kind];
  layer.style.visibility = 'visible';
  try {
    await close(scene, layer, times.close);
    // 次の画面ができあがるまで開けない。
    const next = scene.scene.get(key);
    const created = new Promise((resolve) => next.events.once(Phaser.Scenes.Events.CREATE, resolve));
    scene.scene.start(key);
    await Promise.all([created, sleep(times.hold)]);
    await nextFrame();
    await nextFrame();
    await open(next, layer, times.open);
    await waitForQuiet();
  } finally {
    layer.style.visibility = 'hidden';
    layer.getAnimations({ subtree: true }).forEach((animation) => animation.cancel());
    isMoving = false;
  }
}

async function close(scene: Phaser.Scene, layer: HTMLElement, duration: number) {
  if (prefersReducedMotion()) {
    await run(layer, [{ opacity: 0 }, { opacity: 1 }], FADE);
    return;
  }
  playSlide(scene, duration / 1000);
  await moveDoors(layer, ['101%', '0%'], duration, 'cubic-bezier(0.45, 0, 0.75, 1)');
  // とん、と合わさる音
  playTone(scene, 170, 0.12);
  playTone(scene, 340, 0.05);
}

async function open(scene: Phaser.Scene, layer: HTMLElement, duration: number) {
  if (prefersReducedMotion()) {
    await run(layer, [{ opacity: 1 }, { opacity: 0 }], FADE);
    return;
  }
  // ちょん、と軽い拍子木の音
  playTone(scene, 1760, 0.07);
  playTone(scene, 2350, 0.05);
  playSlide(scene, duration / 1000);
  await moveDoors(layer, ['0%', '101%'], duration, 'cubic-bezier(0.5, 0, 0.3, 1)');
}

/** 左右の戸を同時に動かす。値は、閉まった位置からのずれ。 */
function moveDoors(layer: HTMLElement, [from, to]: [string, string], duration: number, easing: string) {
  return Promise.all(
    [...layer.children].map((door, index) => {
      const sign = index === 0 ? '-' : '';
      return run(door, [from, to].map((x) => ({ transform: `translateX(${sign}${x})` })), duration, easing);
    }),
  );
}

function run(element: Element, frames: Keyframe[], duration: number, easing = 'linear') {
  return element.animate(frames, { duration, easing, fill: 'forwards' }).finished;
}

async function waitForQuiet() {
  const limit = performance.now() + QUIET_LIMIT;
  while (performance.now() < Math.min(limit, lastPressedAt + QUIET_TIME)) await sleep(50);
}

function sleep(milliseconds: number) {
  return new Promise((resolve) => window.setTimeout(resolve, milliseconds));
}

function nextFrame() {
  return new Promise((resolve) => requestAnimationFrame(resolve));
}

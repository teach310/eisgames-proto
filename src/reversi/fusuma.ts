import type Phaser from 'phaser';
import { prefersReducedMotion } from '../common';
import { animate, changeSceneBehind, createCurtainLayer } from '../sceneChange';
import { playSlide, playTone } from '../sound';
import { ball, cloud, paper, toCssImage, waves } from './washiArt';

// メニューとリバーシの間の、全画面の切り替え。左右からふすまが閉まり、閉まっている間に画面を入れ替えて、また開く。
// 切り替えの進め方は sceneChange.ts、見た目は index.html の CSS にある。

/** かかる時間（ミリ秒）。hold は、閉まったままの長さ。 */
const TIMES = {
  enter: { close: 420, hold: 200, open: 520 },
  leave: { close: 260, hold: 80, open: 320 },
};
const FADE = 160;

let doors: HTMLElement | null = null;

/** ふすまを先に作っておき、動き出しで引っかからないようにする。 */
export function prepareFusuma(): HTMLElement {
  if (doors) return doors;
  doors = createCurtainLayer('fusuma');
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
  return doors;
}

/** ふすまを閉めて、シーンを切り替えて、開ける。動いている間にもう一度呼ばれても、何もしない。 */
export function changeSceneBehindFusuma(scene: Phaser.Scene, key: string, kind: keyof typeof TIMES) {
  const times = TIMES[kind];
  const getCurtain = () => {
    const layer = prepareFusuma();
    return {
      layer,
      close: (from: Phaser.Scene) => close(from, layer, times.close),
      hold: times.hold,
      open: (to: Phaser.Scene) => open(to, layer, times.open),
    };
  };
  return changeSceneBehind(getCurtain, scene, key);
}

async function close(scene: Phaser.Scene, layer: HTMLElement, duration: number) {
  if (prefersReducedMotion()) {
    await animate(layer, [{ opacity: 0 }, { opacity: 1 }], FADE);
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
    await animate(layer, [{ opacity: 1 }, { opacity: 0 }], FADE);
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
      return animate(door, [from, to].map((x) => ({ transform: `translateX(${sign}${x})` })), duration, easing);
    }),
  );
}

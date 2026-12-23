import type Phaser from 'phaser';
import { prefersReducedMotion } from '../common';
import { at } from '../machigai/brush';
import { animate, changeSceneBehind, createCurtainLayer } from '../sceneChange';
import { paintFittedFace } from './monsterFaces';
import { playPop, playSplit, playSqueeze } from './sounds';

// メニューとがったいモンスターの間の、全画面の切り替え。左右から大きなモンスターが来て、むにゅっとくっつき、
// ぽんっと離れると、次の画面になっている。切り替えの進め方は sceneChange.ts、色と形は index.html の CSS にある。

/** かかる時間（ミリ秒）。hold は、くっついたままの長さ。 */
const TIMES = {
  enter: { close: 460, hold: 300, open: 460 },
  leave: { close: 320, hold: 100, open: 340 },
};
const FADE = 160;
const FACE_SIZE = 420;

interface Side {
  element: HTMLElement;
  /** 左が -1、右が 1 */
  direction: -1 | 1;
}

let layer: HTMLElement | null = null;
let sides: Side[] = [];

function prepareLayer() {
  if (layer) return layer;
  layer = createCurtainLayer('squish-curtain');
  sides = ([[-1, 2, 'left'], [1, 3, 'right']] as const).map(([direction, number, className]) => {
    const element = document.createElement('div');
    element.className = className;
    element.append(drawFace(number, -direction));
    layer!.append(element);
    return { element, direction };
  });
  return layer;
}

/** aim は、ひとみを寄せる向き。となりの子のほうを見る。 */
function drawFace(number: number, aim: number) {
  const canvas = document.createElement('canvas');
  canvas.width = FACE_SIZE;
  canvas.height = FACE_SIZE;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    // ほおが絵の端で切れないように、左右をあける。
    at(ctx, FACE_SIZE / 2, FACE_SIZE / 2, () => paintFittedFace(ctx, number, 'squish', aim, FACE_SIZE * 0.66, FACE_SIZE * 0.8));
  }
  return canvas;
}

/** 2 匹で隠して、シーンを切り替えて、また見せる。 */
export function changeSceneBehindSquish(scene: Phaser.Scene, key: string, kind: keyof typeof TIMES) {
  const times = TIMES[kind];
  const getCurtain = () => {
    const element = prepareLayer();
    return {
      layer: element,
      close: async (from: Phaser.Scene) => {
        if (prefersReducedMotion()) return fade(element, 0, 1);
        window.setTimeout(() => playSqueeze(from), times.close * 0.45);
        await move([[-1, 0], [-0.02, 0.62], [-0.05, 0.8], [0, 1]], times.close, [1, 1, 0.9, 1]);
      },
      hold: times.hold,
      open: async (to: Phaser.Scene) => {
        if (prefersReducedMotion()) return fade(element, 1, 0);
        if (kind === 'enter') playPop(to);
        else playSplit(to);
        await move([[0, 0], [-0.02, 0.28], [-1, 1]], times.open, [1, 0.88, 1]);
      },
    };
  };
  return changeSceneBehind(getCurtain, scene, key);
}

/** 左右の体を動かす。places は [外側への離れ方, 時刻] で、離れ方は 0 でくっつき、-1 で画面の外。widths は、横のつぶれ方。 */
function move(places: [number, number][], duration: number, widths: number[]) {
  return Promise.all(
    sides.map(({ element, direction }) => {
      const frames = places.map(([away, offset], i) => ({
        transform: `translateX(${-away * direction * 108}%) scale(${widths[i]}, ${2 - widths[i]})`,
        offset,
        easing: i === 0 ? 'cubic-bezier(0.5, 0, 0.8, 0.6)' : 'ease-in-out',
      }));
      return animate(element, frames, duration);
    }),
  );
}

async function fade(element: HTMLElement, from: number, to: number) {
  await animate(element, [{ opacity: from }, { opacity: to }], FADE);
}

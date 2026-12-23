import type Phaser from 'phaser';
import { prefersReducedMotion } from '../common';
import { animate, changeSceneBehind, createCurtainLayer, nextFrame } from '../sceneChange';
import { playTone } from '../sound';
import { type Ctx, draw, face, line, oval } from './brush';

// メニューとまちがいさがしの間の、全画面の切り替え。大きな虫めがねが縮んできて、のぞいていた画面が見えなくなり、
// 次の画面をのぞきながら、また大きく広がる。切り替えの進め方は sceneChange.ts にある。

/** かかる時間（ミリ秒）。hold は、隠したままの長さ。 */
const TIMES = {
  enter: { close: 480, hold: 260, open: 560 },
  leave: { close: 320, hold: 80, open: 380 },
};
const FADE = 160;
/** 一番小さいときの、レンズの半径。画面の短いほうの辺に対する割合 */
const SMALLEST = 0.2;

let layer: HTMLElement | null = null;
let ctx: Ctx | null = null;

function prepareLayer() {
  if (layer) return layer;
  layer = createCurtainLayer('lens-curtain');
  const canvas = document.createElement('canvas');
  layer.append(canvas);
  ctx = canvas.getContext('2d');
  return layer;
}

/** 虫めがねで隠して、シーンを切り替えて、また見せる。 */
export function changeSceneBehindLens(scene: Phaser.Scene, key: string, kind: keyof typeof TIMES) {
  const times = TIMES[kind];
  const getCurtain = () => {
    const element = prepareLayer();
    return {
      layer: element,
      close: async (from: Phaser.Scene) => {
        [659, 587, 523].forEach((frequency, i) => playTone(from, frequency, 0.14, i * 0.09));
        await move(element, times.close, 1, 0);
      },
      hold: times.hold,
      open: async (to: Phaser.Scene) => {
        [523, 659, 880].forEach((frequency, i) => playTone(to, frequency, 0.14, i * 0.09));
        await move(element, times.open, 0, 1);
      },
    };
  };
  return changeSceneBehind(getCurtain, scene, key);
}

/** 開き具合を from から to まで変える。0 は全部隠れていて、1 は全部見えている。 */
async function move(element: HTMLElement, duration: number, from: number, to: number) {
  if (prefersReducedMotion()) {
    drawCurtain(0);
    await animate(element, [{ opacity: from === 0 ? 1 : 0 }, { opacity: to === 0 ? 1 : 0 }], FADE);
    return;
  }
  drawCurtain(from);
  const start = performance.now();
  for (let ratio = 0; ratio < 1; ) {
    await nextFrame();
    ratio = Math.min(1, (performance.now() - start) / duration);
    drawCurtain(from + (to - from) * ratio);
  }
}

function drawCurtain(openness: number) {
  if (!ctx) return;
  const { canvas } = ctx;
  const { innerWidth: width, innerHeight: height } = window;
  const pixels = Math.min(window.devicePixelRatio, 1.5);
  if (canvas.width !== Math.round(width * pixels) || canvas.height !== Math.round(height * pixels)) {
    canvas.width = Math.round(width * pixels);
    canvas.height = Math.round(height * pixels);
  }
  ctx.setTransform(pixels, 0, 0, pixels, 0, 0);
  ctx.clearRect(0, 0, width, height);
  if (openness >= 1) return;

  const short = Math.min(width, height);
  const smallest = short * SMALLEST;
  const largest = Math.hypot(width, height) / 2 + short * 0.12;
  // 最初の 2 割で、レンズの中の顔が消えて（出て）、残りで大きさが変わる。
  const grow = Math.max(0, (openness - 0.2) / 0.8);
  const radius = smallest + (largest - smallest) * grow ** 2;
  const cover = 1 - Math.min(1, openness / 0.2);

  ctx.fillStyle = '#ffd95a';
  ctx.fillRect(0, 0, width, height);
  const step = short / 6;
  for (let row = 0; row * step < height + step; row++) {
    for (let x = (row % 2) * step * 0.5; x < width + step; x += step) draw(ctx, oval(x, row * step, step * 0.13), 'rgba(255, 255, 255, 0.55)');
  }
  const { x, y } = { x: width / 2, y: height / 2 };
  ctx.lineCap = 'round';
  const handle = `M${x + radius * 0.8} ${y + radius * 0.8}L${x + radius * 1.6} ${y + radius * 1.6}`;
  line(ctx, handle, '#8a4b00', smallest * 0.66);
  line(ctx, handle, '#f0476a', smallest * 0.44);
  line(ctx, oval(x, y, radius), '#8a4b00', smallest * 0.46);
  line(ctx, oval(x, y, radius), '#ffc928', smallest * 0.26);

  // レンズの中だけ、下の画面が見える。
  const lens = oval(x, y, radius - smallest * 0.2);
  ctx.globalCompositeOperation = 'destination-out';
  draw(ctx, lens, '#000000');
  ctx.globalCompositeOperation = 'source-over';
  if (cover === 0) return;
  ctx.globalAlpha = cover;
  draw(ctx, lens, '#c9f1ff');
  draw(ctx, oval(x - radius * 0.42, y - radius * 0.48, radius * 0.2, radius * 0.11, -0.6), '#ffffff');
  face(ctx, x, y - radius * 0.06, radius * 0.32, { size: radius * 0.15, mouth: 'laugh', drop: radius * 0.32 });
  ctx.globalAlpha = 1;
}

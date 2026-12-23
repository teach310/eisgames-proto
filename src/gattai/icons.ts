import { at, box, type Ctx, draw, line, oval, star } from '../machigai/brush';
import { MONSTERS, paintBelly, paintMonster } from './monsterArt';
import { paintFittedFace } from './monsterFaces';

// ボタンや演出に使う小さな絵。paintMenuPicture のほかは、真ん中が (0, 0)。

export const FONT = '"Hiragino Sans", "Noto Sans JP", "Yu Gothic", Meiryo, sans-serif';

/** 白い縁の付いた、大きな数字や記号。高さ 100 の枠に収まる。 */
export function paintNumeral(ctx: Ctx, text: string, color: string, edge = '#ffffff') {
  ctx.font = `900 88px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = 'rgba(70, 40, 90, 0.28)';
  ctx.lineWidth = 24;
  ctx.strokeText(text, 0, 34);
  ctx.strokeStyle = edge;
  ctx.lineWidth = 17;
  ctx.strokeText(text, 0, 32);
  ctx.fillStyle = color;
  ctx.fillText(text, 0, 32);
}

/** 点の上に重ねる、数えた数。点の色が見えるように、縁は細くする。 */
export function paintCount(ctx: Ctx, count: number) {
  ctx.font = `900 ${count < 10 ? 78 : 62}px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = 'rgba(40, 20, 60, 0.6)';
  ctx.lineWidth = 9;
  const y = count < 10 ? 28 : 22;
  ctx.strokeText(String(count), 0, y);
  ctx.fillStyle = '#ffffff';
  ctx.fillText(String(count), 0, y);
}

/** 図鑑の本 */
export function paintBook(ctx: Ctx) {
  draw(ctx, box(-40, -34, 80, 72, 10), '#8a5a2b', '#4a2a10', 4);
  draw(ctx, 'M0 -26C-12 -36 -28 -34 -35 -30V30C-26 26 -12 26 0 34Z', '#fffdf5', '#4a2a10', 4);
  draw(ctx, 'M0 -26C12 -36 28 -34 35 -30V30C26 26 12 26 0 34Z', '#fff4d6', '#4a2a10', 4);
  for (const [x, y, color] of [[-24, -10, '#e0357a'], [-11, -8, '#e0357a'], [-24, 8, '#1677d2'], [-11, 10, '#1677d2']] as const) draw(ctx, oval(x, y, 5.5), color);
  draw(ctx, star(18, 0, 12, 6), '#ffb300');
}

/** 指さす手。指の先が (0, 0) */
export function paintHand(ctx: Ctx) {
  const shape = 'M0 0C9 0 13 6 13 14V44C20 38 31 40 33 48C41 45 51 49 51 58V82C51 104 36 116 14 116H6C-10 116 -18 110 -26 98L-43 74C-49 64 -38 54 -28 61L-13 73V14C-13 6 -9 0 0 0Z';
  draw(ctx, shape, 'rgba(60, 40, 60, 0.22)');
  at(ctx, 0, -4, () => {
    draw(ctx, shape, '#ffffff', '#4b3a5a', 6);
    line(ctx, 'M13 44V62M33 50V64', '#4b3a5a', 4);
  });
}

export function paintHeart(ctx: Ctx) {
  draw(ctx, 'M0 32C-46 2 -38 -34 -14 -32C-5 -31 0 -22 0 -16C0 -22 5 -31 14 -32C38 -34 46 2 0 32Z', '#ff5c8d', '#ffffff', 7);
}

export function paintStar(ctx: Ctx, color = '#ffd43b') {
  draw(ctx, star(0, 0, 38, 19), color, '#ffffff', 7);
}

/** 点が光るときの、まわりの光 */
export function paintGlow(ctx: Ctx) {
  const light = ctx.createRadialGradient(0, 0, 8, 0, 0, 48);
  light.addColorStop(0, 'rgba(255, 255, 255, 1)');
  light.addColorStop(0.4, 'rgba(255, 240, 130, 0.9)');
  light.addColorStop(1, 'rgba(255, 220, 80, 0)');
  draw(ctx, oval(0, 0, 48), light);
}

/** 選んだ子の足もとの光の輪 */
export function paintRing(ctx: Ctx) {
  draw(ctx, oval(0, 0, 44), 'rgba(255, 255, 255, 0.55)');
  line(ctx, oval(0, 0, 42), '#ffffff', 9);
  line(ctx, oval(0, 0, 42), '#ffb300', 4.5);
}

/** ページをめくる三角。右向き */
export function paintArrow(ctx: Ctx) {
  draw(ctx, 'M-18 -26L22 0L-18 26Z', '#8436d6', '#8436d6', 12);
}

/** 図鑑の作り方がうまった印の星。まだなら、うすい形だけ */
export function paintMark(ctx: Ctx, isOn: boolean) {
  draw(ctx, star(0, 0, 44, 23), isOn ? '#ffc21a' : '#efe7f5', isOn ? '#b36b00' : '#cbbbd8', 5);
}

export const BLEND_WIDTH = 366;
export const BLEND_HEIGHT = 278;
/** 合体の途中の、点の大きさの倍率と、並びの真ん中の高さ */
export const BLEND_DOTS = 1.55;
export const BLEND_BELLY = -92;

/** 合体の途中の、2 匹がむにゅっとくっついた姿。足もとの真ん中が (0, 0) */
export function paintBlend(ctx: Ctx, left: number, right: number) {
  const [a, b] = [MONSTERS[left], MONSTERS[right]];
  const mix = ctx.createLinearGradient(-BLEND_WIDTH / 2, 0, BLEND_WIDTH / 2, 0);
  mix.addColorStop(0.15, a.color);
  mix.addColorStop(0.5, '#fff0b8');
  mix.addColorStop(0.85, b.color);
  const shape = 'M-92 -270C-54 -272 -24 -262 0 -248C24 -262 54 -272 92 -270C152 -262 180 -206 180 -116C180 -34 146 0 0 0C-146 0 -180 -34 -180 -116C-180 -206 -152 -262 -92 -270Z';
  draw(ctx, shape, mix, '#5a3a6e', 6, () => {
    draw(ctx, oval(-112, -226, 34, 15, -0.5), 'rgba(255, 255, 255, 0.5)');
    draw(ctx, oval(52, -236, 26, 11, -0.4), 'rgba(255, 255, 255, 0.4)');
  });
  at(ctx, 0, BLEND_BELLY, () => paintBelly(ctx, left + right, 0, '#ffc94d'), { scale: BLEND_DOTS });
  const rows = left + right > 5 ? 2 : 1;
  const face = rows === 2 ? { y: -214, height: 78 } : { y: -196, height: 100 };
  // 顔の大きさをそろえて、2 匹の目がそれぞれ分かるように、開けたまま、おたがいを見る。
  for (const [side, number] of [[-1, left], [1, right]] as const) {
    at(ctx, side * 82, face.y, () => paintFittedFace(ctx, number, 'squish', -side, 124, face.height), { angle: -side * 0.06 });
  }
}

/** メニューのボタンの絵。2 匹がくっつこうとしているところ。大きさは 500 x 400 */
export function paintMenuPicture(ctx: Ctx) {
  const sky = ctx.createLinearGradient(0, 0, 0, 400);
  sky.addColorStop(0, '#bfe9ff');
  sky.addColorStop(1, '#fff1f7');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 500, 400);
  draw(ctx, 'M-20 290C90 230 180 262 260 280C350 300 430 240 520 270V420H-20Z', '#b5e77f');
  draw(ctx, 'M-20 340C120 300 330 310 520 338V420H-20Z', '#96d966');
  at(ctx, 128, 362, () => paintMonster(ctx, 3, { mood: 'joy' }), { scale: 1.16, angle: 0.06 });
  at(ctx, 366, 362, () => paintMonster(ctx, 5, { mood: 'joy' }), { scale: 1.05, angle: -0.06 });
  at(ctx, 240, 78, () => paintHeart(ctx), { scale: 1.15 });
  at(ctx, 196, 42, () => paintStar(ctx), { scale: 0.5 });
  at(ctx, 290, 40, () => paintStar(ctx), { scale: 0.6 });
}

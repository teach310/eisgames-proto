// まちがいさがしの絵を描く道具。形を 1 つずつ、塗り、内側の影、縁の順に重ねて、絵本のような厚みを出す。

export type Ctx = CanvasRenderingContext2D;
type Fill = string | CanvasGradient;
type Shape = Path2D | string;

export const INK = '#3b2a3a';
const SHADE = 'rgba(40, 20, 70, 0.14)';
const LIGHT = 'rgba(255, 255, 255, 0.38)';
const CHEEK = 'rgba(255, 110, 110, 0.5)';

/** SVG と同じ書き方の形。同じ形は 1 度だけ読み取って使い回す。 */
const paths = new Map<string, Path2D>();
function toPath(shape: Shape): Path2D {
  if (typeof shape !== 'string') return shape;
  const path = paths.get(shape) ?? new Path2D(shape);
  paths.set(shape, path);
  return path;
}

/** 形を 1 つ描く。inside は、形からはみ出さずに、縁の下に描くもの。 */
export function draw(ctx: Ctx, shape: Shape, fill: Fill, edge?: string, width = 4, inside?: () => void) {
  const path = toPath(shape);
  ctx.fillStyle = fill;
  ctx.fill(path);
  if (inside) {
    ctx.save();
    ctx.clip(path);
    inside();
    ctx.restore();
  }
  if (edge) line(ctx, path, edge, width);
}

export function line(ctx: Ctx, shape: Shape, color: string, width: number) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.stroke(toPath(shape));
}

export function oval(x: number, y: number, rx: number, ry = rx, angle = 0): Path2D {
  const path = new Path2D();
  path.ellipse(x, y, rx, ry, angle, 0, Math.PI * 2);
  return path;
}

export function box(x: number, y: number, width: number, height: number, radius: number | number[] = 0): Path2D {
  const path = new Path2D();
  path.roundRect(x, y, width, height, radius);
  return path;
}

export function star(x: number, y: number, outer: number, inner = outer * 0.5, points = 5, angle = 0): Path2D {
  const path = new Path2D();
  for (let i = 0; i < points * 2; i++) {
    const radius = i % 2 === 0 ? outer : inner;
    const turn = angle + (i / (points * 2)) * Math.PI * 2 - Math.PI / 2;
    path.lineTo(x + radius * Math.cos(turn), y + radius * Math.sin(turn));
  }
  path.closePath();
  return path;
}

/** (x, y) を真ん中にして描く。flip なら左右を逆にする。 */
export function at(ctx: Ctx, x: number, y: number, paint: () => void, { scale = 1, angle = 0, flip = false } = {}) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(flip ? -scale : scale, scale);
  paint();
  ctx.restore();
}

/** 上から下へ変わる色。colors は等間隔に並べる。 */
export function fade(ctx: Ctx, top: number, bottom: number, ...colors: string[]): CanvasGradient {
  const gradient = ctx.createLinearGradient(0, top, 0, bottom);
  colors.forEach((color, i) => gradient.addColorStop(i / (colors.length - 1), color));
  return gradient;
}

/** ふんわりした光。draw の inside や、背景で使う。 */
export function glow(ctx: Ctx, x: number, y: number, radius: number, color: string, clear: string) {
  const gradient = ctx.createRadialGradient(x, y, 0, x, y, radius);
  gradient.addColorStop(0, color);
  gradient.addColorStop(1, clear);
  ctx.fillStyle = gradient;
  ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
}

/** 丸いものの下側の影と、左上のつや。draw の inside で使う。 */
export function round(ctx: Ctx, x: number, y: number, rx: number, ry = rx) {
  // 大きな丸から、左上にずらした丸を抜いて、三日月の形の影にする。
  const shade = new Path2D();
  shade.ellipse(x, y, rx * 1.3, ry * 1.3, 0, 0, Math.PI * 2);
  shade.ellipse(x - rx * 0.14, y - ry * 0.2, rx * 1.02, ry * 1.02, 0, 0, Math.PI * 2);
  ctx.fillStyle = SHADE;
  ctx.fill(shade, 'evenodd');
  draw(ctx, oval(x - rx * 0.42, y - ry * 0.55, rx * 0.26, ry * 0.15, -0.5), LIGHT);
}

/** 地面に落ちる影 */
export function groundShadow(ctx: Ctx, x: number, y: number, rx: number, ry = rx * 0.18) {
  draw(ctx, oval(x, y, rx, ry), 'rgba(40, 30, 60, 0.18)');
}

type Eyes = 'open' | 'closed' | 'happy';
type Mouth = 'smile' | 'laugh' | 'surprised' | 'sad' | 'none';

/** 顔。真ん中が (x, y) で、gap は真ん中から目までの幅。 */
export function face(
  ctx: Ctx,
  x: number,
  y: number,
  gap: number,
  { eyes = 'open', mouth = 'smile', size = gap * 0.32, drop = gap * 0.75, cheeks = true }: {
    eyes?: Eyes;
    mouth?: Mouth;
    size?: number;
    /** 目から口までの高さ */
    drop?: number;
    cheeks?: boolean;
  } = {},
) {
  const width = Math.max(3, size * 0.42);
  for (const side of [-1, 1]) {
    const eyeX = x + side * gap;
    if (cheeks) draw(ctx, oval(eyeX + side * size * 0.7, y + drop * 0.75, size * 1.05, size * 0.68), CHEEK);
    if (eyes === 'open') {
      draw(ctx, oval(eyeX, y, size, size * 1.2), INK);
      draw(ctx, oval(eyeX - size * 0.3, y - size * 0.45, size * 0.4), '#ffffff');
      draw(ctx, oval(eyeX + size * 0.35, y + size * 0.45, size * 0.2), '#ffffff');
    } else {
      const bend = eyes === 'happy' ? -size * 1.3 : size * 1.3;
      const path = new Path2D();
      path.moveTo(eyeX - size * 1.15, y);
      path.quadraticCurveTo(eyeX, y + bend, eyeX + size * 1.15, y);
      line(ctx, path, INK, width);
    }
  }
  const mouthY = y + drop;
  const half = gap * 0.42;
  const path = new Path2D();
  if (mouth === 'smile' || mouth === 'sad') {
    const bend = mouth === 'smile' ? half * 0.95 : -half * 0.95;
    path.moveTo(x - half, mouthY - bend * 0.3);
    path.quadraticCurveTo(x, mouthY + bend, x + half, mouthY - bend * 0.3);
    line(ctx, path, INK, width);
  } else if (mouth === 'laugh') {
    path.moveTo(x - half * 1.25, mouthY - half * 0.35);
    path.quadraticCurveTo(x, mouthY + half * 0.05, x + half * 1.25, mouthY - half * 0.35);
    path.bezierCurveTo(x + half * 1.1, mouthY + half * 1.6, x - half * 1.1, mouthY + half * 1.6, x - half * 1.25, mouthY - half * 0.35);
    draw(ctx, path, '#8e2440', INK, width * 0.8, () => draw(ctx, oval(x, mouthY + half * 1.15, half * 0.75, half * 0.6), '#ff7d8e'));
  } else if (mouth === 'surprised') {
    draw(ctx, oval(x, mouthY + half * 0.5, half * 0.62, half * 0.85), '#8e2440', INK, width * 0.8);
  }
}

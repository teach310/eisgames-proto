import { blink, type Motion } from './motion';

// まちがいさがしの絵を描く道具。形を 1 つずつ、塗り、内側の影、縁の順に重ねて、絵本のような厚みを出す。

export type Ctx = CanvasRenderingContext2D;
type Fill = string | CanvasGradient;
/** 形の名前。SVG の path と同じ書き方の文字か、oval・box・star・trace が返すもの */
type Shape = string;

export const INK = '#3b2a3a';
const SHADE = 'rgba(40, 20, 70, 0.14)';
const LIGHT = 'rgba(255, 255, 255, 0.38)';
const CHEEK = 'rgba(255, 110, 110, 0.5)';

/** 絵を、動く部品ごとに分けて描くための受け口（layering.ts）。ないときは、全部を 1 枚に、止まった形で描く。 */
export interface PartsPainter {
  /** 今の部品は描かなくてよい */
  isSkipping: boolean;
  /** 何かを描いた。what は、描いたものが同じなら同じになる印 */
  noteDrawing: (...what: unknown[]) => void;
  place: (x: number, y: number, angle: number, scaleX: number, scaleY: number, paint: () => void) => void;
  move: (motions: readonly Motion[], paint: () => void) => void;
}

let parts: PartsPainter | null = null;

/** paint で描く絵を、painter で部品に分ける。 */
export function paintInParts(painter: PartsPainter, paint: () => void) {
  parts = painter;
  try {
    paint();
  } finally {
    parts = null;
  }
}

/**
 * paint で描いたものを、motions のとおりに動かす。中で呼ぶと、外の動きと一緒に動きながら、自分の動きもする。
 * draw の inside の中では呼ばない。
 */
export function moving(motions: Motion | readonly Motion[], paint: () => void) {
  if (parts) parts.move([motions].flat(), paint);
  else paint();
}

/** 同じ形は 1 度だけ作って使い回す。 */
const paths = new Map<Shape, Path2D>();
function toPath(shape: Shape): Path2D {
  const path = paths.get(shape) ?? new Path2D(shape);
  paths.set(shape, path);
  return path;
}

/** SVG の書き方では表しにくい形を作る。name は、ほかの形と重ならない名前にする。 */
export function trace(name: string, build: (path: Path2D) => void): Shape {
  if (!paths.has(name)) {
    const path = new Path2D();
    build(path);
    paths.set(name, path);
  }
  return name;
}

/** グラデーションの印。noteDrawing に渡す。 */
const gradientNames = new WeakMap<CanvasGradient, string>();
const nameOf = (fill: Fill) => (typeof fill === 'string' ? fill : gradientNames.get(fill));

/** 形を 1 つ描く。inside は、形からはみ出さずに、縁の下に描くもの。 */
export function draw(ctx: Ctx, shape: Shape, fill: Fill, edge?: string, width = 4, inside?: () => void) {
  parts?.noteDrawing('draw', shape, nameOf(fill), edge, width);
  if (parts?.isSkipping) {
    inside?.();
    return;
  }
  const path = toPath(shape);
  ctx.fillStyle = fill;
  ctx.fill(path);
  if (inside) {
    ctx.save();
    ctx.clip(path);
    inside();
    ctx.restore();
  }
  if (edge) line(ctx, shape, edge, width);
}

export function line(ctx: Ctx, shape: Shape, color: string, width: number) {
  parts?.noteDrawing('line', shape, color, width);
  if (parts?.isSkipping) return;
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.stroke(toPath(shape));
}

export function oval(x: number, y: number, rx: number, ry = rx, angle = 0): Shape {
  return trace(`oval ${x} ${y} ${rx} ${ry} ${angle}`, (path) => path.ellipse(x, y, rx, ry, angle, 0, Math.PI * 2));
}

export function box(x: number, y: number, width: number, height: number, radius: number | number[] = 0): Shape {
  return trace(`box ${x} ${y} ${width} ${height} ${radius}`, (path) => path.roundRect(x, y, width, height, radius));
}

export function star(x: number, y: number, outer: number, inner = outer * 0.5, points = 5, angle = 0): Shape {
  return trace(`star ${x} ${y} ${outer} ${inner} ${points} ${angle}`, (path) => {
    for (let i = 0; i < points * 2; i++) {
      const radius = i % 2 === 0 ? outer : inner;
      const turn = angle + (i / (points * 2)) * Math.PI * 2 - Math.PI / 2;
      path.lineTo(x + radius * Math.cos(turn), y + radius * Math.sin(turn));
    }
    path.closePath();
  });
}

/** (x, y) を真ん中にして描く。flip なら左右を逆にする。 */
export function at(ctx: Ctx, x: number, y: number, paint: () => void, { scale = 1, angle = 0, flip = false } = {}) {
  if (parts) {
    parts.place(x, y, angle, flip ? -scale : scale, scale, paint);
    return;
  }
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
  gradientNames.set(gradient, `fade ${top} ${bottom} ${colors}`);
  return gradient;
}

/** ふんわりした光。draw の inside や、背景で使う。 */
export function glow(ctx: Ctx, x: number, y: number, radius: number, color: string, clear: string) {
  parts?.noteDrawing('glow', x, y, radius, color, clear);
  if (parts?.isSkipping) return;
  const gradient = ctx.createRadialGradient(x, y, 0, x, y, radius);
  gradient.addColorStop(0, color);
  gradient.addColorStop(1, clear);
  ctx.fillStyle = gradient;
  ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
}

/** 丸いものの下側の影と、左上のつや。draw の inside で使う。 */
export function round(ctx: Ctx, x: number, y: number, rx: number, ry = rx) {
  parts?.noteDrawing('round', x, y, rx, ry);
  if (!parts?.isSkipping) {
    // 大きな丸から、左上にずらした丸を抜いて、三日月の形の影にする。
    const shade = new Path2D();
    shade.ellipse(x, y, rx * 1.3, ry * 1.3, 0, 0, Math.PI * 2);
    shade.ellipse(x - rx * 0.14, y - ry * 0.2, rx * 1.02, ry * 1.02, 0, 0, Math.PI * 2);
    ctx.fillStyle = SHADE;
    ctx.fill(shade, 'evenodd');
  }
  draw(ctx, oval(x - rx * 0.42, y - ry * 0.55, rx * 0.26, ry * 0.15, -0.5), LIGHT);
}

/** 地面に落ちる影 */
export function groundShadow(ctx: Ctx, x: number, y: number, rx: number, ry = rx * 0.18) {
  draw(ctx, oval(x, y, rx, ry), 'rgba(40, 30, 60, 0.18)');
}

/** まばたきをする目。paint は開いた目を描く。lids は、閉じたときの線の、真ん中の x と、幅の半分。 */
export function blinking(ctx: Ctx, y: number, phase: number, lids: readonly (readonly [x: number, half: number])[], paint: () => void, color = INK) {
  const { open, closed } = blink(y, phase);
  moving(open, paint);
  // 閉じた目は、動く絵だけに用意する。
  if (!parts) return;
  moving(closed, () => {
    for (const [x, half] of lids) line(ctx, `M${x - half} ${y}Q${x} ${y + half * 1.1} ${x + half} ${y}`, color, Math.max(3, half * 0.4));
  });
}

type Eyes = 'open' | 'closed' | 'happy';
type Mouth = 'smile' | 'laugh' | 'surprised' | 'sad' | 'none';

/** 顔。真ん中が (x, y) で、gap は真ん中から目までの幅。 */
export function face(
  ctx: Ctx,
  x: number,
  y: number,
  gap: number,
  { eyes = 'open', mouth = 'smile', size = gap * 0.32, drop = gap * 0.75, cheeks = true, blinkAt }: {
    eyes?: Eyes;
    mouth?: Mouth;
    size?: number;
    /** 目から口までの高さ */
    drop?: number;
    cheeks?: boolean;
    /** まばたきをする時期（0〜1）。付けなければ、しない。 */
    blinkAt?: number;
  } = {},
) {
  const width = Math.max(3, size * 0.42);
  if (cheeks) for (const side of [-1, 1]) draw(ctx, oval(x + side * (gap + size * 0.7), y + drop * 0.75, size * 1.05, size * 0.68), CHEEK);
  const paintEyes = () => [-1, 1].forEach((side) => {
    const eyeX = x + side * gap;
    if (eyes === 'open') {
      draw(ctx, oval(eyeX, y, size, size * 1.2), INK);
      draw(ctx, oval(eyeX - size * 0.3, y - size * 0.45, size * 0.4), '#ffffff');
      draw(ctx, oval(eyeX + size * 0.35, y + size * 0.45, size * 0.2), '#ffffff');
    } else {
      const bend = eyes === 'happy' ? -size * 1.3 : size * 1.3;
      line(ctx, `M${eyeX - size * 1.15} ${y}Q${eyeX} ${y + bend} ${eyeX + size * 1.15} ${y}`, INK, width);
    }
  });
  if (blinkAt === undefined) paintEyes();
  else blinking(ctx, y, blinkAt, [[x - gap, size * 1.1], [x + gap, size * 1.1]], paintEyes);
  const mouthY = y + drop;
  const half = gap * 0.42;
  if (mouth === 'smile' || mouth === 'sad') {
    const bend = mouth === 'smile' ? half * 0.95 : -half * 0.95;
    line(ctx, `M${x - half} ${mouthY - bend * 0.3}Q${x} ${mouthY + bend} ${x + half} ${mouthY - bend * 0.3}`, INK, width);
  } else if (mouth === 'laugh') {
    const [left, right, top, bottom] = [x - half * 1.25, x + half * 1.25, mouthY - half * 0.35, mouthY + half * 1.6];
    const path = `M${left} ${top}Q${x} ${mouthY + half * 0.05} ${right} ${top}C${x + half * 1.1} ${bottom} ${x - half * 1.1} ${bottom} ${left} ${top}`;
    draw(ctx, path, '#8e2440', INK, width * 0.8, () => draw(ctx, oval(x, mouthY + half * 1.15, half * 0.75, half * 0.6), '#ff7d8e'));
  } else if (mouth === 'surprised') {
    draw(ctx, oval(x, mouthY + half * 0.5, half * 0.62, half * 0.85), '#8e2440', INK, width * 0.8);
  }
}

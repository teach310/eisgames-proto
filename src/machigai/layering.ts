import type { Ctx, PartsPainter } from './brush';
import { paintInParts } from './brush';
import type { Motion } from './motion';
import type { Area, Picture } from './pictures/picture';
import { ART_HEIGHT, ART_WIDTH } from './pictures/picture';

// 絵を、一緒に動くものごとの「部品」に分ける。同じ paint を、部品の数と範囲を調べるときと、実際に描くときの 2 回呼ぶ。
// ふちの近くの部品がずれても切れ目が見えないように、絵の外側も少しだけ描いておく。

const MARGIN = 24;

/** 2x3 の行列。[a, b, c, d, e, f] で、x' = ax + cy + e、y' = bx + dy + f */
export type Matrix = readonly [number, number, number, number, number, number];
export const IDENTITY: Matrix = [1, 0, 0, 1, 0, 0];

/** b をしてから a をする行列 */
export function multiply(a: Matrix, b: Matrix): Matrix {
  return [
    a[0] * b[0] + a[2] * b[1],
    a[1] * b[0] + a[3] * b[1],
    a[0] * b[2] + a[2] * b[3],
    a[1] * b[2] + a[3] * b[3],
    a[0] * b[4] + a[2] * b[5] + a[4],
    a[1] * b[4] + a[3] * b[5] + a[5],
  ];
}

export function invert([a, b, c, d, e, f]: Matrix): Matrix {
  const size = a * d - b * c;
  return [d / size, -b / size, -c / size, a / size, (c * f - d * e) / size, (b * e - a * f) / size];
}

/** 一緒に動くものの集まり */
export interface Group {
  parent: Group | null;
  motions: readonly Motion[];
  /** この動きの座標から、絵の座標への変え方 */
  matrix: Matrix;
}

/**
 * 絵を描きながら、部品の変わり目で begin と end を呼ぶ。
 * begin は、絵の座標を ctx のどこに描くか（倍率と、ずらす長さ）を返す。描かなくてよい部品なら null を返す。
 */
function paintLayers(
  ctx: Ctx,
  picture: Picture,
  isChanged: (id: string) => boolean,
  begin: (index: number, group: Group) => { scale: number; x: number; y: number } | null,
  /** look は、描いたものの印。何も描いていなければ空 */
  end: (index: number, look: string) => void,
) {
  let index = -1;
  let look = '';
  let base: Matrix = IDENTITY;
  let matrix: Matrix = IDENTITY;
  let group: Group = { parent: null, motions: [], matrix };
  const applyMatrix = () => ctx.setTransform(...multiply(base, matrix));
  const open = () => {
    index += 1;
    look = '';
    const target = begin(index, group);
    painter.isSkipping = !target;
    if (target) base = [target.scale, 0, 0, target.scale, target.x, target.y];
    applyMatrix();
  };
  const painter: PartsPainter = {
    isSkipping: false,
    noteDrawing: (...what) => void (look += `${matrix}|${what}\n`),
    place: (x, y, angle, scaleX, scaleY, paint) => {
      const before = matrix;
      const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
      matrix = multiply(before, [cos * scaleX, sin * scaleX, -sin * scaleY, cos * scaleY, x, y]);
      applyMatrix();
      paint();
      matrix = before;
      applyMatrix();
    },
    move: (motions, paint) => {
      const outer = group;
      end(index, look);
      group = { parent: outer, motions, matrix };
      open();
      paint();
      end(index, look);
      group = outer;
      open();
    },
  };
  open();
  paintInParts(painter, () => picture.paint(ctx, isChanged));
  end(index, look);
}

/** 範囲を調べるときの細かさ。絵の長さ STEP を 1 画素で描く。 */
const STEP = 4;
const COLUMNS = (ART_WIDTH + MARGIN * 2) / STEP;
const ROWS = (ART_HEIGHT + MARGIN * 2) / STEP;

/** 小さく描いて調べた、部品の範囲 */
interface Extent {
  /** 絵の中で、描いてある範囲 */
  bounds: Area;
  /** その範囲に、何か描いてあるかどうか */
  hasInk: (area: Area) => boolean;
}

export interface Layer extends Extent {
  /** paintLayers での番号 */
  index: number;
  group: Group;
  /** 見た目の印。描き方がすべて同じなら、同じになる。 */
  look: string;
}

/** 見た目の印ごとの範囲。小さくても描くのには時間がかかるので、同じ部品は 1 度だけ調べる。 */
const extents = new Map<string, Extent | null>();
let probe: Ctx | null = null;

/** 絵が、どんな部品でできているかを調べる。奥から順に返す。 */
export function measureLayers(picture: Picture, isChanged: (id: string) => boolean): Layer[] {
  if (!probe) {
    const canvas = document.createElement('canvas');
    canvas.width = COLUMNS;
    canvas.height = ROWS;
    probe = canvas.getContext('2d', { willReadFrequently: true })!;
  }
  const ctx = probe;
  const groups: Group[] = [];
  const looks: string[] = [];
  paintLayers(
    ctx,
    picture,
    isChanged,
    (index, group) => {
      groups[index] = group;
      return null;
    },
    (index, look) => (looks[index] = look),
  );

  const unknown = new Map<number, Slot>();
  const slot = { x: 0, y: 0, width: COLUMNS, height: ROWS, left: -MARGIN / STEP, top: -MARGIN / STEP };
  looks.forEach((look, index) => {
    if (!look || extents.has(look)) return;
    extents.set(look, null);
    unknown.set(index, slot);
  });
  if (unknown.size > 0) {
    paintIntoSlots(ctx, picture, isChanged, 1 / STEP, unknown, (index) => {
      extents.set(looks[index], readExtent(new Uint32Array(ctx.getImageData(0, 0, COLUMNS, ROWS).data.buffer)));
      ctx.clearRect(0, 0, COLUMNS, ROWS);
    });
  }
  return looks.flatMap((look, index) => {
    const extent = look ? extents.get(look) : null;
    return extent ? [{ index, group: groups[index], look, ...extent }] : [];
  });
}

function readExtent(pixels: Uint32Array): Extent | null {
  let [left, top, right, bottom] = [COLUMNS, ROWS, -1, -1];
  for (let y = 0, i = 0; y < ROWS; y++) {
    for (let x = 0; x < COLUMNS; x++, i++) {
      if (pixels[i] === 0) continue;
      if (x < left) left = x;
      if (x > right) right = x;
      if (y < top) top = y;
      if (y > bottom) bottom = y;
    }
  }
  if (right < 0) return null;
  // 薄すぎて写らなかったふちが切れないように、1 画素ぶん広くとる。
  left = Math.max(left - 1, 0);
  top = Math.max(top - 1, 0);
  right = Math.min(right + 1, COLUMNS - 1);
  bottom = Math.min(bottom + 1, ROWS - 1);
  const width = right - left + 1;
  const height = bottom - top + 1;
  const ink = new Uint8Array(width * height);
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) ink[y * width + x] = pixels[(top + y) * COLUMNS + left + x] === 0 ? 0 : 1;
  const bounds = { x: left * STEP - MARGIN, y: top * STEP - MARGIN, width: width * STEP, height: height * STEP };
  return {
    bounds,
    hasInk: (area) => {
      // こちらも、まわりの 1 画素まで見る。
      const from = (value: number) => Math.max(Math.floor(value / STEP) - 1, 0);
      const to = (value: number, max: number) => Math.min(Math.floor(value / STEP) + 1, max - 1);
      for (let y = from(area.y - bounds.y); y <= to(area.y + area.height - bounds.y, height); y++) {
        for (let x = from(area.x - bounds.x); x <= to(area.x + area.width - bounds.x, width); x++) if (ink[y * width + x]) return true;
      }
      return false;
    },
  };
}

/** 描く場所。画素で数え、rect の左上が、絵の中の (left, top) 画素目になる。 */
export interface Slot {
  x: number;
  y: number;
  width: number;
  height: number;
  left: number;
  top: number;
}

/**
 * 部品を、それぞれの置き場所に描く。scale は、絵の長さ 1 を何画素で描くか。slots にない番号のものは描かない。
 * onPainted は、部品を 1 つ描き終わるたびに呼ぶ。
 */
export function paintIntoSlots(
  ctx: Ctx,
  picture: Picture,
  isChanged: (id: string) => boolean,
  scale: number,
  slots: ReadonlyMap<number, Slot>,
  onPainted?: (index: number) => void,
) {
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  paintLayers(
    ctx,
    picture,
    isChanged,
    (index) => {
      const slot = slots.get(index);
      if (!slot) return null;
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.beginPath();
      ctx.rect(slot.x, slot.y, slot.width, slot.height);
      ctx.clip();
      return { scale, x: slot.x - slot.left, y: slot.y - slot.top };
    },
    (index) => {
      if (!slots.has(index)) return;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      onPainted?.(index);
      ctx.restore();
    },
  );
}

/** 四角を、すき間をあけて、幅 width の中に並べる。返すのは、置いた場所と、全体の高さ。 */
export function packSlots(sizes: readonly { width: number; height: number }[], width: number, gap = 2) {
  const places: { x: number; y: number }[] = [];
  let [x, y, rowHeight] = [0, 0, 0];
  const order = sizes.map((_, i) => i).sort((a, b) => sizes[b].height - sizes[a].height);
  for (const i of order) {
    if (x > 0 && x + sizes[i].width > width) {
      x = 0;
      y += rowHeight + gap;
      rowHeight = 0;
    }
    places[i] = { x, y };
    x += sizes[i].width + gap;
    rowHeight = Math.max(rowHeight, sizes[i].height);
  }
  return { places, height: y + rowHeight };
}

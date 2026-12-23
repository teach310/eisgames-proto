import { type Place, type Size } from '../machigai/layout';
import { REQUEST_COUNT } from './requests';

// 画面の並べ方。長さは、画面の短いほうの辺を 720 とする（machigai/layout.ts の stageSize）。計算だけをして、描かない。

const EDGE = 16;
const BAR = 104;
export const SMALL_BUTTON = { width: 196, height: 88 };
const QUIT: Place = { x: EDGE + SMALL_BUTTON.width / 2, y: BAR / 2, ...SMALL_BUTTON };
const FRIENDS = REQUEST_COUNT;

const isTall = ({ width, height }: Size) => height >= width;
/** 左上と右下から、真ん中で表した四角を作る。 */
const between = (left: number, top: number, right: number, bottom: number): Place => ({
  x: (left + right) / 2,
  y: (top + bottom) / 2,
  width: right - left,
  height: bottom - top,
});

/** area に、count 個を、1 つずつが一番大きくなる列の数で並べる。aspect は、1 つ分の横 ÷ 縦。最後の段は真ん中に寄せる。 */
export function layOutGrid(area: Place, count: number, gap: number, aspect: number): Place[] {
  const options = Array.from({ length: count }, (_, i) => {
    const columns = i + 1;
    const rows = Math.ceil(count / columns);
    const width = (area.width - gap * (columns - 1)) / columns;
    const height = (area.height - gap * (rows - 1)) / rows;
    // 少しの差なら、段がそろうほうを選ぶ。
    const size = Math.min(width, height * aspect) * (count % columns === 0 ? 1.12 : 1);
    return { columns, rows, width: Math.min(width, height * aspect * 1.5), height: Math.min(height, (width / aspect) * 1.25), size };
  });
  const { columns, rows, width, height } = options.reduce((best, next) => (next.size > best.size ? next : best));
  return Array.from({ length: count }, (_, i) => {
    const row = Math.floor(i / columns);
    const inRow = Math.min(columns, count - row * columns);
    return {
      x: area.x + ((i % columns) - (inRow - 1) / 2) * (width + gap),
      y: area.y + (row - (rows - 1) / 2) * (height + gap),
      width,
      height,
    };
  });
}

export interface PlayLayout {
  quit: Place;
  /** おねがいの吹き出し。横長の画面では、縦に長い形になる */
  bubble: Place;
  /** モンスターがいる広場 */
  field: Place;
  /** 仲間が並ぶ場所 */
  shelf: Place[];
}

export function layOutPlay(stage: Size): PlayLayout {
  const { width, height } = stage;
  if (isTall(stage)) {
    // 高さに余裕があれば、吹き出しを「やめる」の下に大きく出す。
    const isRoomy = height >= 1200;
    const bubble = isRoomy ? between(60, BAR + 8, width - 60, BAR + 232) : between(QUIT.width + EDGE * 2.5, 12, width - EDGE, 186);
    const size = isRoomy ? 132 : 104;
    const top = bubble.y + bubble.height / 2 + 56;
    const bottom = height - size - EDGE;
    return { quit: QUIT, bubble, field: between(EDGE, top, width - EDGE, bottom), shelf: shelfRow(width / 2, height - size / 2 - 6, size) };
  }
  const side = Math.min(320, width * 0.29);
  const size = Math.min(128, (height - EDGE) / FRIENDS);
  const shelf = Array.from({ length: FRIENDS }, (_, i) => ({ x: width - size / 2 - 6, y: height / 2 + (i - (FRIENDS - 1) / 2) * size, width: size, height: size }));
  return {
    quit: QUIT,
    bubble: between(EDGE, BAR + 16, EDGE + side, Math.min(height - EDGE, BAR + 440)),
    field: between(EDGE * 2.5 + side, EDGE + 24, width - size - EDGE, height - EDGE),
    shelf,
  };
}

function shelfRow(x: number, y: number, size: number): Place[] {
  return Array.from({ length: FRIENDS }, (_, i) => ({ x: x + (i - (FRIENDS - 1) / 2) * size, y, width: size, height: size }));
}

export interface StartLayout {
  quit: Place;
  book: Place;
  title: { x: number; y: number; fontSize: number };
  choices: [Place, Place];
}

/** はじまりの画面。縦長なら上下に、横長なら左右に、2 つの大きなボタンを並べる。 */
export function layOutStart(stage: Size): StartLayout {
  const { width, height } = stage;
  const isRoomy = height >= 1200;
  const book = { x: width - EDGE - 118, y: BAR / 2 + 4, width: 236, height: 96 };
  const titleY = isTall(stage) ? (isRoomy ? 194 : 158) : 58;
  const room = isTall(stage) ? width - EDGE * 3 : width - (book.width + EDGE * 3) * 2;
  const title = { x: width / 2, y: titleY, fontSize: Math.min(78, room / 9.6) };
  const top = titleY + (isTall(stage) ? 74 : 72);
  const area = between(28, top, width - 28, height - 30);
  const gap = 30;
  if (isTall(stage)) {
    const each = Math.min((area.height - gap) / 2, 560);
    return { quit: QUIT, book, title, choices: [-1, 1].map((side) => ({ x: area.x, y: area.y + (side * (each + gap)) / 2, width: area.width, height: each })) as [Place, Place] };
  }
  const each = Math.min((area.width - gap) / 2, 700);
  return { quit: QUIT, book, title, choices: [-1, 1].map((side) => ({ x: area.x + (side * (each + gap)) / 2, y: area.y, width: each, height: area.height })) as [Place, Place] };
}

export interface BookLayout {
  back: Place;
  title: { x: number; y: number };
  /** 集めた数 */
  count: Place;
  cells: Place[];
}

export function layOutBook({ width, height }: Size, count: number): BookLayout {
  return {
    back: QUIT,
    title: { x: width / 2, y: BAR / 2 },
    count: { x: width - EDGE - 104, y: BAR / 2, width: 208, height: 76 },
    cells: layOutGrid(between(20, BAR + 14, width - 20, height - 22), count, 16, 1.05),
  };
}

export interface PageLayout {
  back: Place;
  previous: Place;
  next: Place;
  /** 大きく見せる子 */
  monster: Place;
  rows: Place[];
}

/** 図鑑の、1 匹のページ。縦長なら上に、横長なら左に子を出して、作り方を並べる。 */
export function layOutPage(stage: Size, rowCount: number): PageLayout {
  const { width, height } = stage;
  const arrow = { width: 104, height: 88 };
  const next = { x: width - EDGE - 52, y: BAR / 2, ...arrow };
  const previous = { ...next, x: next.x - 120 };
  const tall = isTall(stage);
  const monsterHeight = Math.min(400, height * 0.34);
  const monster = tall ? between(20, BAR, width - 20, BAR + monsterHeight) : between(20, BAR + 10, width * 0.42, height - 20);
  const area = tall ? between(40, BAR + monsterHeight + 24, width - 40, height - 24) : between(width * 0.44, BAR + 14, width - 30, height - 24);
  const gap = 16;
  const rowHeight = Math.min(150, (area.height - gap * 4) / 5);
  const rowWidth = Math.min(area.width, 660);
  const rows = Array.from({ length: rowCount }, (_, i) => ({
    x: area.x,
    y: (tall ? area.y - area.height / 2 + rowHeight / 2 : area.y - ((rowCount - 1) / 2) * (rowHeight + gap)) + i * (rowHeight + gap),
    width: rowWidth,
    height: rowHeight,
  }));
  return { back: QUIT, previous, next, monster, rows };
}

export interface ResultLayout {
  title: { x: number; y: number; fontSize: number };
  /** 踊る 5 匹の、足もとの真ん中と、1 匹に使える大きさ */
  dancers: Place[];
  /** 新しい作り方。なければ空 */
  recipes: Place[];
  recipesTitle: { x: number; y: number };
  again: Place;
  book: Place;
  games: Place;
}

export function layOutResult(stage: Size, recipeCount: number): ResultLayout {
  const { width, height } = stage;
  const tall = isTall(stage);
  const buttons = tall ? 262 : 124;
  const top = tall ? 132 : 96;
  const area = between(24, top, width - 24, height - buttons);
  const bandHeight = recipeCount === 0 ? 0 : tall ? Math.min(330, area.height * 0.36) : 158;
  const dance = between(24, top, width - 24, height - buttons - bandHeight);
  const rows = tall ? [3, 2] : [5];
  const stepX = Math.min(dance.width / rows[0], 270);
  const stepY = Math.min(dance.height / rows.length, 330);
  const dancers = rows.flatMap((count, row) =>
    Array.from({ length: count }, (_, i) => ({
      x: dance.x + (i - (count - 1) / 2) * stepX * (tall && row === 1 ? 1.15 : 1),
      y: dance.y + (row - (rows.length - 1) / 2) * stepY + stepY * 0.44,
      width: stepX,
      height: stepY,
    })),
  );
  const bandTop = height - buttons - bandHeight;
  const recipes = recipeCount === 0 ? [] : layOutGrid(between(30, bandTop + 58, width - 30, height - buttons - 14), recipeCount, 12, 2.4);
  const shared = { title: { x: width / 2, y: top / 2 + (tall ? 8 : 0), fontSize: tall ? 66 : 60 }, dancers, recipes, recipesTitle: { x: width / 2, y: bandTop + 28 } };
  if (tall) {
    const half = (width - EDGE * 3) / 2;
    const y = height - 72;
    return {
      ...shared,
      again: { x: width / 2, y: height - buttons + 70, width: width - 140, height: 122 },
      book: { x: EDGE + half / 2, y, width: half, height: 100 },
      games: { x: width - EDGE - half / 2, y, width: half, height: 100 },
    };
  }
  const y = height - buttons / 2;
  const small = Math.min(300, (width - EDGE * 4) * 0.3);
  const large = Math.min(380, width - EDGE * 4 - small * 2);
  return {
    ...shared,
    again: { x: width / 2, y, width: large, height: 104 },
    book: { x: width / 2 - (large + small) / 2 - EDGE, y, width: small, height: 94 },
    games: { x: width / 2 + (large + small) / 2 + EDGE, y, width: small, height: 94 },
  };
}

/** 広場の子の大きさの倍率。一番多いときでも、重ならずに散らばれるようにする。 */
export function monsterScale({ width, height }: Size, count: number) {
  return Math.min(1.25, Math.max(0.78, Math.sqrt((width * height) / count) / 285));
}

export interface Body {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** 広場の中で、ほかの子から一番離れた場所を選ぶ。場所は、体の真ん中。 */
export function findSpace(field: Place, others: readonly Body[], size: Size, random: () => number): { x: number; y: number } {
  let best = { x: field.x, y: field.y, room: -Infinity };
  for (let i = 0; i < 60; i++) {
    const x = field.x + (random() - 0.5) * Math.max(0, field.width - size.width);
    const y = field.y + (random() - 0.5) * Math.max(0, field.height - size.height);
    const room = Math.min(...others.map((other) => Math.hypot((other.x - x) / ((other.width + size.width) / 2), (other.y - y) / ((other.height + size.height) / 2))), 4);
    if (room > best.room) best = { x, y, room };
  }
  return { x: best.x, y: best.y };
}

/** 重なっている子どうしを、少しずつ離す。isFixed の子は動かさない。広場の外にも出さない。 */
export function spread(bodies: readonly (Body & { isFixed: boolean })[], field: Place, strength: number) {
  bodies.forEach((a, i) => {
    for (let j = i + 1; j < bodies.length; j++) {
      const b = bodies[j];
      const overX = (a.width + b.width) / 2 - Math.abs(a.x - b.x);
      const overY = (a.height + b.height) / 2 - Math.abs(a.y - b.y);
      if (overX <= 0 || overY <= 0) continue;
      const [main, other] = overX < overY ? (['x', 'y'] as const) : (['y', 'x'] as const);
      const push = Math.min(overX, overY) * strength;
      const move = (axis: 'x' | 'y', amount: number) => {
        if (!a.isFixed) a[axis] -= amount * (b.isFixed ? 1 : 0.5);
        if (!b.isFixed) b[axis] += amount * (a.isFixed ? 1 : 0.5);
      };
      // 重なりの浅い向きに離す。一列に詰まると動けなくなるので、もう片方の向きには、順番でたがい違いにずらす。
      move(main, push * (a[main] <= b[main] ? 1 : -1));
      if ((j - i) % 2 === 1) move(other, push * 0.35 * (i % 2 === 0 ? 1 : -1));
    }
  });
  for (const body of bodies) if (!body.isFixed) Object.assign(body, keepInside(body, field));
}

export function keepInside({ x, y, width, height }: Body, field: Place) {
  const limit = (value: number, center: number, room: number) => Math.min(Math.max(value, center - Math.max(0, room) / 2), center + Math.max(0, room) / 2);
  return { x: limit(x, field.x, field.width - width), y: limit(y, field.y, field.height - height) };
}

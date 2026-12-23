import { ART_HEIGHT, ART_WIDTH } from './pictures/picture';

// 画面の並べ方。画面の短いほうの辺を 720 とした長さで決める。ここでは計算だけをして、描かない。

export const SHORT_SIDE = 720;
/** 細長すぎる画面では、長いほうの辺をここまでにする。 */
const LONGEST_SIDE = SHORT_SIDE * 2.4;

export interface Size {
  width: number;
  height: number;
}

/** 真ん中が (x, y) の四角 */
export interface Place extends Size {
  x: number;
  y: number;
}

/** 画面の大きさ（px）から、並べるときの大きさを決める。 */
export function stageSize({ width, height }: Size): Size {
  const unit = SHORT_SIDE / Math.min(width, height);
  return { width: Math.min(width * unit, LONGEST_SIDE), height: Math.min(height * unit, LONGEST_SIDE) };
}

const EDGE = 16;
const GAP = 24;
const ASPECT = ART_WIDTH / ART_HEIGHT;

/** 2 枚の絵を、縦長なら上下、横長なら左右に、入る限り大きく並べる。 */
function layOutPair(area: Place, isTall: boolean): [Place, Place] {
  const gaps = isTall ? { x: 0, y: GAP } : { x: GAP, y: 0 };
  const width = Math.min((area.width - gaps.x) / (isTall ? 1 : 2), ((area.height - gaps.y) / (isTall ? 2 : 1)) * ASPECT);
  const height = width / ASPECT;
  const shift = isTall ? { x: 0, y: (height + GAP) / 2 } : { x: (width + GAP) / 2, y: 0 };
  return [
    { x: area.x - shift.x, y: area.y - shift.y, width, height },
    { x: area.x + shift.x, y: area.y + shift.y, width, height },
  ];
}

export const PLAY_BUTTON = { width: 196, height: 88 };
const BAR = 112;

export interface PlayLayout {
  pictures: [Place, Place];
  quit: Place;
  hint: Place;
  /** 見つけた数の印を並べる場所 */
  marks: Place;
}

/**
 * 遊ぶ画面。上に「やめる」と印と「ひんと」を 1 列に並べる。
 * 絵が小さくならずに済むなら、印と「ひんと」は下に置いて大きくする。
 */
export function layOutPlay(stage: Size): PlayLayout {
  const { width, height } = stage;
  const isTall = height >= width;
  const centerX = width / 2;
  const areaWithBars = (top: number, bottom: number): Place => ({
    x: centerX,
    y: top + (height - top - bottom) / 2,
    width: width - EDGE * 2,
    height: height - top - bottom,
  });
  const quit = { x: EDGE + PLAY_BUTTON.width / 2, y: BAR / 2 - 4, ...PLAY_BUTTON };

  const oneBar = layOutPair(areaWithBars(BAR, EDGE), isTall);
  const twoBars = layOutPair(areaWithBars(BAR, BAR + 48), isTall);
  if (twoBars[0].width < oneBar[0].width - 1) {
    const hint = { ...quit, x: width - quit.x };
    const marksWidth = width - (PLAY_BUTTON.width + EDGE * 2) * 2;
    return { pictures: oneBar, quit, hint, marks: { x: centerX, y: quit.y, width: marksWidth, height: BAR - 40 } };
  }
  const bottom = Math.max(...twoBars.map((place) => place.y + place.height / 2));
  const y = (bottom + height) / 2 - 6;
  const hint = { x: width - EDGE - 118, y, width: 236, height: 116 };
  const marksWidth = Math.min(width - hint.width - EDGE * 4, 560);
  // 横に広いときは、印を真ん中に置いても「ひんと」とぶつからない。
  const marksX = Math.min(centerX, width - hint.width - EDGE * 3 - marksWidth / 2);
  return { pictures: twoBars, quit, hint, marks: { x: marksX, y, width: marksWidth, height: 100 } };
}

export interface ResultLayout {
  title: { x: number; y: number; fontSize: number };
  pictures: [Place, Place];
  again: Place;
  others: Place;
  games: Place;
}

/** 終わりの画面。縦長ならボタンを 2 段に、横長なら 1 列に並べる。 */
export function layOutResult({ width, height }: Size): ResultLayout {
  const isTall = height >= width;
  const top = isTall ? 132 : 104;
  const bottom = isTall ? 284 : 136;
  const pictures = layOutPair({ x: width / 2, y: top + (height - top - bottom) / 2, width: width - EDGE * 2, height: height - top - bottom }, isTall);
  const title = { x: width / 2, y: pictures[0].y - pictures[0].height / 2 - top / 2, fontSize: isTall ? 68 : 60 };
  if (isTall) {
    const half = (width - EDGE * 3) / 2;
    return {
      title,
      pictures,
      again: { x: width / 2, y: height - bottom + 78, width: width - 140, height: 124 },
      others: { x: EDGE + half / 2, y: height - 74, width: half, height: 100 },
      games: { x: width - EDGE - half / 2, y: height - 74, width: half, height: 100 },
    };
  }
  const y = height - bottom / 2 - 4;
  const small = Math.min(300, (width - EDGE * 4) * 0.3);
  const large = Math.min(380, width - EDGE * 4 - small * 2);
  return {
    title,
    pictures,
    again: { x: width / 2, y, width: large, height: 108 },
    others: { x: width / 2 - (large + small) / 2 - EDGE, y, width: small, height: 96 },
    games: { x: width / 2 + (large + small) / 2 + EDGE, y, width: small, height: 96 },
  };
}

export interface SelectLayout {
  title: { x: number; y: number };
  quit: Place;
  cards: Place[];
}

/** 絵を選ぶ画面。縦長なら縦に、横長なら横に 3 枚並べる。 */
export function layOutSelect({ width, height }: Size, count: number): SelectLayout {
  const isTall = height >= width;
  // 縦長で高さに余裕があれば、題を「やめる」の下に大きく置く。
  const top = height >= 1200 ? 220 : 116;
  const quit = { x: EDGE + PLAY_BUTTON.width / 2, y: BAR / 2 - 4, ...PLAY_BUTTON };
  const title = height >= 1200 ? { x: width / 2, y: 154 } : { x: width / 2 + (isTall ? 96 : 0), y: quit.y };
  const gap = isTall ? 26 : 24;
  const side = isTall ? 24 : EDGE + 8;
  const areaHeight = height - top - 34;
  const cardWidth = isTall ? width - side * 2 : Math.min((width - side * 2 - gap * (count - 1)) / count, 470);
  const cardHeight = isTall ? Math.min((areaHeight - gap * (count - 1)) / count, 440) : Math.min(areaHeight, 540);
  const cards = Array.from({ length: count }, (_, i) => {
    const order = i - (count - 1) / 2;
    return {
      x: width / 2 + (isTall ? 0 : order * (cardWidth + gap)),
      y: top + areaHeight / 2 + (isTall ? order * (cardHeight + gap) : 0),
      width: cardWidth,
      height: cardHeight,
    };
  });
  return { title, quit, cards };
}

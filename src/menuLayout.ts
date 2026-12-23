import { CARD_DEPTH, CARD_EDGE, GAME_HEIGHT, GAME_WIDTH, PICTURE_HEIGHT, PICTURE_WIDTH } from './sizes';

// ゲームを選ぶ画面の、ボタンの並べ方。画面の形とゲームの数から、一番大きく出せる並びを選ぶ。計算だけをして、描かない。

export const CARD_WIDTH = PICTURE_WIDTH + CARD_EDGE * 2;
export const CARD_HEIGHT = PICTURE_HEIGHT + 130 + CARD_EDGE * 2;

/** ボタンを並べる範囲の、上の端と、画面の端までのすき間 */
const TOP = 400;
const MARGIN = { side: 40, bottom: 60 };
const GAP = 36;
/** 広い画面でも、題名より目立ちすぎない大きさにする。 */
const BIGGEST = 1;

/**
 * 画面（親の要素）の大きさから、ゲームの画面の幅を決める。
 * 高さはいつも 1280。横長の画面では、左右の余白まで使えるように幅だけを広げる。文字などの大きさは変わらない。
 */
export function menuWidth(parent: { width: number; height: number }) {
  if (parent.width <= 0 || parent.height <= 0) return GAME_WIDTH;
  return Math.max(GAME_WIDTH, Math.round((GAME_HEIGHT * parent.width) / parent.height));
}

/** ボタンの真ん中の場所と、大きさの倍率。x は、画面の真ん中を GAME_WIDTH / 2 とする。 */
export function layOutCards(count: number, width: number) {
  const area = { width: width - MARGIN.side * 2, height: GAME_HEIGHT - TOP - MARGIN.bottom };
  const fullHeight = CARD_HEIGHT + CARD_DEPTH;
  const options = Array.from({ length: count }, (_, i) => {
    const columns = i + 1;
    const rows = Math.ceil(count / columns);
    const roomX = (area.width - GAP * (columns - 1)) / columns;
    const roomY = (area.height - GAP * (rows - 1)) / rows;
    return { columns, rows, scale: Math.min(roomX / CARD_WIDTH, roomY / fullHeight, BIGGEST) };
  });
  const { columns, rows, scale } = options.reduce((best, next) => (next.scale > best.scale ? next : best));

  const stepX = CARD_WIDTH * scale + GAP;
  const stepY = fullHeight * scale + GAP;
  const positions = Array.from({ length: count }, (_, index) => {
    const row = Math.floor(index / columns);
    // 最後の段が半端なときは、真ん中に寄せる。
    const inRow = Math.min(columns, count - row * columns);
    return {
      x: GAME_WIDTH / 2 + ((index % columns) - (inRow - 1) / 2) * stepX,
      y: TOP + area.height / 2 + (row - (rows - 1) / 2) * stepY - (CARD_DEPTH / 2) * scale,
    };
  });
  return { positions, scale };
}

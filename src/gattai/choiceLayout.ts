import { type Size } from '../machigai/layout';
import { DOT_SIZE, DOT_STEP, ROW } from './dots';
import { type Limit } from './requests';

// はじまりの画面の「5まで」「10まで」のカードの中身の大きさ。計算だけをして、描かない。
// 長さは、カードの中の単位。x は、カードの真ん中が 0。

/** 下の帯の中身と、カードの内側の縁との間に、片側で空ける幅（内側の幅に対する割合） */
export const LABEL_MARGIN = 0.08;
/** 同じく、モンスターの絵と内側の縁との間 */
export const ART_MARGIN = 0.03;

/** 数字の、白い縁取りと影まで含めた幅（文字の大きさに対する割合）。端末の文字の違いを見込んで、少し広めにする。 */
export const NUMERAL_WIDTH: Record<Limit, number> = { 5: 0.82, 10: 1.38 };
export const WORDS_SIZE = 0.58;
/** 「まで」の 2 文字の幅 */
const WORDS_WIDTH = WORDS_SIZE * 2;
const NUMERAL_GAP = 0.12;
const DOTS_GAP = 0.24;
/** 点の並びの幅。点の大きさが 1 倍のとき。 */
export const DOTS_WIDTH = (ROW - 1) * DOT_STEP + DOT_SIZE;

export interface LabelLayout {
  /** 数字の大きさ。「まで」は、この WORDS_SIZE 倍 */
  size: number;
  dotScale: number;
  /** それぞれの真ん中の x */
  numeral: number;
  words: number;
  dots: number;
}

/**
 * 下の帯の、数字・「まで」・点の並び。帯の高さに合わせた大きさにして、入らなければ、全体を同じ割合で縮める。
 * 2 枚のカードで大きさがそろうように、幅の広い「10まで」に合わせる。
 */
export function layOutLabel(innerWidth: number, labelHeight: number, limit: Limit): LabelLayout {
  const fullSize = Math.min(180, labelHeight * 0.86);
  const fullDotScale = Math.min(1.7, labelHeight / 96, innerWidth / 480);
  const widest = fullSize * (NUMERAL_WIDTH[10] + NUMERAL_GAP + WORDS_WIDTH + DOTS_GAP) + DOTS_WIDTH * fullDotScale;
  const shrink = Math.min(1, (innerWidth * (1 - LABEL_MARGIN * 2)) / widest);
  const size = fullSize * shrink;
  const dotScale = fullDotScale * shrink;
  const widths = [size * NUMERAL_WIDTH[limit], size * WORDS_WIDTH, DOTS_WIDTH * dotScale];
  const gaps = [0, size * NUMERAL_GAP, size * DOTS_GAP];
  let right = -(widths[0] + widths[1] + widths[2] + gaps[1] + gaps[2]) / 2;
  const [numeral, words, dots] = widths.map((width, i) => {
    right += gaps[i] + width;
    return right - width / 2;
  });
  return { size, dotScale, numeral, words, dots };
}

/** カードに出す子。reach は、足もとの真ん中から、腕やしっぽの端まで（左と右）。真ん中の子は、喜んだ姿。 */
export const FRIENDS: Record<Limit, { number: number; width: number; reach: [number, number] }[]> = {
  5: [
    { number: 1, width: 128, reach: [90, 90] },
    { number: 5, width: 224, reach: [132, 132] },
    { number: 3, width: 166, reach: [118, 118] },
  ],
  10: [
    { number: 6, width: 222, reach: [171, 171] },
    { number: 10, width: 276, reach: [161, 161] },
    { number: 7, width: 230, reach: [148, 181] },
  ],
};
const FRIEND_GAP = 34;

/** 上の絵の、3 匹の大きさと、足もとの x。腕やしっぽの端まで、カードの内側に収める。 */
export function layOutFriends({ width, height }: Size, limit: Limit) {
  const friends = FRIENDS[limit];
  const total = friends.reduce((sum, friend) => sum + friend.width + FRIEND_GAP, 0);
  let right = -total / 2;
  const places = friends.map((friend) => {
    right += friend.width + FRIEND_GAP;
    return { ...friend, x: right - (friend.width + FRIEND_GAP) / 2 };
  });
  const farthest = Math.max(...places.map(({ x, reach: [toLeft, toRight] }) => Math.max(toLeft - x, x + toRight)));
  const scale = Math.min((width - 110) / total, (height - 34) / (limit === 5 ? 262 : 322), (width * (0.5 - ART_MARGIN)) / farthest);
  return { scale, friends: places.map(({ number, x }) => ({ number, x: x * scale })) };
}

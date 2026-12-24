import { describe, expect, it } from 'vitest';
import { type Size, stageSize } from '../machigai/layout';
import { CARD_DEPTH, CARD_EDGE } from '../sizes';
import { ART_MARGIN, DOTS_WIDTH, FRIENDS, LABEL_MARGIN, layOutFriends, layOutLabel, NUMERAL_WIDTH, WORDS_SIZE } from './choiceLayout';
import { layOutStart } from './layout';

const LIMITS = [5, 10] as const;
/** よくある画面 */
const COMMON = [[390, 844], [360, 640], [844, 390], [667, 375], [768, 1024], [820, 1180], [1024, 768], [1180, 820], [1366, 1024], [1280, 800], [1920, 1080], [1000, 1000]].map(([width, height]) => ({ width, height }));

/** カードの内側の大きさと帯の高さ。GattaiScene の addChoice と同じ計算。 */
function card(screen: Size) {
  const [place] = layOutStart(stageSize(screen)).choices;
  const width = place.width / 0.6 - CARD_EDGE * 2;
  const height = place.height / 0.6 - CARD_DEPTH - CARD_EDGE * 2;
  const labelHeight = Math.min(230, height * 0.34);
  return { width, labelHeight, art: { width, height: height - labelHeight } };
}

// いろいろな幅と高さ
const SIDES = [320, 360, 390, 568, 667, 768, 800, 820, 844, 1000, 1024, 1180, 1280, 1366, 1920];
const SCREENS = SIDES.flatMap((width) => SIDES.map((height) => ({ width, height })));

describe('はじまりの画面のカード', () => {
  it('帯の中身が、左右の余白を残して収まり、真ん中にそろう', () => {
    for (const screen of SCREENS) {
      const { width, labelHeight } = card(screen);
      const half = width * (0.5 - LABEL_MARGIN) + 0.01;
      for (const limit of LIMITS) {
        const { size, dotScale, numeral, words, dots } = layOutLabel(width, labelHeight, limit);
        const left = numeral - (size * NUMERAL_WIDTH[limit]) / 2;
        const right = dots + (DOTS_WIDTH * dotScale) / 2;
        expect(-left).toBeLessThanOrEqual(half);
        expect(right).toBeLessThanOrEqual(half);
        expect(left + right).toBeCloseTo(0);
        // 重ならない。
        expect(words - size * WORDS_SIZE).toBeGreaterThan(numeral + (size * NUMERAL_WIDTH[limit]) / 2);
        expect(dots - (DOTS_WIDTH * dotScale) / 2).toBeGreaterThan(words + size * WORDS_SIZE);
      }
    }
  });

  it('数字と「まで」と点の大きさは、2 枚でそろう', () => {
    for (const screen of SCREENS) {
      const { width, labelHeight } = card(screen);
      const [five, ten] = LIMITS.map((limit) => layOutLabel(width, labelHeight, limit));
      expect(five.size).toBe(ten.size);
      expect(five.dotScale).toBe(ten.dotScale);
    }
  });

  it('よくある画面では、縮めても点が数えられる大きさになる', () => {
    for (const screen of COMMON) {
      const { width, labelHeight } = card(screen);
      const shown = Math.min(screen.width, screen.height) / 720;
      // 画面の上での点の直径（px）
      expect(30 * layOutLabel(width, labelHeight, 10).dotScale * 0.6 * shown).toBeGreaterThan(14);
    }
  });

  it('モンスターが、腕やしっぽの端まで内側に収まる', () => {
    for (const screen of SCREENS) {
      const { art } = card(screen);
      for (const limit of LIMITS) {
        const { scale, friends } = layOutFriends(art, limit);
        expect(scale).toBeGreaterThan(0);
        friends.forEach(({ x }, i) => {
          const [toLeft, toRight] = FRIENDS[limit][i].reach;
          const half = art.width * (0.5 - ART_MARGIN) + 0.01;
          expect(toLeft * scale - x).toBeLessThanOrEqual(half);
          expect(x + toRight * scale).toBeLessThanOrEqual(half);
        });
      }
    }
  });
});

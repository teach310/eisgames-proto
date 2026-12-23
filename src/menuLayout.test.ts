import { describe, expect, it } from 'vitest';
import { CARD_HEIGHT, CARD_WIDTH, layOutCards, menuWidth } from './menuLayout';
import { CARD_DEPTH, GAME_HEIGHT, GAME_WIDTH } from './sizes';

const SCREENS = { スマホ縦: [390, 844], スマホ横: [844, 390], タブレット: [768, 1024], PC: [1280, 800] } as const;

describe.each(Object.entries(SCREENS))('%s のメニュー', (_, [width, height]) => {
  const stage = menuWidth({ width, height });
  const shown = Math.min(width / stage, height / GAME_HEIGHT);

  it.each([1, 2, 3, 4, 5, 6, 8])('ゲームが %i つでも、画面に収まって、重ならず、押しやすい大きさになる', (count) => {
    const { positions, scale } = layOutCards(count, stage);
    expect(positions).toHaveLength(count);
    // 指で押しやすい目安は 44px。それよりずっと大きくする。
    expect(CARD_WIDTH * scale * shown).toBeGreaterThan(count <= 4 ? 100 : 70);
    const left = (GAME_WIDTH - stage) / 2;
    positions.forEach(({ x, y }, i) => {
      expect(x - (CARD_WIDTH * scale) / 2).toBeGreaterThanOrEqual(left);
      expect(x + (CARD_WIDTH * scale) / 2).toBeLessThanOrEqual(left + stage);
      expect(y - (CARD_HEIGHT * scale) / 2).toBeGreaterThan(380);
      expect(y + (CARD_HEIGHT / 2 + CARD_DEPTH) * scale).toBeLessThan(GAME_HEIGHT);
      for (const other of positions.slice(i + 1)) {
        expect(Math.abs(other.x - x) >= CARD_WIDTH * scale || Math.abs(other.y - y) >= CARD_HEIGHT * scale).toBe(true);
      }
    });
  });
});

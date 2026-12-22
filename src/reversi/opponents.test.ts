import { expect, test } from 'vitest';
import type { Level } from './cpu';
import { recommendOpponent } from './opponents';

const recommend = (...beaten: Level[]) => recommendOpponent(new Set(beaten)).name;

test('おすすめは、弱い相手から順に移る', () => {
  expect(recommend()).toBe('ひよこ');
  expect(recommend('weak')).toBe('いぬ');
  expect(recommend('weak', 'normal')).toBe('らいおん');
});

test('全部に勝ったら、一番強い相手のまま', () => {
  expect(recommend('weak', 'normal', 'strong')).toBe('らいおん');
});

test('先に強い相手に勝っても、まだ勝っていない一番弱い相手をすすめる', () => {
  expect(recommend('strong')).toBe('ひよこ');
  expect(recommend('weak', 'strong')).toBe('いぬ');
});

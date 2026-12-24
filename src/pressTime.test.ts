import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { pressTime } from './pressTime';

beforeEach(() => {
  vi.spyOn(performance, 'now').mockReturnValue(60_000);
});
afterEach(() => {
  vi.restoreAllMocks();
});

test('遅れて届いた出来事は、実際に起きた時刻になる', () => {
  expect(pressTime(57_500)).toBe(57_500);
  expect(pressTime(60_000)).toBe(60_000);
});

test('時計の基準が違うときは、届いた時刻になる', () => {
  expect(pressTime(1_700_000_000_000)).toBe(60_000);
  expect(pressTime(0)).toBe(60_000);
});

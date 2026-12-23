import { describe, expect, it } from 'vitest';
import { chooseSpots, limitsFor, quarterOf } from './chooseSpots';
import { contains, hitAreaOf, HIT_SIZE, overlaps } from './hitArea';
import { PICTURES } from './pictures';
import { ART_HEIGHT, ART_WIDTH } from './pictures/picture';

describe.each(PICTURES.map((picture) => [picture.name, picture] as const))('「%s」のまちがい', (_, picture) => {
  const rounds = Array.from({ length: 300 }, () => chooseSpots(picture));

  it('候補が 12 個以上あり、名前が重ならず、絵の中に収まる', () => {
    expect(picture.spots.length).toBeGreaterThanOrEqual(12);
    expect(new Set(picture.spots.map(({ id }) => id)).size).toBe(picture.spots.length);
    for (const { area } of picture.spots) {
      expect(area.x).toBeGreaterThanOrEqual(0);
      expect(area.y).toBeGreaterThanOrEqual(0);
      expect(area.x + area.width).toBeLessThanOrEqual(ART_WIDTH);
      expect(area.y + area.height).toBeLessThanOrEqual(ART_HEIGHT);
    }
  });

  it('押す範囲は、物より広く、絵からはみ出さない', () => {
    for (const spot of picture.spots) {
      const hit = hitAreaOf(spot);
      expect(Math.min(hit.width, hit.height)).toBeGreaterThanOrEqual(HIT_SIZE);
      expect(contains(hit, spot.area.x, spot.area.y)).toBe(true);
      expect(contains(hit, spot.area.x + spot.area.width - 1, spot.area.y + spot.area.height - 1)).toBe(true);
      expect(hit.x).toBeGreaterThanOrEqual(0);
      expect(hit.y).toBeGreaterThanOrEqual(0);
      expect(hit.x + hit.width).toBeLessThanOrEqual(ART_WIDTH);
      expect(hit.y + hit.height).toBeLessThanOrEqual(ART_HEIGHT);
    }
  });

  it('決まった数を、重ならないように、かたよらずに選ぶ', () => {
    const { perQuarter, perKind } = limitsFor(picture.count);
    for (const spots of rounds) {
      expect(new Set(spots).size).toBe(picture.count);
      spots.forEach((a, i) => spots.slice(i + 1).forEach((b) => expect(overlaps(hitAreaOf(a), hitAreaOf(b))).toBe(false)));
      const quarters = spots.map(quarterOf);
      expect(new Set(quarters).size).toBeGreaterThanOrEqual(Math.min(picture.count, 4));
      for (const quarter of quarters) expect(quarters.filter((other) => other === quarter).length).toBeLessThanOrEqual(perQuarter);
      for (const { kind } of spots) expect(spots.filter((other) => other.kind === kind).length).toBeLessThanOrEqual(perKind);
    }
  });

  it('どの候補も、そのうち出る', () => {
    const appeared = new Set(rounds.flat().map(({ id }) => id));
    expect(picture.spots.filter(({ id }) => !appeared.has(id))).toEqual([]);
  });

  it('続けて遊ぶと、前とは違うまちがいになる', () => {
    let previous: string[] = [];
    for (let i = 0; i < 100; i++) {
      const ids = chooseSpots(picture, previous).map(({ id }) => id);
      const repeats = ids.filter((id) => previous.includes(id)).length;
      expect(repeats).toBeLessThanOrEqual(Math.floor(picture.count / 3));
      previous = ids;
    }
  });
});

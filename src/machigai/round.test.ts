import { describe, expect, it } from 'vitest';
import { centerOf, contains, hitAreaOf } from './hitArea';
import { PICTURES } from './pictures';
import type { Spot } from './pictures/picture';
import { GLOW_AFTER, GLOW_AGAIN, HINT_RADIUS, MASH_COUNT, REST_TIME, Round } from './round';

const [umi, , uchuu] = PICTURES;

function pressSpot(round: Round, spot: Spot, now = 0) {
  const { x, y } = centerOf(spot);
  return round.press(x, y, now);
}

/** どのまちがいからも離れた場所を探す。 */
function emptyPlace(round: Round) {
  for (let y = 5; y < 600; y += 10) {
    for (let x = 5; x < 800; x += 10) if (!round.spots.some((spot) => contains(hitAreaOf(spot), x, y))) return { x, y };
  }
  throw new Error('空いた場所がない');
}

describe('見つける', () => {
  it.each(PICTURES.map((picture) => [picture.name, picture] as const))('「%s」は、全部見つけると終わる', (_, picture) => {
    const round = new Round(picture);
    round.spots.forEach((spot, i) => {
      expect(round.isDone).toBe(false);
      expect(pressSpot(round, spot)).toEqual({ type: 'found', spot });
      expect(round.found).toHaveLength(i + 1);
    });
    expect(round.isDone).toBe(true);
  });

  it('同じまちがいを、2 回数えない', () => {
    const round = new Round(umi);
    pressSpot(round, round.spots[0]);
    expect(pressSpot(round, round.spots[0]).type).toBe('again');
    expect(round.found).toHaveLength(1);
  });

  it('まちがいは、必ず 2 枚のうちの片方だけが変わる。選ばれなかった候補は、どちらも変わらない', () => {
    const round = new Round(uchuu);
    for (const spot of uchuu.spots) {
      const changed = [0, 1].filter((side) => round.isChanged(spot.id, side));
      expect(changed).toHaveLength(round.spots.includes(spot) ? 1 : 0);
    }
  });

  it('違う場所を押しても、減ったり終わったりしない', () => {
    const round = new Round(umi);
    const { x, y } = emptyPlace(round);
    pressSpot(round, round.spots[0]);
    for (let i = 0; i < 50; i++) expect(round.press(x, y, i * 1000).type).toBe('miss');
    expect(round.found).toHaveLength(1);
  });

  it('連打が続くと少しだけ休み、そのあとはまた見つけられる', () => {
    const round = new Round(umi);
    const { x, y } = emptyPlace(round);
    const results = Array.from({ length: MASH_COUNT }, (_, i) => round.press(x, y, i * 100).type);
    expect(results.at(-1)).toBe('rest');
    expect(results.slice(0, -1).every((type) => type === 'miss')).toBe(true);
    const restedAt = (MASH_COUNT - 1) * 100;
    expect(pressSpot(round, round.spots[0], restedAt + 100).type).toBe('ignored');
    expect(pressSpot(round, round.spots[0], restedAt + REST_TIME).type).toBe('found');
  });
});

describe('ヒント', () => {
  it('1 回目はだいたいの場所、2 回目からは、同じまちがいのはっきりした場所を教える', () => {
    const round = new Round(uchuu);
    const first = round.askHint()!;
    expect(first.level).toBe(1);
    const { x, y } = centerOf(first.spot);
    expect(Math.hypot(first.near.x - x, first.near.y - y)).toBeLessThan(HINT_RADIUS);
    expect(round.askHint()).toEqual({ ...first, level: 2 });
    expect(round.askHint()).toEqual({ ...first, level: 2 });
  });

  it('教えたまちがいを見つけると消えて、次はまた、だいたいの場所から', () => {
    const round = new Round(umi);
    round.askHint();
    const { spot } = round.askHint()!;
    pressSpot(round, spot);
    expect(round.hint).toBeNull();
    const next = round.askHint()!;
    expect(next.level).toBe(1);
    expect(next.spot).not.toBe(spot);
  });

  it('ほかのまちがいを見つけても、出ているヒントは残る', () => {
    const round = new Round(umi);
    const hint = round.askHint()!;
    pressSpot(round, round.spots.find((spot) => spot !== hint.spot)!);
    expect(round.hint).toEqual(hint);
  });

  it('全部見つけたあとは、教えるものがない', () => {
    const round = new Round(umi);
    round.spots.forEach((spot) => pressSpot(round, spot));
    expect(round.askHint()).toBeNull();
    expect(round.wait(GLOW_AFTER)).toBeNull();
  });
});

describe('しばらく見つからないとき', () => {
  it('まちがいの近くを光らせ、そのあとも、ときどき同じ場所を光らせる', () => {
    const round = new Round(umi);
    expect(round.wait(GLOW_AFTER - 1)).toBeNull();
    const place = round.wait(1);
    expect(place).not.toBeNull();
    expect(round.wait(GLOW_AGAIN - 1)).toBeNull();
    expect(round.wait(1)).toEqual(place);
    // 光っている場所と、ヒントの場所は同じ
    expect(round.askHint()!.near).toEqual(place);
  });

  it('見つけると、待つ時間は最初に戻る', () => {
    const round = new Round(umi);
    round.wait(GLOW_AFTER - 1);
    pressSpot(round, round.spots[0]);
    expect(round.wait(GLOW_AFTER - 1)).toBeNull();
    expect(round.wait(1)).not.toBeNull();
  });
});

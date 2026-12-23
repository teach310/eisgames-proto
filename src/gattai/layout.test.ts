import { describe, expect, it, test } from 'vitest';
import { type Place, type Size, stageSize } from '../machigai/layout';
import { DOT_SIZE, DOT_STEP, dotPlaces } from './dots';
import { type Body, findSpace, layOutBook, layOutPage, layOutPlay, layOutResult, layOutStart, monsterScale, spread } from './layout';
import { recipesFor } from './recipes';
import { PLAZA_SIZE } from './requests';

const SCREENS: Record<string, Size> = {
  スマホ縦: { width: 390, height: 844 },
  小さいスマホ: { width: 320, height: 568 },
  スマホ横: { width: 844, height: 390 },
  タブレット: { width: 768, height: 1024 },
  PC: { width: 1280, height: 800 },
};

const edges = ({ x, y, width, height }: Place) => ({ left: x - width / 2, right: x + width / 2, top: y - height / 2, bottom: y + height / 2 });
const overlaps = (a: Place, b: Place) => {
  const [p, q] = [edges(a), edges(b)];
  return p.left < q.right - 0.01 && q.left < p.right - 0.01 && p.top < q.bottom - 0.01 && q.top < p.bottom - 0.01;
};
function expectTidy(places: Place[], stage: Size) {
  places.forEach((place, i) => {
    const { left, right, top, bottom } = edges(place);
    expect(Math.min(left, top)).toBeGreaterThanOrEqual(0);
    expect(right).toBeLessThanOrEqual(stage.width + 0.01);
    expect(bottom).toBeLessThanOrEqual(stage.height + 0.01);
    expect(places.slice(i + 1).some((other) => overlaps(place, other))).toBe(false);
  });
}

test('点は 5 つで 1 段。6 は 5 と 1 に見え、隣とくっつかない', () => {
  const rows = (count: number) => [...new Set(dotPlaces(count).map(({ y }) => y))].map((y) => dotPlaces(count).filter((place) => place.y === y).length);
  expect([1, 5, 6, 7, 10].map(rows)).toEqual([[1], [5], [5, 1], [5, 2], [5, 5]]);
  expect(DOT_STEP).toBeGreaterThan(DOT_SIZE);
});

describe.each(Object.entries(SCREENS))('%s の並べ方', (_, screen) => {
  const stage = stageSize(screen);
  const shown = Math.min(screen.width, screen.height) / 720;

  it('遊ぶ画面が収まって重ならず、点が数えられる大きさになる', () => {
    const { quit, bubble, field, shelf } = layOutPlay(stage);
    expectTidy([quit, bubble, field, ...shelf], stage);
    expect(shelf).toHaveLength(5);
    const scale = monsterScale(field, PLAZA_SIZE[10]);
    expect(DOT_SIZE * scale * shown).toBeGreaterThan(screen.width < 360 ? 10 : 12.5);
    // 合体の途中の姿と式が、広場に収まる。
    expect(field.height).toBeGreaterThan(440);
    expect(field.width).toBeGreaterThan(520);
  });

  it('ほかの画面も収まって重ならない', () => {
    const start = layOutStart(stage);
    expectTidy([start.quit, start.book, ...start.choices], stage);
    const book = layOutBook(stage, 10);
    expectTidy([book.back, book.count, ...book.cells], stage);
    for (let number = 1; number <= 10; number++) {
      const { back, previous, next, monster, rows } = layOutPage(stage, recipesFor(number).length);
      expectTidy([back, previous, next, ...rows], stage);
      expectTidy([monster, ...rows], stage);
    }
    for (let count = 0; count <= 6; count++) {
      const { again, book: toBook, games, recipes } = layOutResult(stage, count);
      expectTidy([again, toBook, games, ...recipes], stage);
      expect(recipes).toHaveLength(count);
    }
  });
});

test('重なった子は離れて、触っている子は動かず、広場から出ない', () => {
  const field = { x: 360, y: 500, width: 700, height: 800 };
  const bodies: (Body & { isFixed: boolean })[] = Array.from({ length: 5 }, (_, i) => ({ x: 360 + i, y: 500 + i * 2, width: 220, height: 220, isFixed: i === 0 }));
  for (let i = 0; i < 300; i++) spread(bodies, field, 0.12);
  expect(bodies[0]).toMatchObject({ x: 360, y: 500 });
  bodies.forEach((body, i) => {
    expect(edges(body).left).toBeGreaterThanOrEqual(9.9);
    expect(edges(body).bottom).toBeLessThanOrEqual(900.1);
    for (const other of bodies.slice(i + 1)) expect((body.width + other.width) / 2 - Math.max(Math.abs(body.x - other.x), Math.abs(body.y - other.y))).toBeLessThan(3);
  });
});

test('新しい子は、ほかの子と重ならない場所に出る', () => {
  const field = { x: 360, y: 500, width: 700, height: 800 };
  const others = [{ x: 130, y: 220, width: 220, height: 220 }, { x: 590, y: 220, width: 220, height: 220 }];
  const place = findSpace(field, others, { width: 220, height: 220 }, Math.random);
  expect(others.some((other) => overlaps(other, { ...place, width: 220, height: 220 }))).toBe(false);
});

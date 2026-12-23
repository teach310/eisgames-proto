import { describe, expect, it, test } from 'vitest';
import { findSum, leavesOf, type Monster, numbersIn } from './monster';
import { keyOf, RECIPES, recipesFor } from './recipes';
import { type Limit, pairsFor, PLAZA_SIZE, REQUEST_COUNT, STEPS } from './requests';
import { FIRST_HINT_AFTER, HINT_AFTER, HINT_AGAIN, Round } from './round';
import { combineTimes, totalTime } from './timing';

/** 同じ種からは同じ並びになる、0 以上 1 未満の乱数 */
function seeded(seed: number) {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const LIMITS: Limit[] = [5, 10];
const leafNumbers = (monsters: readonly Monster[]) => monsters.flatMap(leavesOf).map(({ number }) => number);
const sorted = (numbers: readonly number[]) => [...numbers].sort((a, b) => a - b);

/** でたらめに合体させたり分けたりする。おねがいの子ができたら止まる。 */
function playWildly(round: Round, random: () => number, count: number, check: () => void) {
  for (let i = 0; i < count && !round.isResting; i++) {
    const pick = () => round.monsters[Math.floor(random() * round.monsters.length)];
    const before = sorted(leafNumbers(round.monsters));
    if (random() < 0.25) round.split(pick().id);
    else round.combine(pick().id, pick().id);
    if (!round.isResting) expect(sorted(leafNumbers(round.monsters))).toEqual(before);
    check();
  }
}

/** ヒントのとおりに進めて、おねがいの子を作る。 */
function followHints(round: Round) {
  for (let i = 0; i < 20 && !round.isResting; i++) {
    const hint = round.hint();
    if (!hint) throw new Error(`${round.request} を作れない: ${round.monsters.map(({ number }) => number)}`);
    if (hint.type === 'split') expect(round.split(hint.monster.id)).not.toBeNull();
    else expect(round.combine(hint.pair[0].id, hint.pair[1].id)?.type).toBe('made');
  }
  expect(round.isResting).toBe(true);
}

test('作り方は全部で 25 個で、7 は 1と6、2と5、3と4', () => {
  expect(RECIPES).toHaveLength(25);
  expect(new Set(RECIPES.map(keyOf)).size).toBe(25);
  expect(recipesFor(7).map(keyOf)).toEqual(['1+6', '2+5', '3+4']);
  expect(recipesFor(1)).toEqual([]);
});

describe.each(LIMITS)('%i まで', (limit) => {
  it('どんな合体のあとでも、おねがいの数を必ず作れる。上限は超えず、おねがいの子が初めからいることもない', () => {
    let easyCount = 0;
    let total = 0;
    for (let seed = 0; seed < 600; seed++) {
      const random = seeded(seed);
      const round = new Round(limit, new Set(), new Map(), random);
      const requests: number[] = [];
      while (!round.isDone) {
        const { request } = round;
        requests.push(request);
        total++;
        if (recipesFor(request).length >= 2 && pairsFor(leafNumbers(round.monsters), request).size >= 2) easyCount++;
        expect(STEPS[limit][requests.length - 1]).toContain(request);
        expect(leafNumbers(round.monsters)).toHaveLength(PLAZA_SIZE[limit]);
        expect(pairsFor(leafNumbers(round.monsters), request).size).toBeGreaterThan(0);
        const check = () => {
          for (const monster of round.monsters) {
            expect(numbersIn(monster).every((number) => number >= 1 && number <= limit && number !== request)).toBe(true);
            if (monster.parts) expect(monster.parts[0].number + monster.parts[1].number).toBe(monster.number);
          }
          if (!round.isResting) expect(findSum(round.monsters.flatMap(leavesOf), request)).not.toBeNull();
        };
        check();
        playWildly(round, random, Math.floor(random() * 14), check);
        followHints(round);
        expect(round.friends.at(-1)?.number).toBe(request);
        round.next();
      }
      expect(requests).toHaveLength(REQUEST_COUNT);
      expect(requests.every((request, i) => request !== requests[i - 1])).toBe(true);
      expect(requests[0]).toBeLessThan(requests[4]);
    }
    // 作り方が 2 通り以上あって、2 通りとも広場の子で作れるおねがいが、半分より多い。
    expect(easyCount / total).toBeGreaterThan(0.5);
  });

  it('おねがいに答えるだけで遊び続けても、上限までの作り方が全部集まる', () => {
    const goal = RECIPES.filter(({ small, big }) => small + big <= limit).map(keyOf);
    for (let seed = 0; seed < 20; seed++) {
      const random = seeded(seed);
      const known = new Set<string>();
      for (let play = 0; play < 200 && known.size < goal.length; play++) {
        const round = new Round(limit, known, new Map(), random);
        while (!round.isDone) {
          // おねがいの数になる 2 匹のうち、どれか 1 組を選ぶ。
          const pairs = round.monsters.flatMap((a, i) => round.monsters.slice(i + 1).map((b) => [a, b] as const)).filter(([a, b]) => a.number + b.number === round.request);
          const [a, b] = pairs[Math.floor(random() * pairs.length)];
          round.combine(a.id, b.id);
          round.next();
        }
        round.newRecipes.forEach((recipe) => known.add(keyOf(recipe)));
        // 小さい数は、おねがいの順の都合で出ないことがあるので、広場でも試す。
        const free = new Round(limit, known, new Map(), random);
        playWildly(free, random, 10, () => {});
        free.newRecipes.forEach((recipe) => known.add(keyOf(recipe)));
      }
      expect(sorted([...known].map((key) => goal.indexOf(key)))).toEqual(goal.map((_, i) => i));
    }
  });
});

/** 決めた数の子がいる広場 */
function plazaOf(limit: Limit, request: number, numbers: number[]) {
  const round = new Round(limit, new Set(['1+1']), new Map(), seeded(1));
  round.request = request;
  round.monsters = numbers.map((number, i) => ({ id: 100 + i, number, parts: null }));
  return round;
}

describe('合体と、分かれる', () => {
  it('分けると、同じ 2 匹に戻る。何回でもくり返せる', () => {
    const round = plazaOf(10, 9, [3, 4, 1]);
    const [three, four] = round.monsters;
    for (let i = 0; i < 5; i++) {
      const result = round.combine(100, 101);
      if (result?.type !== 'made') throw new Error('合体しない');
      expect(result).toMatchObject({ monster: { number: 7 }, isNew: i === 0, isRequest: false, seen: i });
      expect(round.split(result.monster.id)).toEqual([three, four]);
      expect(round.monsters).toHaveLength(3);
    }
    expect(round.newRecipes).toEqual([{ small: 3, big: 4 }]);
  });

  it('3 匹を順に合体させても作れて、1 段ずつ分かれる', () => {
    const round = plazaOf(10, 9, [2, 3, 4]);
    const first = round.combine(101, 100);
    if (first?.type !== 'made') throw new Error('合体しない');
    expect(round.combine(first.monster.id, 102)).toMatchObject({ isRequest: true, recipe: { small: 4, big: 5 } });
    expect(round.friends[0].parts?.[0].parts?.map(({ number }) => number)).toEqual([3, 2]);
  });

  it('上限を超える組、同じ子、いない子では、何も変わらない', () => {
    const round = plazaOf(5, 4, [3, 3, 1]);
    const before = [...round.monsters];
    expect(round.combine(100, 101)).toEqual({ type: 'over' });
    expect(round.combine(100, 100)).toBeNull();
    expect(round.combine(100, 999)).toBeNull();
    expect(round.split(100)).toBeNull();
    expect(round.monsters).toEqual(before);
    expect(round.isUnderway).toBe(false);
  });

  it('おねがいの子ができたら仲間になり、次に進むまでは動かせない', () => {
    const round = plazaOf(5, 4, [3, 1, 2, 2, 1]);
    expect(round.combine(100, 101)).toMatchObject({ isRequest: true });
    expect(round.friends.map(({ number }) => number)).toEqual([4]);
    expect(round.combine(102, 103)).toBeNull();
    expect(round.isUnderway).toBe(true);
    round.next();
    expect(round.request).not.toBe(4);
    expect(round.next()).toEqual({ left: [], arrived: [] });
  });
});

describe('ヒント', () => {
  it('しばらく動きがないと、使える 2 匹を教えて、間を空けてくり返す', () => {
    const round = plazaOf(10, 7, [1, 3, 4]);
    expect(round.wait(HINT_AFTER - 1)).toBeNull();
    expect(round.wait(1)).toMatchObject({ type: 'combine', pair: [{ number: 3 }, { number: 4 }] });
    expect(round.wait(HINT_AGAIN - 1)).toBeNull();
    expect(round.wait(1)).not.toBeNull();
    round.noteAction();
    expect(round.wait(HINT_AFTER - 1)).toBeNull();
  });

  it('使う子が合体していたら、分けることを教える', () => {
    const round = plazaOf(10, 7, [1, 3, 4]);
    round.combine(100, 102);
    expect(round.hint()).toMatchObject({ type: 'split', monster: { number: 5 } });
  });

  it('初めて遊ぶときは、早めに教える', () => {
    expect(new Round(5, new Set(), new Map(), seeded(3)).wait(FIRST_HINT_AFTER)).not.toBeNull();
  });
});

test('合体の演出は 2.5 秒より短く、慣れるともっと短い', () => {
  for (let sum = 2; sum <= 10; sum++) {
    const totals = [0, 1, 2, 9].map((seen) => totalTime(sum, combineTimes(sum, seen)));
    expect(totals[0]).toBeLessThanOrEqual(2500);
    expect(totals[1]).toBeLessThan(totals[0]);
    expect(totals[2]).toBeLessThan(totals[1]);
    expect(totals[3]).toBe(totals[2]);
  }
});

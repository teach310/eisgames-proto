import { keyOf, type RecipeKey, recipeOf } from './recipes';

// おねがいの数と、広場に出てくるモンスターの選び方。画面のことは知らない。

/** 広場の上限の数。これを超える組み合わせは、合体しない。 */
export type Limit = 5 | 10;

/** 1 回のあそびのおねがいの、候補の数。だんだん大きくする。 */
export const STEPS: Record<Limit, readonly (readonly number[])[]> = {
  5: [[2, 3], [3, 4], [4, 5], [4, 5], [4, 5]],
  10: [[3, 4, 5], [5, 6], [6, 7, 8], [7, 8, 9], [9, 10]],
};
export const REQUEST_COUNT = 5;
/** 広場のモンスターの数。合体した子は、元の数で数える。 */
export const PLAZA_SIZE: Record<Limit, number> = { 5: 5, 10: 6 };
/** 出てくる子の組み合わせを、何通り作って比べるか */
const TRIES = 10;

type Random = () => number;
const pick = <T>(items: readonly T[], random: Random) => items[Math.floor(random() * items.length)];

/**
 * 次のおねがいの数を選ぶ。前と同じ数は続けない。
 * まだ出ていなくて、広場にもいない数を、できるだけ選ぶ。
 */
export function chooseRequest(limit: Limit, done: readonly number[], present: readonly number[], random: Random): number {
  const candidates = STEPS[limit][done.length].filter((number) => number !== done.at(-1));
  const isNew = (number: number) => !done.includes(number);
  const isAway = (number: number) => !present.includes(number);
  const choices = [
    candidates.filter((number) => isNew(number) && isAway(number)),
    candidates.filter(isAway),
    candidates.filter(isNew),
    candidates,
  ].find(({ length }) => length > 0);
  return pick(choices!, random);
}

/** 2 匹で request を作れる組み合わせ */
export function pairsFor(numbers: readonly number[], request: number): Set<RecipeKey> {
  const pairs = new Set<RecipeKey>();
  numbers.forEach((a, i) => numbers.slice(i + 1).forEach((b) => a + b === request && pairs.add(keyOf(recipeOf(a, b)))));
  return pairs;
}

/**
 * 広場に足す count 匹（2 以上）の数を選ぶ。kept は、広場に残っている子の、元の数。
 * request は、必ず 2 匹で作れるようにする。作り方が 2 通り以上あるものと、まだ作っていないものを多くする。
 */
export function chooseArrivals(
  { limit, kept, request, count, known }: { limit: Limit; kept: readonly number[]; request: number; count: number; known: ReadonlySet<RecipeKey> },
  random: Random,
): number[] {
  const range = Array.from({ length: Math.min(limit - 1, request + 2) }, (_, i) => i + 1).filter((number) => number !== request);
  const makeOne = () => {
    const first = 1 + Math.floor(random() * (request - 1));
    const numbers = [first, request - first, ...Array.from({ length: count - 2 }, () => pick(range, random))];
    const all = [...kept, ...numbers];
    const pairs = [...pairsFor(all, request)];
    // 同じ子ばかりにならないように、種類の多さも見る。
    const score = Math.min(pairs.length, 3) * 3 + pairs.filter((key) => !known.has(key)).length * 2 + new Set(all).size;
    return { numbers, score };
  };
  return Array.from({ length: TRIES }, makeOne).reduce((best, next) => (next.score > best.score ? next : best)).numbers;
}

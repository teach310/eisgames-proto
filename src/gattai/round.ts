import { findSum, leavesOf, type Monster, numbersIn } from './monster';
import { keyOf, type Recipe, type RecipeKey, recipeOf } from './recipes';
import { chooseArrivals, chooseRequest, type Limit, PLAZA_SIZE, REQUEST_COUNT } from './requests';

// 1 回のあそび。広場にいる子、合体と分かれる、おねがい、仲間、ヒントを持つ。画面のことは知らない。

/** これだけ動きがなければ、使える子を教える（ミリ秒）。そのあとは、HINT_AGAIN ごとに教える。 */
export const HINT_AFTER = 15_000;
export const HINT_AGAIN = 7000;
/** まだ何も作ったことのない子には、早めに遊び方を見せる。 */
export const FIRST_HINT_AFTER = 2500;

export type CombineResult =
  /** 上限の数を超えるので、はね返る */
  | { type: 'over' }
  | {
      type: 'made';
      monster: Monster;
      recipe: Recipe;
      /** 図鑑にまだなかった作り方 */
      isNew: boolean;
      /** おねがいの数だった */
      isRequest: boolean;
      /** この作り方を、開いてから何回見たか（今回は入れない） */
      seen: number;
    };

export type Hint = { type: 'combine'; pair: [Monster, Monster] } | { type: 'split'; monster: Monster };

/** 開いてから、同じ作り方を見た回数。慣れたら、合体の演出を短くする。 */
export type SeenCounts = Map<RecipeKey, number>;

export class Round {
  monsters: Monster[] = [];
  /** 仲間になった子。おねがいの順に並ぶ */
  readonly friends: Monster[] = [];
  request = 0;
  /** この回に、初めて作った作り方 */
  readonly newRecipes: Recipe[] = [];
  /** おねがいの子ができて、次のおねがいを待っている */
  isResting = false;
  private hasMoved = false;
  private nextId = 1;
  private quietTime = 0;
  private nextHint: number;
  private readonly known: Set<RecipeKey>;

  constructor(
    readonly limit: Limit,
    known: ReadonlySet<RecipeKey> = new Set(),
    private readonly seen: SeenCounts = new Map(),
    private readonly random: () => number = Math.random,
  ) {
    this.known = new Set(known);
    this.nextHint = known.size === 0 ? FIRST_HINT_AFTER : HINT_AFTER;
    this.fill();
  }

  get isDone() {
    return this.friends.length === REQUEST_COUNT;
  }

  /** 一度でも合体したかどうか。「やめる」で、先に聞くかを決める。 */
  get isUnderway() {
    return this.hasMoved;
  }

  /** 2 匹を合体させる。できないとき（同じ子、いない子、おねがいの切り替わりの途中）は null */
  combine(firstId: number, secondId: number): CombineResult | null {
    const first = this.find(firstId);
    const second = this.find(secondId);
    if (!first || !second || first === second || this.isResting) return null;
    this.noteAction();
    const number = first.number + second.number;
    if (number > this.limit) return { type: 'over' };

    this.hasMoved = true;
    const monster: Monster = { id: this.nextId++, number, parts: [first, second] };
    const recipe = recipeOf(first.number, second.number);
    const key = keyOf(recipe);
    const isNew = !this.known.has(key);
    if (isNew) {
      this.known.add(key);
      this.newRecipes.push(recipe);
    }
    const seen = this.seen.get(key) ?? 0;
    this.seen.set(key, seen + 1);

    this.monsters = this.monsters.filter((other) => other !== first && other !== second);
    const isRequest = number === this.request;
    if (isRequest) {
      this.friends.push(monster);
      this.isResting = true;
    } else this.monsters.push(monster);
    return { type: 'made', monster, recipe, isNew, isRequest, seen };
  }

  /** 合体した子を、元の 2 匹に分ける。合体していない子なら null */
  split(id: number): readonly [Monster, Monster] | null {
    const monster = this.find(id);
    if (!monster?.parts || this.isResting) return null;
    this.noteAction();
    this.monsters = [...this.monsters.filter((other) => other !== monster), ...monster.parts];
    return monster.parts;
  }

  /** 次のおねがいに進む。帰っていく子と、新しく来た子を返す。 */
  next(): { left: Monster[]; arrived: Monster[] } {
    if (!this.isResting || this.isDone) return { left: [], arrived: [] };
    this.isResting = false;
    this.noteAction();
    return this.fill();
  }

  /** 時間を進める。教えるときだけ、ヒントを返す。 */
  wait(milliseconds: number): Hint | null {
    if (this.isResting) return null;
    this.quietTime += milliseconds;
    if (this.quietTime < this.nextHint) return null;
    this.nextHint = this.quietTime + HINT_AGAIN;
    return this.hint();
  }

  /** 指で触っているなど、動きがあった。ヒントを数え直す。 */
  noteAction() {
    this.quietTime = 0;
    this.nextHint = this.known.size === 0 ? FIRST_HINT_AFTER * 2 : HINT_AFTER;
  }

  /** おねがいの数に近づく、次の 1 手。くり返すと、必ずおねがいの数ができる。 */
  hint(): Hint | null {
    const now = findSum(this.monsters, this.request);
    if (now) return { type: 'combine', pair: [now[0], now[1]] };
    // 今のままでは作れない。元の子に戻れば必ず作れるので、使う子が入っている、合体した子を分ける。
    const needed = findSum(this.monsters.flatMap(leavesOf), this.request);
    const monster = this.monsters.find((other) => other.parts && leavesOf(other).some((leaf) => needed?.includes(leaf)));
    return monster ? { type: 'split', monster } : null;
  }

  private find(id: number) {
    return this.monsters.find((monster) => monster.id === id);
  }

  /** おねがいを決めて、足りない分のモンスターを出す。おねがいの数の子が広場にいたら、入れ替える。 */
  private fill() {
    const done = this.friends.map(({ number }) => number);
    this.request = chooseRequest(this.limit, done, this.monsters.flatMap(numbersIn), this.random);
    const left = this.monsters.filter((monster) => numbersIn(monster).includes(this.request));
    this.monsters = this.monsters.filter((monster) => !left.includes(monster));
    const kept = this.monsters.flatMap(leavesOf).map(({ number }) => number);
    const count = PLAZA_SIZE[this.limit] - kept.length;
    const numbers = chooseArrivals({ limit: this.limit, kept, request: this.request, count, known: this.known }, this.random);
    const arrived = numbers.map((number): Monster => ({ id: this.nextId++, number, parts: null }));
    this.monsters.push(...arrived);
    return { left, arrived };
  }
}

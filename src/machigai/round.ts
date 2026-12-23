import { chooseSpots } from './chooseSpots';
import { centerOf, contains, hitAreaOf } from './hitArea';
import { ART_HEIGHT, ART_WIDTH, type Picture, type Spot } from './pictures/picture';

// 1 回の遊び。どこがまちがいで、どこまで見つけたか、ヒントをどこまで出したかを持つ。画面のことは知らない。

/** これだけ見つからなければ、まちがいの近くを光らせる（ミリ秒）。そのあとは、GLOW_AGAIN ごとに光らせる。 */
export const GLOW_AFTER = 20_000;
export const GLOW_AGAIN = 12_000;

/** MASH_TIME の間に、違う場所を MASH_COUNT 回押したら、連打とみなして REST_TIME だけ休む（ミリ秒）。 */
export const MASH_COUNT = 7;
export const MASH_TIME = 2000;
export const REST_TIME = 1600;

/** だいたいの場所を示す丸の大きさと、まちがいの真ん中からずらす長さ（絵の中の長さ） */
export const HINT_RADIUS = 150;
const HINT_SHIFT = 70;

export type PressResult =
  | { type: 'found'; spot: Spot }
  /** もう見つけた場所 */
  | { type: 'again'; spot: Spot }
  | { type: 'miss' }
  /** 連打が続いたので、少し休む */
  | { type: 'rest' }
  /** 休んでいる間に押した */
  | { type: 'ignored' };

export interface Hint {
  spot: Spot;
  /** 1 はだいたいの場所、2 ははっきりした場所 */
  level: 1 | 2;
  /** だいたいの場所を示す丸の真ん中 */
  near: { x: number; y: number };
}

export class Round {
  readonly spots: readonly Spot[];
  /** 見つけた順 */
  readonly found: Spot[] = [];
  /** 今出しているヒント */
  hint: Hint | null = null;
  /** 2 枚のうち、違うほうの姿で描く絵（0 か 1）。どちらか片方だけが変わった絵にならないように、まちがいごとに決める。 */
  private readonly sides: ReadonlyMap<string, number>;
  private misses: number[] = [];
  private restUntil = -Infinity;
  private quietTime = 0;
  private nextGlow = GLOW_AFTER;
  /** 光らせるのも、ヒントで教えるのも、同じまちがいにする。 */
  private target: Omit<Hint, 'level'> | null = null;

  constructor(
    readonly picture: Picture,
    previous: readonly string[] = [],
    private readonly random: () => number = Math.random,
  ) {
    this.spots = chooseSpots(picture, previous, random);
    this.sides = new Map(this.spots.map(({ id }) => [id, random() < 0.5 ? 0 : 1]));
  }

  get isDone() {
    return this.found.length === this.spots.length;
  }

  /** side 番目の絵で、この候補を違うほうの姿で描くかどうか */
  isChanged(id: string, side: number) {
    return this.sides.get(id) === side;
  }

  /** 絵の中の (x, y) を押した。2 枚のどちらを押しても同じ。now は、時計の時刻（ミリ秒） */
  press(x: number, y: number, now: number): PressResult {
    if (now < this.restUntil) return { type: 'ignored' };
    const spot = this.spots.find((candidate) => contains(hitAreaOf(candidate), x, y));
    if (!spot) return this.miss(now);
    if (this.found.includes(spot)) return { type: 'again', spot };
    this.found.push(spot);
    this.resetWaiting();
    if (this.target?.spot === spot) {
      this.target = null;
      this.hint = null;
    }
    return { type: 'found', spot };
  }

  private miss(now: number): PressResult {
    this.misses = [...this.misses.filter((time) => now - time < MASH_TIME), now];
    if (this.misses.length < MASH_COUNT) return { type: 'miss' };
    this.misses = [];
    this.restUntil = now + REST_TIME;
    return { type: 'rest' };
  }

  /** 「ひんと」を押した。1 回目はだいたいの場所、2 回目ははっきりした場所を教える。 */
  askHint(): Hint | null {
    const target = this.pickTarget();
    if (!target) return null;
    this.resetWaiting();
    this.hint = { ...target, level: this.hint ? 2 : 1 };
    return this.hint;
  }

  /** 時間を進める。まちがいの近くを光らせるときだけ、その場所を返す。 */
  wait(milliseconds: number): { x: number; y: number } | null {
    this.quietTime += milliseconds;
    if (this.quietTime < this.nextGlow) return null;
    this.nextGlow = this.quietTime + GLOW_AGAIN;
    return this.pickTarget()?.near ?? null;
  }

  private resetWaiting() {
    this.quietTime = 0;
    this.nextGlow = GLOW_AFTER;
  }

  private pickTarget() {
    if (this.target) return this.target;
    const rest = this.spots.filter((spot) => !this.found.includes(spot));
    if (rest.length === 0) return null;
    const spot = rest[Math.floor(this.random() * rest.length)];
    const { x, y } = centerOf(spot);
    const angle = this.random() * Math.PI * 2;
    this.target = {
      spot,
      near: {
        x: Math.min(Math.max(x + HINT_SHIFT * Math.cos(angle), 80), ART_WIDTH - 80),
        y: Math.min(Math.max(y + HINT_SHIFT * Math.sin(angle), 80), ART_HEIGHT - 80),
      },
    };
    return this.target;
  }
}

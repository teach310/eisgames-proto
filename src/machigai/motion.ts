// 絵の動き。時刻から、点をどこへずらすかを決める。画面のことは知らない。
// 2 枚の絵は、いつも同じ時刻（Now）で動かすので、同じ物は同じ動きになる。

/** 動きの 1 周（ミリ秒）。どの動きも、この間にちょうど何回かくり返して、最初の形に戻る。 */
export const LOOP = 12_000;
/** 見つけたときに喜ぶ長さ（ミリ秒） */
export const JOY_TIME = 1300;

export interface Now {
  /** 1 周の中のどこか（0〜1） */
  turn: number;
  /** 見つけて喜んでいる途中なら、その進み具合（0〜1）。そうでなければ null */
  joy: (id: string) => number | null;
}

export interface Point {
  x: number;
  y: number;
}

/** 点を動かす。点の場所は、描いているところの座標（at の中なら、その中）で表す。 */
export type Move = (p: Point) => void;

export interface Motion {
  at: (now: Now) => Move;
  /** 曲げる動きのときに、絵を分ける網の目の大きさ。曲げないなら Infinity */
  cell: number;
}

/** 1 周に count 回ゆれる、-1〜1 の値。phase は、ずらす量（1 で 1 回ぶん）。 */
export type Wave = (count: number, phase?: number) => number;

const waveAt = ({ turn }: Now): Wave => (count, phase = 0) => Math.sin((count * turn + phase) * Math.PI * 2);

function rotate(p: Point, x: number, y: number, angle: number) {
  const dx = p.x - x;
  const dy = p.y - y;
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  p.x = x + dx * cos - dy * sin;
  p.y = y + dx * sin + dy * cos;
}

/** そのままの形で、行ったり来たりする。 */
export function drift(count: number, dx: number, dy: number, phase = 0): Motion {
  return {
    cell: Infinity,
    at: (now) => {
      const amount = waveAt(now)(count, phase);
      return (p) => {
        p.x += dx * amount;
        p.y += dy * amount;
      };
    },
  };
}

/** (x, y) を軸にして、左右に degrees 度ずつ傾く。 */
export function swing(count: number, x: number, y: number, degrees: number, phase = 0): Motion {
  return {
    cell: Infinity,
    at: (now) => {
      const angle = (waveAt(now)(count, phase) * degrees * Math.PI) / 180;
      return (p) => rotate(p, x, y, angle);
    },
  };
}

/** (x, y) を動かさずに、横に sx、縦に sy の割合だけ、伸びたり縮んだりする。 */
export function stretch(count: number, x: number, y: number, sx: number, sy: number, phase = 0): Motion {
  return {
    cell: Infinity,
    at: (now) => {
      const amount = waveAt(now)(count, phase);
      return (p) => {
        p.x = x + (p.x - x) * (1 + sx * amount);
        p.y = y + (p.y - y) * (1 + sy * amount);
      };
    },
  };
}

/** 場所によって違う動きをさせて、曲げる。 */
export function bend(move: (p: Point, wave: Wave) => void, cell = 30): Motion {
  return {
    cell,
    at: (now) => {
      const wave = waveAt(now);
      return (p) => move(p, wave);
    },
  };
}

/** value が from から to へ進む間に、0 から 1 へなめらかに変わる。曲げる動きで、付け根を動かさないために使う。 */
export function ramp(value: number, from: number, to: number) {
  const ratio = Math.min(Math.max((value - from) / (to - from), 0), 1);
  return ratio * ratio * (3 - 2 * ratio);
}

/** 点を (x, y) のまわりに回す。曲げる動きで使う。 */
export function turn(p: Point, x: number, y: number, degrees: number) {
  rotate(p, x, y, (degrees * Math.PI) / 180);
}

/** まばたきで、目を閉じて開くまで（1 周を 1 とした長さ） */
const BLINK = 0.022;

/** まばたき。1 周に 2 回、phase で時期をずらす。目の高さ y に向けて open をつぶし、閉じている間だけ closed を出す。 */
export function blink(y: number, phase: number): { open: Motion; closed: Motion } {
  const squash = (height: (closing: number) => number): Motion => ({
    cell: Infinity,
    at: ({ turn: now }) => {
      const closing = Math.max(0, ...[0, 0.42].map((delay) => 1 - Math.abs((((now + phase + delay) % 1) / BLINK) * 2 - 1)));
      const ratio = height(closing);
      return (p) => void (p.y = y + (p.y - y) * ratio);
    },
  });
  return { open: squash((closing) => (closing < 0.4 ? 1 - closing * 1.7 : 0)), closed: squash((closing) => (closing < 0.4 ? 0 : 1)) };
}

/** まちがい id を見つけたとき、(x, y) を足もとにして、2 回はねて喜ぶ。grow は、ふくらむ割合。大きな物は、枠から出ないように小さくする。 */
export function joy(id: string, x: number, y: number, grow = 0.2): Motion {
  return {
    cell: Infinity,
    at: (now) => {
      const progress = now.joy(id);
      if (progress === null) return () => {};
      const rest = 1 - progress;
      const hop = Math.abs(Math.sin(progress * Math.PI * 2)) * rest;
      const angle = Math.sin(progress * Math.PI * 4) * rest * (0.04 + grow * 0.6);
      const width = 1 + grow * Math.sin(progress * Math.PI);
      const height = width + grow * 0.5 * hop;
      return (p) => {
        p.x = x + (p.x - x) * width;
        p.y = y + (p.y - y) * height;
        rotate(p, x, y, angle);
        p.y -= hop * (6 + grow * 50);
      };
    },
  };
}

/** 見つけたときだけ、1 から大きくなって戻る値を渡す。鼻を大きくふるなど、はねる代わりの喜び方に使う。 */
export function cheer(id: string, move: (p: Point, strength: number) => void, cell = 30): Motion {
  return {
    cell,
    at: (now) => {
      const progress = now.joy(id);
      if (progress === null) return () => {};
      const strength = Math.sin(progress * Math.PI * 4) * (1 - progress);
      return (p) => move(p, strength);
    },
  };
}

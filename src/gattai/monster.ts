// 広場にいるモンスター。合体した子は、元の 2 匹を覚えているので、いつでも分かれられる。

export interface Monster {
  readonly id: number;
  readonly number: number;
  /** 合体した子の、元の 2 匹。合体していなければ null */
  readonly parts: readonly [Monster, Monster] | null;
}

/** 全部分かれたときの、元の子たち */
export function leavesOf(monster: Monster): Monster[] {
  return monster.parts ? monster.parts.flatMap(leavesOf) : [monster];
}

/** この子と、分かれる途中で出てくる子の、全部の数 */
export function numbersIn(monster: Monster): number[] {
  return [monster.number, ...(monster.parts?.flatMap(numbersIn) ?? [])];
}

/** 足すと sum になる組を、少ない匹数で探す。なければ null */
export function findSum(monsters: readonly Monster[], sum: number): Monster[] | null {
  let best: Monster[] | null = null;
  const search = (from: number, rest: number, chosen: Monster[]) => {
    if (rest === 0) {
      if (chosen.length >= 2 && (!best || chosen.length < best.length)) best = chosen;
      return;
    }
    if (best && chosen.length + 1 >= best.length) return;
    for (let i = from; i < monsters.length; i++) {
      if (monsters[i].number <= rest) search(i + 1, rest - monsters[i].number, [...chosen, monsters[i]]);
    }
  };
  search(0, sum, []);
  return best;
}

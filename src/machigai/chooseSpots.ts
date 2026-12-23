import { centerOf, hitAreaOf, overlaps } from './hitArea';
import { ART_HEIGHT, ART_WIDTH, type Picture, type Spot } from './pictures/picture';

/** 組み合わせを作ってみる回数。この中から、前の回と一番違うものにする。 */
const TRIES = 60;

/**
 * 候補の中から、今回のまちがいを選ぶ。守ることは次の 3 つ。
 * 押す範囲どうしが重ならない。絵を 4 つに分けたどこかに固まらない。同じ種類ばかりにならない。
 * previous は、同じ絵で前に出したもの。なるべく違うものを選ぶ。
 */
export function chooseSpots(picture: Picture, previous: readonly string[] = [], random: () => number = Math.random): Spot[] {
  let best: Spot[] = [];
  let bestRepeats = Infinity;
  for (let made = 0; made < TRIES; ) {
    const spots = tryChoose(picture, random);
    if (!spots) continue;
    made += 1;
    const repeats = spots.filter(({ id }) => previous.includes(id)).length;
    if (repeats >= bestRepeats) continue;
    best = spots;
    bestRepeats = repeats;
  }
  return best;
}

/** 候補を混ぜた順に見て、入れられるものを入れていく。数が足りなければ null */
function tryChoose({ spots, count }: Picture, random: () => number): Spot[] | null {
  const limits = limitsFor(count);
  const chosen: Spot[] = [];
  for (const spot of shuffle(spots, random)) {
    const fits =
      chosen.every((other) => !overlaps(hitAreaOf(other), hitAreaOf(spot))) &&
      chosen.filter((other) => quarterOf(other) === quarterOf(spot)).length < limits.perQuarter &&
      chosen.filter(({ kind }) => kind === spot.kind).length < limits.perKind;
    if (fits) chosen.push(spot);
    if (chosen.length === count) return new Set(chosen.map(quarterOf)).size >= Math.min(count, 4) ? chosen : null;
  }
  return null;
}

/** 4 つに分けた 1 か所に入れてよい数と、同じ種類を入れてよい数 */
export function limitsFor(count: number) {
  return { perQuarter: Math.ceil(count / 3), perKind: Math.ceil(count / 3) };
}

/** 絵を 4 つに分けたときの、どこにあるか（0〜3） */
export function quarterOf(spot: Spot) {
  const { x, y } = centerOf(spot);
  return (x < ART_WIDTH / 2 ? 0 : 1) + (y < ART_HEIGHT / 2 ? 0 : 2);
}

function shuffle<T>(items: readonly T[], random: () => number): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

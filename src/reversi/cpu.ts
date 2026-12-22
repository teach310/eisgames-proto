import { type Board, findFlips, findMoves, isCorner, type Stone } from './rules';

// コンピューターの手の選び方。先読みはせず、今の盤だけを見て決める。

export type Level = 'weak' | 'normal' | 'strong';

type Random = () => number;

/**
 * いぬの打ち方の割合。smart は、よく考えた手（らいおんと同じ考え方）を打つ割合。
 * ほかの手番のうち careless の割合は、ひよこのような手で、残りは置けるところから適当に選ぶ。
 */
const NORMAL_MIX = { small: { smart: 0.15, careless: 0.8 }, large: { smart: 0.2, careless: 0.9 } };
/** らいおんが、ひよこのような手を打ってしまう割合。小さい盤は少しの工夫で大差がつくので、多めにする。 */
const STRONG_CARELESS = { small: 0.6, large: 0.38 };
/** らいおんが、取れる角を見落とさずに取る割合 */
const STRONG_TAKES_CORNER = 0.9;

/**
 * 打つマスを選ぶ。置けるところがあるときに呼ぶ。
 * いぬとらいおんは、小さい子でも勝てるように、手番ごとに決まった割合で不注意な手を打つ。
 */
export function chooseMove(board: Board, stone: Stone, level: Level, random: Random = Math.random): number {
  const moves = findMoves(board, stone);
  if (moves.length === 0) throw new Error('置けるところがありません');
  const size = board.size <= 6 ? 'small' : 'large';
  // 点数が同じときに、いつも同じマスを選ばないよう、少しだけ乱数を足す。
  const best = (candidates: number[], scoreMove: typeof scoreWeak) =>
    candidates
      .map((move) => ({ move, score: scoreMove(board, move, stone) + random() * 0.5 }))
      .reduce((top, next) => (next.score > top.score ? next : top)).move;
  const anyOf = (candidates: number[]) => candidates[Math.floor(random() * candidates.length)];

  if (level === 'weak') return best(moves, scoreWeak);
  if (level === 'normal') {
    const { smart, careless } = NORMAL_MIX[size];
    if (random() < smart) return best(moves, scoreStrong);
    return random() < careless ? best(moves, scoreWeak) : anyOf(moves);
  }
  const corners = moves.filter((move) => isCorner(board, move));
  if (corners.length > 0) {
    if (random() < STRONG_TAKES_CORNER) return best(corners, scoreStrong);
    const others = moves.filter((move) => !isCorner(board, move));
    return anyOf(others.length > 0 ? others : moves);
  }
  return best(moves, random() < STRONG_CARELESS[size] ? scoreWeak : scoreStrong);
}

/** ひよこの考え方: 取れる枚数が少ない手が好き。角と端を避け、相手が角を取れるようになる手を選びやすい。 */
function scoreWeak(board: Board, move: number, stone: Stone): number {
  return -findFlips(board, move, stone).length - scorePlace(board, move, stone);
}

/** よく考えた手: 角と端を取りにいき、角をゆずる手を避ける。 */
function scoreStrong(board: Board, move: number, stone: Stone): number {
  return findFlips(board, move, stone).length * 0.5 + scorePlace(board, move, stone);
}

/** 場所の良さ。角は取られないので高く、空いた角のとなりは、相手に角をゆずるので低い。 */
function scorePlace(board: Board, index: number, stone: Stone): number {
  const last = board.size - 1;
  const row = Math.floor(index / board.size);
  const col = index % board.size;
  const rowFromEdge = Math.min(row, last - row);
  const colFromEdge = Math.min(col, last - col);

  if (rowFromEdge === 0 && colFromEdge === 0) return 30;
  if (rowFromEdge <= 1 && colFromEdge <= 1) {
    const corner = (row <= 1 ? 0 : last) * board.size + (col <= 1 ? 0 : last);
    if (board.cells[corner] !== stone) return rowFromEdge === 1 && colFromEdge === 1 ? -15 : -8;
  }
  return rowFromEdge === 0 || colFromEdge === 0 ? 5 : 0;
}

import { type Board, findFlips, findMoves, type Stone } from './rules';

// コンピューターの手の選び方。先読みはせず、今の盤だけを見て決める。

export type Level = 'weak' | 'normal' | 'strong';

type Random = () => number;

/** 打つマスを選ぶ。置けるところがあるときに呼ぶ。 */
export function chooseMove(board: Board, stone: Stone, level: Level, random: Random = Math.random): number {
  const moves = findMoves(board, stone);
  if (moves.length === 0) throw new Error('置けるところがありません');
  const scoreMove = { weak: scoreWeak, normal: scoreNormal, strong: scoreStrong }[level];
  // 点数が同じときに、いつも同じマスを選ばないよう、少しだけ乱数を足す。
  const scored = moves.map((move) => ({ move, score: scoreMove(board, move, stone, random) + random() * 0.5 }));
  return scored.reduce((best, next) => (next.score > best.score ? next : best)).move;
}

/** よわい: 取れる枚数が少ない手が好き。角と端を避け、相手が角を取れるようになる手を選びやすい。 */
function scoreWeak(board: Board, move: number, stone: Stone): number {
  return -findFlips(board, move, stone).length - scorePlace(board, move, stone);
}

/** ふつう: 気まぐれに打つ。たくさん取れる手と角を、少しだけ選びやすい。 */
function scoreNormal(board: Board, move: number, stone: Stone, random: Random): number {
  return findFlips(board, move, stone).length + scorePlace(board, move, stone) * 0.05 + random() * 25;
}

/** つよい: 角と端を取りにいき、角をゆずる手を避ける。 */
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

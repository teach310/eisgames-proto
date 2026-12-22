// リバーシのルール。画面のことは何も知らない、計算だけの関数を置く。

/** 盤の 1 辺のマスの数。4 以上の偶数にする。変えると、マスの大きさも自動で変わる。 */
export const BOARD_SIZE = 8;

/** 石の種類。黒が遊ぶ人で先手、白がコンピューター。 */
export type Stone = 'black' | 'white';

export interface Board {
  readonly size: number;
  /** 左上から右へ、上の段から順に並べたマス。空きは null */
  readonly cells: readonly (Stone | null)[];
}

const DIRECTIONS = [
  [-1, 0], [-1, 1], [0, 1], [1, 1], [1, 0], [1, -1], [0, -1], [-1, -1],
] as const;

export function opponentOf(stone: Stone): Stone {
  return stone === 'black' ? 'white' : 'black';
}

/** 真ん中に 4 つ置いた、はじめの盤を作る。 */
export function createBoard(size = BOARD_SIZE): Board {
  const cells = new Array<Stone | null>(size * size).fill(null);
  const middle = size / 2;
  cells[(middle - 1) * size + middle - 1] = 'white';
  cells[(middle - 1) * size + middle] = 'black';
  cells[middle * size + middle - 1] = 'black';
  cells[middle * size + middle] = 'white';
  return { size, cells };
}

/** そこに置くとひっくり返るマスを、向きごとに、置いた場所から近い順で返す。空なら置けない。 */
export function findFlips(board: Board, index: number, stone: Stone): number[] {
  const { size, cells } = board;
  if (cells[index] !== null) return [];
  const startRow = Math.floor(index / size);
  const startCol = index % size;

  return DIRECTIONS.flatMap(([rowStep, colStep]) => {
    const line: number[] = [];
    let row = startRow + rowStep;
    let col = startCol + colStep;
    while (row >= 0 && row < size && col >= 0 && col < size) {
      const cell = cells[row * size + col];
      if (cell === null) return [];
      if (cell === stone) return line;
      line.push(row * size + col);
      row += rowStep;
      col += colStep;
    }
    return []; // 盤の端まで行っても、はさめなかった
  });
}

/** 置けるマスの一覧 */
export function findMoves(board: Board, stone: Stone): number[] {
  return board.cells.map((_, index) => index).filter((index) => findFlips(board, index, stone).length > 0);
}

/** 石を置いて、はさんだ石をひっくり返した新しい盤を返す。元の盤は変えない。 */
export function placeStone(board: Board, index: number, stone: Stone): Board {
  const flips = findFlips(board, index, stone);
  if (flips.length === 0) throw new Error(`置けないマスです: ${index}`);
  const cells = [...board.cells];
  for (const changed of [index, ...flips]) cells[changed] = stone;
  return { size: board.size, cells };
}

/** 盤の四隅かどうか。角の石は、はさまれないので二度とひっくり返らない。 */
export function isCorner(board: Board, index: number): boolean {
  const { size } = board;
  return [0, size - 1, size * (size - 1), size * size - 1].includes(index);
}

export interface NextTurn {
  /** 次に打つ石。どちらも置けず、終わりなら null */
  turn: Stone | null;
  /** 置けるところがなくて、おやすみになった石 */
  resting: Stone | null;
}

/** lastPlayed が打ったあと、次はどちらの番かを決める。 */
export function findNextTurn(board: Board, lastPlayed: Stone): NextTurn {
  const opponent = opponentOf(lastPlayed);
  if (findMoves(board, opponent).length > 0) return { turn: opponent, resting: null };
  if (findMoves(board, lastPlayed).length > 0) return { turn: lastPlayed, resting: opponent };
  return { turn: null, resting: null };
}

export function countStones(board: Board): Record<Stone, number> {
  return {
    black: board.cells.filter((cell) => cell === 'black').length,
    white: board.cells.filter((cell) => cell === 'white').length,
  };
}

/** 多いほうの石を返す。同じ数なら null */
export function findWinner(board: Board): Stone | null {
  const { black, white } = countStones(board);
  if (black === white) return null;
  return black > white ? 'black' : 'white';
}

import { describe, expect, test } from 'vitest';
import { chooseMove, type Level } from './cpu';
import { type Board, createBoard, findFlips, findMoves, findNextTurn, findWinner, placeStone, type Stone } from './rules';
import { BOARD_SIZES, STONES } from './settings';

type Player = (board: Board, stone: Stone, random: () => number) => number;

const cpu = (level: Level): Player => (board, stone, random) => chooseMove(board, stone, level, random);

/** でたらめに打つ人 */
const randomPlayer: Player = (board, stone, random) => {
  const moves = findMoves(board, stone);
  return moves[Math.floor(random() * moves.length)];
};

/** いつも一番たくさん取れるところに打つ人 */
const greedyPlayer: Player = (board, stone) =>
  findMoves(board, stone).reduce((best, move) =>
    findFlips(board, move, stone).length > findFlips(board, best, stone).length ? move : best,
  );

/** 毎回同じ結果になる乱数（mulberry32） */
function createRandom(seed: number) {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** human の石で打つほうが勝った割合。引き分けは勝ちに入れない。 */
function measureWinRate(size: number, stone: Stone, human: Player, computer: Player, games = 700): number {
  const random = createRandom(1);
  let wins = 0;
  for (let i = 0; i < games; i++) {
    let board = createBoard(size);
    let turn: Stone | null = 'black';
    while (turn) {
      board = placeStone(board, (turn === stone ? human : computer)(board, turn, random), turn);
      turn = findNextTurn(board, turn).turn;
    }
    if (findWinner(board) === stone) wins += 1;
  }
  return wins / games;
}

const CASES = BOARD_SIZES.flatMap((size) => STONES.map((stone) => [size, stone] as const));

describe.each(CASES)('%d マスの盤で、遊ぶ人が %s のときの強さ', (size, stone) => {
  const rates = Object.fromEntries(
    (['weak', 'normal', 'strong'] as const).map((level) => [
      level,
      { random: measureWinRate(size, stone, randomPlayer, cpu(level)), greedy: measureWinRate(size, stone, greedyPlayer, cpu(level)) },
    ]),
  );
  console.log(size, stone, JSON.stringify(rates));

  test('「よわい」には、でたらめに打ってもたいてい勝てる', () => {
    expect(rates.weak.random).toBeGreaterThan(0.85);
    expect(rates.weak.greedy).toBeGreaterThan(0.85);
  });

  test('「ふつう」は、でたらめに打つ人と勝ったり負けたりする', () => {
    expect(rates.normal.random).toBeGreaterThan(0.25);
    expect(rates.normal.random).toBeLessThan(0.55);
  });

  test('「つよい」は「ふつう」より勝ちにくい', () => {
    expect(rates.strong.random).toBeLessThan(rates.normal.random - 0.1);
    expect(measureWinRate(size, stone, cpu('normal'), cpu('strong'))).toBeLessThan(0.4);
  });
});

test('「つよい」は、取れる角があれば取る', () => {
  const { size, cells: start } = createBoard(8);
  const cells = [...start];
  cells[1] = 'black';
  cells[2] = 'white';
  expect(chooseMove({ size, cells }, 'white', 'strong')).toBe(0);
});

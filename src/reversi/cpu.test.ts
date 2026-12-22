import { describe, expect, test } from 'vitest';
import { chooseMove, type Level } from './cpu';
import { type Board, createBoard, findFlips, findMoves, findNextTurn, findWinner, isCorner, placeStone, type Stone } from './rules';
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

/** 角が取れれば取り、ほかはでたらめに打つ人（角を覚えた子のつもり） */
const cornerPlayer: Player = (board, stone, random) => {
  const moves = findMoves(board, stone);
  const corners = moves.filter((move) => isCorner(board, move));
  const candidates = corners.length > 0 ? corners : moves;
  return candidates[Math.floor(random() * candidates.length)];
};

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

// 勝率の目安は、でたらめに打つ人で、いぬに約 65%、らいおんに約 25%。
describe.each(CASES)('%d マスの盤で、遊ぶ人が %s のときの強さ', (size, stone) => {
  const rate = (human: Player, level: Level) => measureWinRate(size, stone, human, cpu(level));
  const weak = rate(randomPlayer, 'weak');
  const normal = rate(randomPlayer, 'normal');
  const strong = rate(randomPlayer, 'strong');

  test('「よわい」には、でたらめに打ってもたいてい勝てる', () => {
    expect(weak).toBeGreaterThan(0.85);
    expect(rate(greedyPlayer, 'weak')).toBeGreaterThan(0.85);
  });

  test('ひよこ、いぬ、らいおんの順に勝ちにくくなる', () => {
    expect(normal).toBeLessThan(weak - 0.15);
    expect(strong).toBeLessThan(normal - 0.2);
  });

  test('でたらめに打つ人の勝率が、目安から大きく外れない', () => {
    expect(normal).toBeGreaterThan(0.56);
    expect(normal).toBeLessThan(0.74);
    expect(strong).toBeGreaterThan(0.18);
    expect(strong).toBeLessThan(0.34);
  });

  test('「つよい」にも、角を取るようにすると勝ちやすくなる', () => {
    expect(rate(cornerPlayer, 'strong')).toBeGreaterThan(strong + 0.05);
  });
});

test('「つよい」は、取れる角をたいてい取る', () => {
  const { size, cells: start } = createBoard(8);
  const cells = [...start];
  cells[1] = 'black';
  cells[2] = 'white';
  const random = createRandom(1);
  const taken = Array.from({ length: 1000 }, () => chooseMove({ size, cells }, 'white', 'strong', random)).filter((move) => move === 0);
  expect(taken.length).toBeGreaterThan(850);
});

import { describe, expect, test } from 'vitest';
import { chooseMove } from './cpu';
import { Match } from './match';
import { type Board, createBoard, findMoves, findNextTurn, findWinner, type Stone } from './rules';

function parse(...rows: string[]): Board {
  const cells = [...rows.join('')].map((char) => (char === 'b' ? 'black' : char === 'w' ? 'white' : null));
  return { size: rows.length, cells };
}

describe('白で遊ぶとき', () => {
  test('コンピューターの黒が先に打つ。その 1 手は、もどせない', () => {
    const match = new Match(6, 'white');
    expect(match.cpu).toBe('black');
    match.place(8, 'black');
    expect(match.canUndo).toBe(false);
    const afterFirst = match.board;
    expect(match.undo()).toBe(false);
    expect(match.board).toBe(afterFirst);
  });

  test('もどすと、自分が打つ直前（コンピューターの 1 手目のあと）に戻る', () => {
    const match = new Match(6, 'white');
    match.place(8, 'black');
    const beforeMine = match.board;
    match.place(findMoves(match.board, 'white')[0], 'white');
    match.place(findMoves(match.board, 'black')[0], 'black');
    expect(match.undo()).toBe(true);
    expect(match.board).toEqual(beforeMine);
    expect(match.canUndo).toBe(false);
  });

  test('多いほうが白なら勝ち、黒なら負け', () => {
    const match = new Match(6, 'white');
    match.board = parse('ww', 'wb');
    expect(match.result).toBe('win');
    match.board = parse('bb', 'wb');
    expect(match.result).toBe('lose');
    match.board = parse('bw', 'wb');
    expect(match.result).toBe('draw');
  });
});

test('黒で遊ぶときは、1 手目からもどせて、多いほうが黒なら勝ち', () => {
  const match = new Match(6, 'black');
  match.place(8, 'black');
  expect(match.undo()).toBe(true);
  expect(match.board).toEqual(createBoard(6));
  match.board = parse('bb', 'wb');
  expect(match.result).toBe('win');
});

test.each([
  [6, 'black'], [6, 'white'], [8, 'black'], [8, 'white'],
] as const)('%d マスの盤で %s で最後まで遊び、全部もどすと、最初の自分の番に戻る', (size, player) => {
  const match = new Match(size, player);
  let turn: Stone | null = 'black';
  let firstBoard: Board | null = null;
  while (turn) {
    if (turn === player) firstBoard ??= match.board;
    match.place(chooseMove(match.board, turn, 'normal', () => 0.5), turn);
    turn = findNextTurn(match.board, turn).turn;
  }
  const winner = findWinner(match.board);
  expect(match.result).toBe(winner === null ? 'draw' : winner === player ? 'win' : 'lose');
  while (match.undo());
  expect(match.board).toEqual(firstBoard);
});

test.each(['black', 'white'] as const)('%s で遊ぶとき、「やめる」で確かめるのは、自分が打ったあとだけ', (player) => {
  const match = new Match(6, player);
  if (player === 'white') match.place(findMoves(match.board, 'black')[0], 'black');
  expect(match.shouldAskBeforeQuit).toBe(false);
  match.place(findMoves(match.board, player)[0], player);
  expect(match.shouldAskBeforeQuit).toBe(true);
  match.undo();
  expect(match.shouldAskBeforeQuit).toBe(false);
});

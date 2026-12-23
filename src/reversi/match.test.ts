import { afterEach, describe, expect, test, vi } from 'vitest';
import { chooseMove } from './cpu';
import { Match } from './match';
import { OPPONENTS } from './opponents';
import { type Board, createBoard, findMoves, findWinner, type Stone } from './rules';

function parse(...rows: string[]): Board {
  const cells = [...rows.join('')].map((char) => (char === 'b' ? 'black' : char === 'w' ? 'white' : null));
  return { size: rows.length, cells };
}

const [chick] = OPPONENTS;

describe('白で遊ぶとき', () => {
  test('コンピューターの黒が先に打つ。その 1 手は、もどせない', () => {
    const match = new Match(6, chick, 'white');
    expect(match.cpuOf('black')).toBe(chick);
    expect(match.cpuOf('white')).toBeNull();
    match.place(8);
    expect(match.canUndo).toBe(false);
    const afterFirst = match.board;
    expect(match.undo()).toBe(false);
    expect(match.board).toBe(afterFirst);
  });

  test('もどすと、自分が打つ直前（コンピューターの 1 手目のあと）に戻る', () => {
    const match = new Match(6, chick, 'white');
    match.place(8);
    const beforeMine = match.board;
    match.place(findMoves(match.board, 'white')[0]);
    match.place(findMoves(match.board, 'black')[0]);
    expect(match.undo()).toBe(true);
    expect(match.board).toEqual(beforeMine);
    expect(match.canUndo).toBe(false);
  });

  test('多いほうが白なら勝ち、黒なら負け', () => {
    const match = new Match(6, chick, 'white');
    match.board = parse('ww', 'wb');
    expect(match.result).toMatchObject({ winner: 'white', title: 'やったね！', message: 'きみの かち', isCheerful: true, hasConfetti: true, crown: 'weak' });
    match.board = parse('bb', 'wb');
    expect(match.result).toMatchObject({ winner: 'black', title: 'たのしかったね！', message: 'ひよこの かち', isCheerful: false, hasConfetti: false, crown: null });
    match.board = parse('bw', 'wb');
    expect(match.result).toMatchObject({ winner: null, title: 'すごい！', hasConfetti: false, crown: null });
  });
});

test('黒で遊ぶときは、1 手目からもどせて、多いほうが黒なら勝ち', () => {
  const match = new Match(6, chick, 'black');
  match.place(8);
  expect(match.undo()).toBe(true);
  expect(match.board).toEqual(createBoard(6));
  match.board = parse('bb', 'wb');
  expect(match.result).toMatchObject({ winner: 'black', title: 'やったね！', message: 'きみの かち', isCheerful: true, hasConfetti: true, crown: 'weak' });
});

test.each([
  [6, 'black'], [6, 'white'], [8, 'black'], [8, 'white'],
] as const)('%d マスの盤で %s で最後まで遊び、全部もどすと、最初の自分の番に戻る', (size, player) => {
  const match = new Match(size, chick, player);
  let firstBoard: Board | null = null;
  while (match.turn) {
    if (match.turn === player) firstBoard ??= match.board;
    match.place(chooseMove(match.board, match.turn, 'normal', () => 0.5));
  }
  const winner = findWinner(match.board);
  expect(match.result.winner).toBe(winner);
  expect(match.result.crown).toBe(winner === player ? 'weak' : null);
  while (match.undo());
  expect(match.board).toEqual(firstBoard);
  expect(match.turn).toBe(player);
});

test.each(['black', 'white'] as const)('%s で遊ぶとき、「やめる」で確かめるのは、自分が打ったあとだけ', (player) => {
  const match = new Match(6, chick, player);
  if (player === 'white') match.place(findMoves(match.board, 'black')[0]);
  expect(match.shouldAskBeforeQuit).toBe(false);
  match.place(findMoves(match.board, player)[0]);
  expect(match.shouldAskBeforeQuit).toBe(true);
  match.undo();
  expect(match.shouldAskBeforeQuit).toBe(false);
});

test('コンピューターと遊ぶときは、遊ぶ人をいつも左に出し、「きみ」「あいて」と呼ぶ', () => {
  const match = new Match(6, chick, 'white');
  expect([match.left, match.right]).toEqual(['white', 'black']);
  expect([match.turnLabel('white'), match.turnLabel('black')]).toEqual(['◀ きみの ばん', 'あいての ばん ▶']);
  expect([match.restingLabel('white'), match.restingLabel('black')]).toEqual(['きみは おやすみ', 'あいては おやすみ']);
  expect([match.faceOf('white'), match.faceOf('black'), match.resultFaceOf('white'), match.resultFaceOf('black')]).toEqual(['stone', 'chick', 'stone', 'chick']);
  expect(match.showsTurnPassing).toBe(false);
});

describe('二人で遊ぶとき', () => {
  afterEach(() => vi.unstubAllGlobals());

  /** 白が左上に打つと、黒は置けずにおやすみになり、続けて白が一番下の段に打てる盤 */
  function createRestingMatch() {
    const match = new Match(6, null, 'black');
    match.board = parse('.bw...', '......', '......', '......', '......', '...bbw');
    match.turn = 'white';
    return match;
  }

  test.each([6, 8])('%d マスの盤で、黒から交代で打ち、最後まで打って全部もどすと、1 手ずつ最初に戻る', (size) => {
    const match = new Match(size, null, 'black');
    const steps: { board: Board; turn: Stone }[] = [];
    expect(match.turn).toBe('black');
    while (match.turn) {
      const { board, turn } = match;
      expect(match.cpuOf(turn)).toBeNull();
      steps.push({ board, turn });
      match.place(chooseMove(board, turn, 'normal', () => 0.5));
      if (match.turn && !match.resting) expect(match.turn).not.toBe(turn);
    }
    while (steps.length > 0) {
      expect(match.canUndo).toBe(true);
      expect(match.undo()).toBe(true);
      expect({ board: match.board, turn: match.turn }).toEqual(steps.pop());
    }
    expect(match.board).toEqual(createBoard(size));
    expect(match.undo()).toBe(false);
  });

  test('置けない人はおやすみになり、同じ人が続けて打つ。もどすと、おやすみをはさんでも 1 手ずつ戻る', () => {
    const match = createRestingMatch();
    const first = match.board;
    match.place(0);
    expect(match).toMatchObject({ resting: 'black', turn: 'white' });
    expect(match.restingLabel('black')).toBe('くろは おやすみ');
    expect(match.restingLabel('white')).toBe('しろは おやすみ');
    const second = match.board;
    match.place(32);
    expect(match).toMatchObject({ resting: null, turn: null });
    match.undo();
    expect(match).toMatchObject({ board: second, turn: 'white', resting: null });
    match.undo();
    expect(match).toMatchObject({ board: first, turn: 'white', resting: null });
  });

  test('「やめる」で確かめるのは、1 手でも打たれているときだけ', () => {
    const match = new Match(6, null, 'white');
    expect(match.shouldAskBeforeQuit).toBe(false);
    match.place(findMoves(match.board, 'black')[0]);
    expect(match.shouldAskBeforeQuit).toBe(true);
    match.undo();
    expect(match.shouldAskBeforeQuit).toBe(false);
  });

  test('どちらが勝ってもお祝いにして、王冠は出さない', () => {
    const match = new Match(6, null, 'black');
    const party = { isCheerful: true, hasConfetti: true, crown: null };
    match.board = parse('bb', 'wb');
    expect(match.result).toMatchObject({ winner: 'black', title: 'くろの かち！', ...party });
    match.board = parse('ww', 'wb');
    expect(match.result).toMatchObject({ winner: 'white', title: 'しろの かち！', ...party });
    match.board = parse('bw', 'wb');
    expect(match.result).toMatchObject({ winner: null, title: 'ひきわけ', isCheerful: true, crown: null });
    expect([match.resultFaceOf('black'), match.resultFaceOf('white')]).toEqual(['kid', 'kid']);
  });

  test('石の色の設定が白でも、黒が左で先に打つ。設定と王冠の記録は変えない', async () => {
    const saved = new Map([['eisgames.reversi.playerStone', 'white'], ['eisgames.reversi.boardSize', '8'], ['eisgames.reversi.beaten', '["weak"]']]);
    const before = [...saved];
    vi.stubGlobal('localStorage', { getItem: (key: string) => saved.get(key) ?? null, setItem: (key: string, value: string) => void saved.set(key, value) });
    vi.resetModules();
    const { boardSize, playerStone } = await import('./settings');
    const match = new Match(boardSize.load(), null, playerStone.load());
    expect(match).toMatchObject({ left: 'black', right: 'white', turn: 'black' });
    expect([match.turnLabel('black'), match.turnLabel('white')]).toEqual(['◀ くろの ばん', 'しろの ばん ▶']);
    expect(match.board.size).toBe(8);
    while (match.turn) match.place(findMoves(match.board, match.turn)[0]);
    expect(match.result.crown).toBeNull();
    expect([...saved]).toEqual(before);
  });
});

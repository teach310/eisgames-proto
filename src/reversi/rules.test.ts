import { describe, expect, test } from 'vitest';
import { type Board, countStones, createBoard, findFlips, findMoves, findNextTurn, findWinner, isCorner, placeStone, type Stone } from './rules';

/** 絵から盤を作る。b = 黒、w = 白、. = 空き */
function parse(...rows: string[]): Board {
  const cells = [...rows.join('')].map((char) => (char === 'b' ? 'black' : char === 'w' ? 'white' : null));
  return { size: rows.length, cells };
}

describe('はじめの盤', () => {
  test('8x8 で、2 つずつ置いてある', () => {
    const board = createBoard(8);
    expect(board.cells).toHaveLength(64);
    expect(countStones(board)).toEqual({ black: 2, white: 2 });
  });

  test('真ん中の左上と右下が白、右上と左下が黒', () => {
    const { cells } = createBoard(8);
    expect([cells[27], cells[28], cells[35], cells[36]]).toEqual(['white', 'black', 'black', 'white']);
  });

  test('黒が置けるのは 4 か所', () => {
    expect(findMoves(createBoard(8), 'black')).toEqual([19, 26, 37, 44]);
  });

  test('6x6 でも、真ん中に 2 つずつ置いてある', () => {
    const board = createBoard(6);
    expect(board.cells).toHaveLength(36);
    expect(countStones(board)).toEqual({ black: 2, white: 2 });
    expect([14, 15, 20, 21].map((index) => board.cells[index])).toEqual(['white', 'black', 'black', 'white']);
    expect(findMoves(createBoard(6), 'black')).toEqual([8, 13, 22, 27]);
  });
});

describe('ひっくり返し', () => {
  test('8 方向を一度にひっくり返す', () => {
    const board = parse(
      'b.b.b',
      '.www.',
      'bw.wb',
      '.www.',
      'b.b.b',
    );
    expect(findFlips(board, 12, 'black')).toHaveLength(8);
    expect(countStones(placeStone(board, 12, 'black'))).toEqual({ black: 17, white: 0 });
  });

  test('はさんだ石だけを、置いた場所から近い順に返す', () => {
    const board = parse(
      '.wwb',
      'w...',
      'w...',
      '....',
    );
    // 右ははさめる。下は、その先に黒がないので変わらない。
    expect(findFlips(board, 0, 'black')).toEqual([1, 2]);
  });

  test('盤の右端から次の段の左端へは続かない', () => {
    const board = parse(
      '..bw',
      'wb..',
      '....',
      '....',
    );
    expect(findFlips(board, 6, 'white')).toEqual([5]);
    expect(findFlips(parse('..ww', 'b...', '....', '....'), 1, 'black')).toEqual([]);
  });

  test('石のあるマスや、はさめないマスには置けない', () => {
    const board = createBoard(8);
    expect(findFlips(board, 14, 'black')).toEqual([]);
    expect(() => placeStone(board, 0, 'black')).toThrow();
  });

  test('元の盤は変わらない（もどすときに使うため）', () => {
    const board = createBoard(8);
    placeStone(board, 19, 'black');
    expect(board).toEqual(createBoard(8));
  });
});

describe('次の番', () => {
  test('ふつうは相手の番になる', () => {
    expect(findNextTurn(placeStone(createBoard(8), 19, 'black'), 'black')).toEqual({ turn: 'white', resting: null });
  });

  test('相手に置けるところがなければ、相手はおやすみで、続けて打つ', () => {
    const board = parse(
      'bw..',
      '....',
      '....',
      '....',
    );
    expect(findNextTurn(board, 'black')).toEqual({ turn: 'black', resting: 'white' });
  });

  test('空きがあっても、どちらも置けなければ終わる', () => {
    const board = parse(
      'bb..',
      '....',
      '....',
      '..ww',
    );
    expect(findNextTurn(board, 'black')).toEqual({ turn: null, resting: null });
    expect(findNextTurn(board, 'white')).toEqual({ turn: null, resting: null });
  });

  test('盤がうまったら終わる', () => {
    expect(findNextTurn(parse('bw', 'wb'), 'black').turn).toBeNull();
  });
});

test.each([6, 8])('%d マスの盤で最後まで打つと、どちらも置けなくなって終わる', (size) => {
  let board = createBoard(size);
  let turn: Stone | null = 'black';
  let moves = 0;
  while (turn) {
    board = placeStone(board, findMoves(board, turn)[0], turn);
    turn = findNextTurn(board, turn).turn;
    moves += 1;
  }
  const { black, white } = countStones(board);
  expect(black + white).toBe(moves + 4);
  expect([findMoves(board, 'black'), findMoves(board, 'white')]).toEqual([[], []]);
});

test('多いほうが勝ちで、同じ数なら引き分け', () => {
  expect(findWinner(parse('bb', 'bw'))).toBe('black');
  expect(findWinner(parse('ww', 'bw'))).toBe('white');
  expect(findWinner(parse('bw', 'wb'))).toBeNull();
});

test('角は四隅の 4 か所だけ', () => {
  const corners = (size: number) => {
    const board = createBoard(size);
    return board.cells.map((_, index) => index).filter((index) => isCorner(board, index));
  };
  expect(corners(8)).toEqual([0, 7, 56, 63]);
  expect(corners(6)).toEqual([0, 5, 30, 35]);
});

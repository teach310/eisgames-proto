import { describe, expect, test } from 'vitest';
import { type Board, countStones, createBoard, findFlips, findMoves, findNextTurn, findWinner, placeStone } from './rules';

/** 絵から盤を作る。o = おひさま、x = しずく、. = 空き */
function parse(...rows: string[]): Board {
  const cells = [...rows.join('')].map((char) => (char === 'o' ? 'sun' : char === 'x' ? 'drop' : null));
  return { size: rows.length, cells };
}

describe('はじめの盤', () => {
  test('6x6 で、2 つずつ置いてある', () => {
    const board = createBoard();
    expect(board.cells).toHaveLength(36);
    expect(countStones(board)).toEqual({ sun: 2, drop: 2 });
  });

  test('おひさまが置けるのは 4 か所', () => {
    expect(findMoves(createBoard(), 'sun')).toEqual([8, 13, 22, 27]);
  });

  test('盤の大きさを変えられる', () => {
    expect(createBoard(8).cells).toHaveLength(64);
    expect(findMoves(createBoard(8), 'sun')).toHaveLength(4);
  });
});

describe('ひっくり返し', () => {
  test('8 方向を一度にひっくり返す', () => {
    const board = parse(
      'o.o.o',
      '.xxx.',
      'ox.xo',
      '.xxx.',
      'o.o.o',
    );
    expect(findFlips(board, 12, 'sun')).toHaveLength(8);
    expect(countStones(placeStone(board, 12, 'sun'))).toEqual({ sun: 17, drop: 0 });
  });

  test('はさんだ石だけを、置いた場所から近い順に返す', () => {
    const board = parse(
      '.xxo',
      'x...',
      'x...',
      '....',
    );
    // 右ははさめる。下は、その先におひさまがないので変わらない。
    expect(findFlips(board, 0, 'sun')).toEqual([1, 2]);
  });

  test('盤の右端から次の段の左端へは続かない', () => {
    const board = parse(
      '..ox',
      'xo..',
      '....',
      '....',
    );
    expect(findFlips(board, 6, 'drop')).toEqual([5]);
    expect(findFlips(parse('..xx', 'o...', '....', '....'), 1, 'sun')).toEqual([]);
  });

  test('石のあるマスや、はさめないマスには置けない', () => {
    const board = createBoard();
    expect(findFlips(board, 14, 'sun')).toEqual([]);
    expect(() => placeStone(board, 0, 'sun')).toThrow();
  });

  test('元の盤は変わらない（もどすときに使うため）', () => {
    const board = createBoard();
    placeStone(board, 8, 'sun');
    expect(board).toEqual(createBoard());
  });
});

describe('次の番', () => {
  test('ふつうは相手の番になる', () => {
    expect(findNextTurn(placeStone(createBoard(), 8, 'sun'), 'sun')).toEqual({ turn: 'drop', resting: null });
  });

  test('相手に置けるところがなければ、相手はおやすみで、続けて打つ', () => {
    const board = parse(
      'ox..',
      '....',
      '....',
      '....',
    );
    expect(findNextTurn(board, 'sun')).toEqual({ turn: 'sun', resting: 'drop' });
  });

  test('空きがあっても、どちらも置けなければ終わる', () => {
    const board = parse(
      'oo..',
      '....',
      '....',
      '..xx',
    );
    expect(findNextTurn(board, 'sun')).toEqual({ turn: null, resting: null });
    expect(findNextTurn(board, 'drop')).toEqual({ turn: null, resting: null });
  });

  test('盤がうまったら終わる', () => {
    expect(findNextTurn(parse('ox', 'xo'), 'sun').turn).toBeNull();
  });
});

test('多いほうが勝ちで、同じ数なら引き分け', () => {
  expect(findWinner(parse('oo', 'ox'))).toBe('sun');
  expect(findWinner(parse('xx', 'ox'))).toBe('drop');
  expect(findWinner(parse('ox', 'xo'))).toBeNull();
});

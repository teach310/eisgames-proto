import { afterEach, describe, expect, test, vi } from 'vitest';

/** 保存された記録がある端末で、ページを開いたときと同じ状態にする。 */
async function openPage(storage: Pick<Storage, 'getItem' | 'setItem'>) {
  vi.resetModules();
  vi.stubGlobal('localStorage', storage);
  return import('./settings');
}

function createStorage(initial: string | null) {
  const saved = new Map<string, string>();
  return {
    getItem: (key: string) => saved.get(key) ?? initial,
    setItem: (key: string, value: string) => void saved.set(key, value),
  };
}

const brokenStorage = {
  getItem: () => {
    throw new Error('使えません');
  },
  setItem: () => {
    throw new Error('使えません');
  },
};

afterEach(() => vi.unstubAllGlobals());

describe('盤の大きさ', () => {
  test('はじめは 6x6 で、選んだ大きさを次に開いたときも覚えている', async () => {
    const storage = createStorage(null);
    const first = await openPage(storage);
    expect(first.boardSize.load()).toBe(6);
    first.boardSize.save(8);
    expect(first.boardSize.load()).toBe(8);
    expect((await openPage(storage)).boardSize.load()).toBe(8);
  });

  test.each(['', '4', '7', '10', '{', 'null', '8x8', '[8]'])('選べない記録「%s」は 6x6 として扱う', async (text) => {
    expect((await openPage(createStorage(text))).boardSize.load()).toBe(6);
  });
});

describe('石の色', () => {
  test('はじめは黒で、選んだ色を次に開いたときも覚えている', async () => {
    const storage = createStorage(null);
    const first = await openPage(storage);
    expect(first.playerStone.load()).toBe('black');
    first.playerStone.save('white');
    const second = await openPage(storage);
    expect(second.playerStone.load()).toBe('white');
    expect(second.boardSize.load()).toBe(6);
  });

  test.each(['', 'White', 'red', '{', 'null', '1', '"white"'])('選べない記録「%s」は黒として扱う', async (text) => {
    expect((await openPage(createStorage(text))).playerStone.load()).toBe('black');
  });
});

test('localStorage が使えなくても、開いている間は覚えている', async () => {
  const { boardSize, playerStone } = await openPage(brokenStorage);
  expect([boardSize.load(), playerStone.load()]).toEqual([6, 'black']);
  boardSize.save(8);
  playerStone.save('white');
  expect([boardSize.load(), playerStone.load()]).toEqual([8, 'white']);
});

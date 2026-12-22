import { afterEach, expect, test, vi } from 'vitest';

/** 保存された記録がある端末で、ページを開いたときと同じ状態にする。 */
async function openPage(storage: { getItem: () => string | null; setItem: (key: string, value: string) => void }) {
  vi.resetModules();
  vi.stubGlobal('localStorage', storage);
  return import('./boardSize');
}

function createStorage(initial: string | null) {
  let saved = initial;
  return { getItem: () => saved, setItem: (_key: string, value: string) => void (saved = value) };
}

afterEach(() => vi.unstubAllGlobals());

test('はじめは 6x6 で、選んだ大きさを次に開いたときも覚えている', async () => {
  const storage = createStorage(null);
  const first = await openPage(storage);
  expect(first.loadBoardSize()).toBe(6);
  first.saveBoardSize(8);
  expect(first.loadBoardSize()).toBe(8);
  expect((await openPage(storage)).loadBoardSize()).toBe(8);
});

test.each(['', '4', '7', '10', '{', 'null', '8x8', '[8]'])('選べない記録「%s」は 6x6 として扱う', async (text) => {
  expect((await openPage(createStorage(text))).loadBoardSize()).toBe(6);
});

test('localStorage が使えなくても、開いている間は覚えている', async () => {
  const fail = () => {
    throw new Error('使えません');
  };
  const { loadBoardSize, saveBoardSize } = await openPage({ getItem: fail, setItem: fail });
  expect(loadBoardSize()).toBe(6);
  saveBoardSize(8);
  expect(loadBoardSize()).toBe(8);
});

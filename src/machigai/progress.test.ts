import { afterEach, beforeEach, expect, test, vi } from 'vitest';

/** ページを開き直したときと同じように、覚えている記録がない状態で読み込む。 */
async function openPage() {
  vi.resetModules();
  return import('./progress');
}

function stubStorage(initial: string | null) {
  let saved = initial;
  vi.stubGlobal('localStorage', { getItem: () => saved, setItem: (_key: string, value: string) => (saved = value) });
}

beforeEach(() => stubStorage(null));
afterEach(() => vi.unstubAllGlobals());

test('全部見つけた絵を、次に開いたときも覚えている', async () => {
  const first = await openPage();
  expect(first.loadFinished().size).toBe(0);
  first.recordFinished('umi');
  first.recordFinished('uchuu');
  first.recordFinished('umi');
  expect([...(await openPage()).loadFinished()]).toEqual(['umi', 'uchuu']);
});

test.each(['{', 'null', '"umi"', '{"umi":true}', '[1,"unknown",null]'])('壊れた記録 %s は、記録なしとして扱う', async (text) => {
  stubStorage(text);
  expect((await openPage()).loadFinished().size).toBe(0);
});

test('localStorage が使えなくても、開いている間は覚えている', async () => {
  const fail = () => {
    throw new Error('使えません');
  };
  vi.stubGlobal('localStorage', { getItem: fail, setItem: fail });
  const { loadFinished, recordFinished } = await openPage();
  expect(loadFinished().size).toBe(0);
  recordFinished('umi');
  expect([...loadFinished()]).toEqual(['umi']);
});

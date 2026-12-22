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

test('勝った相手を、次に開いたときも覚えている', async () => {
  const first = await openPage();
  expect(first.loadBeaten().size).toBe(0);
  first.recordWin('weak');
  first.recordWin('normal');
  first.recordWin('weak');
  expect([...(await openPage()).loadBeaten()]).toEqual(['weak', 'normal']);
});

test.each(['{', 'null', '"weak"', '{"weak":true}', '[1,"unknown",null]'])('壊れた記録 %s は、記録なしとして扱う', async (text) => {
  stubStorage(text);
  expect((await openPage()).loadBeaten().size).toBe(0);
});

test('localStorage が使えなくても、開いている間は覚えている', async () => {
  const fail = () => {
    throw new Error('使えません');
  };
  vi.stubGlobal('localStorage', { getItem: fail, setItem: fail });
  const { loadBeaten, recordWin } = await openPage();
  expect(loadBeaten().size).toBe(0);
  recordWin('weak');
  expect([...loadBeaten()]).toEqual(['weak']);
});

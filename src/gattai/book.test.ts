import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { keyOf, RECIPES } from './recipes';

/** ページを開き直したときと同じように、覚えている記録がない状態で読み込む。 */
async function openPage() {
  vi.resetModules();
  return import('./book');
}

function stubStorage(initial: string | null) {
  let saved = initial;
  vi.stubGlobal('localStorage', { getItem: () => saved, setItem: (_key: string, value: string) => (saved = value) });
}

beforeEach(() => stubStorage(null));
afterEach(() => vi.unstubAllGlobals());

test('会った子と作り方を、次に開いたときも覚えている。3と4、4と3 は 1 つと数える', async () => {
  const first = await openPage();
  expect(first.loadBook()).toEqual({ met: new Set(), recipes: new Set() });
  first.recordMet([1, 3]);
  first.recordRecipe({ small: 3, big: 4 });
  first.recordRecipe({ small: 3, big: 4 });
  expect((await openPage()).loadBook()).toEqual({ met: new Set([1, 3, 7]), recipes: new Set(['3+4']) });
});

test('25 個の作り方を、全部残せる', async () => {
  const { recordRecipe } = await openPage();
  RECIPES.forEach(recordRecipe);
  expect([...(await openPage()).loadBook().recipes].sort()).toEqual(RECIPES.map(keyOf).sort());
});

test.each(['{', 'null', '[]', '"a"', '{"met":3,"recipes":{}}', '{"met":[0,11,"1",null],"recipes":["4+3","9+9",1]}'])('壊れた記録 %s は、記録なしとして扱う', async (text) => {
  stubStorage(text);
  expect((await openPage()).loadBook()).toEqual({ met: new Set(), recipes: new Set() });
});

test('localStorage が使えなくても、開いている間は覚えている', async () => {
  const fail = () => {
    throw new Error('使えません');
  };
  vi.stubGlobal('localStorage', { getItem: fail, setItem: fail });
  const { loadBook, recordRecipe } = await openPage();
  recordRecipe({ small: 1, big: 1 });
  expect(loadBook()).toEqual({ met: new Set([2]), recipes: new Set(['1+1']) });
});

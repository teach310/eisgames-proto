import { BIGGEST, keyOf, type Recipe, type RecipeKey, RECIPES } from './recipes';

// 図鑑の記録（会った子と、作ったことのある作り方）。遊んでいる端末の中（localStorage）だけに残す。

const STORAGE_KEY = 'eisgames.gattai.book';
const KEYS: readonly RecipeKey[] = RECIPES.map(keyOf);

export interface Book {
  met: ReadonlySet<number>;
  recipes: ReadonlySet<RecipeKey>;
}

/** 開いている間の記録。localStorage が使えなくても、ページを閉じるまでは覚えておく。 */
const met = new Set<number>();
const recipes = new Set<RecipeKey>();

export function loadBook(): Book {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}');
    const { met: savedMet, recipes: savedRecipes } = (saved ?? {}) as Record<string, unknown>;
    // 壊れた記録や、知らない数は無視する。
    if (Array.isArray(savedMet)) for (let i = 1; i <= BIGGEST; i++) if (savedMet.includes(i)) met.add(i);
    if (Array.isArray(savedRecipes)) KEYS.filter((key) => savedRecipes.includes(key)).forEach((key) => recipes.add(key));
  } catch {
    // 読めないときは、開いている間の記録だけを使う。
  }
  return { met: new Set(met), recipes: new Set(recipes) };
}

export function recordMet(numbers: readonly number[]) {
  loadBook();
  if (numbers.every((number) => met.has(number))) return;
  numbers.forEach((number) => met.add(number));
  save();
}

export function recordRecipe(recipe: Recipe) {
  loadBook();
  recipes.add(keyOf(recipe));
  met.add(recipe.small + recipe.big);
  save();
}

function save() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ met: [...met], recipes: [...recipes] }));
  } catch {
    // 保存できなくても、ゲームは続けられる。
  }
}

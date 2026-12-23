// 作り方（足し算の組み合わせ）。3と4、4と3 は、同じ作り方として数える。

export const BIGGEST = 10;

export interface Recipe {
  /** 小さいほう（同じ数のこともある） */
  small: number;
  big: number;
}

export type RecipeKey = string;

export function recipeOf(a: number, b: number): Recipe {
  return { small: Math.min(a, b), big: Math.max(a, b) };
}

export function keyOf({ small, big }: Recipe): RecipeKey {
  return `${small}+${big}`;
}

/** その数の作り方を、小さい数から順に並べる。7 なら 1と6、2と5、3と4 */
export function recipesFor(sum: number): Recipe[] {
  return Array.from({ length: Math.floor(sum / 2) }, (_, i) => ({ small: i + 1, big: sum - i - 1 }));
}

/** 2〜10 の作り方の全部。25 個ある。 */
export const RECIPES: readonly Recipe[] = Array.from({ length: BIGGEST - 1 }, (_, i) => recipesFor(i + 2)).flat();

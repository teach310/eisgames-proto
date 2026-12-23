/**
 * 式の文字。答えは、数え終わるまで「?」のままにする。
 * 途中の数を答えの場所に出すと、「3 + 4 = 5」のような、まちがった式に見えてしまうため。
 */
export function formulaText(first: number, second: number, isCounted: boolean): [string, string, string, string, string] {
  return [String(first), '+', String(second), '=', isCounted ? String(first + second) : '?'];
}

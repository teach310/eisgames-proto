import { describe, expect, it } from 'vitest';
import { formulaText } from './formula';
import { RECIPES } from './recipes';

describe('式の文字', () => {
  const pairs = RECIPES.flatMap(({ small, big }) => [[small, big], [big, small]]);

  it.each(pairs)('%i と %i の式は、数え終わるまで「?」で、数え終わったら正しい答えになる', (first, second) => {
    expect(formulaText(first, second, false).join(' ')).toBe(`${first} + ${second} = ?`);
    expect(formulaText(first, second, true).join(' ')).toBe(`${first} + ${second} = ${first + second}`);
  });
});

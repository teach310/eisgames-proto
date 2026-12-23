import { describe, expect, it } from 'vitest';
import { IDENTITY, invert, type Matrix, multiply, packSlots } from './layering';

describe('行列', () => {
  const matrix: Matrix = [0.8, 0.6, -0.6, 0.8, 120, -40];

  it('逆の行列をかけると、元に戻る', () => {
    multiply(matrix, invert(matrix)).forEach((value, i) => expect(value).toBeCloseTo(IDENTITY[i], 9));
  });

  it('左右を逆にしたものにも使える', () => {
    const flipped = multiply(matrix, [-0.5, 0, 0, 0.5, 3, 4]);
    multiply(invert(flipped), flipped).forEach((value, i) => expect(value).toBeCloseTo(IDENTITY[i], 9));
  });
});

describe('部品の置き場所', () => {
  it('重ならず、幅と高さに収まる', () => {
    const sizes = Array.from({ length: 60 }, (_, i) => ({ width: 10 + ((i * 37) % 90), height: 8 + ((i * 53) % 120) }));
    const { places, height } = packSlots(sizes, 300);
    places.forEach((a, i) => {
      expect(a.x + sizes[i].width).toBeLessThanOrEqual(300);
      expect(a.y + sizes[i].height).toBeLessThanOrEqual(height);
      places.slice(i + 1).forEach((b, j) => {
        const other = sizes[i + 1 + j];
        const isApart = a.x + sizes[i].width < b.x || b.x + other.width < a.x || a.y + sizes[i].height < b.y || b.y + other.height < a.y;
        expect(isApart).toBe(true);
      });
    });
  });
});

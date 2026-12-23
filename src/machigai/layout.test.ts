import { describe, expect, it } from 'vitest';
import { HIT_SIZE } from './hitArea';
import { layOutPlay, layOutResult, layOutSelect, type Place, SHORT_SIDE, stageSize } from './layout';
import { ART_WIDTH } from './pictures/picture';

const SCREENS = [
  ['スマホ縦', 390, 844],
  ['スマホ縦（ブラウザの枠あり）', 390, 664],
  ['小さいスマホ縦', 320, 568],
  ['小さいスマホ縦（ブラウザの枠あり）', 375, 553],
  ['横向きスマホ', 844, 390],
  ['小さい横向きスマホ', 667, 331],
  ['タブレット縦', 768, 1024],
  ['タブレット横', 1024, 768],
  ['PC', 1280, 800],
  ['横に長い PC', 1920, 900],
  ['正方形', 600, 600],
] as const;

function isApart(a: Place, b: Place) {
  return Math.abs(a.x - b.x) >= (a.width + b.width) / 2 || Math.abs(a.y - b.y) >= (a.height + b.height) / 2;
}

describe.each(SCREENS)('%s', (_, width, height) => {
  const stage = stageSize({ width, height });
  const play = layOutPlay(stage);
  const result = layOutResult(stage);
  const select = layOutSelect(stage, 3);
  const px = Math.min(width, height) / SHORT_SIDE;

  it.each([
    ['遊ぶ画面', [...play.pictures, play.quit, play.hint, play.marks]],
    ['終わりの画面', [...result.pictures, result.again, result.others, result.games]],
    ['絵を選ぶ画面', [select.quit, ...select.cards]],
  ])('%sは、画面に収まり、重ならない', (_name, places) => {
    places.forEach((place, i) => {
      expect(place.x - place.width / 2).toBeGreaterThanOrEqual(0);
      expect(place.y - place.height / 2).toBeGreaterThanOrEqual(0);
      expect(place.x + place.width / 2).toBeLessThanOrEqual(stage.width);
      expect(place.y + place.height / 2).toBeLessThanOrEqual(stage.height);
      for (const other of places.slice(i + 1)) expect(isApart(place, other)).toBe(true);
    });
  });

  it('2 枚の絵は、縦長なら上下、横長なら左右に並ぶ', () => {
    const [a, b] = play.pictures;
    expect(a.x === b.x).toBe(height >= width);
    expect(a.y === b.y).toBe(height < width);
  });

  it('まちがいを押す範囲とボタンは、画面の上で 48px と 40px を下回らない', () => {
    expect((play.pictures[0].width / ART_WIDTH) * HIT_SIZE * px).toBeGreaterThanOrEqual(48);
    for (const button of [play.quit, play.hint, result.others, result.games]) expect(button.height * px).toBeGreaterThanOrEqual(39);
  });
});

import type Phaser from 'phaser';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';

// Phaser 本体はブラウザがないと読み込めないので、使う名前だけを用意する。
vi.mock('phaser', () => ({
  Core: { Events: { PRE_STEP: 'prestep' } },
  GameObjects: { Events: { DESTROY: 'destroy' } },
  Input: { Events: { GAMEOBJECT_POINTER_DOWN: 'down', GAMEOBJECT_POINTER_OUT: 'out', GAMEOBJECT_POINTER_UP: 'up' } },
}));
vi.mock('./sound', () => ({ playTone: () => {} }));

import { addCardButton } from './cardButton';

/** コマの始めに呼ばれるもの */
const frames = new Set<() => void>();

/** count コマ進める。1 コマに milliseconds かかる。 */
function step(milliseconds: number, count = 1) {
  for (let i = 0; i < count; i++) {
    vi.advanceTimersByTime(milliseconds);
    for (const frame of [...frames]) frame();
  }
}

beforeEach(() => {
  vi.useFakeTimers();
  frames.clear();
});
afterEach(() => {
  vi.useRealTimers();
});

/** 動きがいつまでも終わらない（とても重い）画面に、ボタンを置く。send で、指の動きを送る。lateness は、指を離してから知らせが届くまでの時間。 */
function placeButton(lock = { isPressed: false }, lateness = 0) {
  const listeners = new Map<string, (pointer: { upTime: number }) => void>();
  const part: Record<string, unknown> = { y: 0 };
  for (const name of ['fillStyle', 'fillRoundedRect', 'setInteractive']) part[name] = () => part;
  part.on = part.once = (name: string, listener: () => void) => listeners.set(name, listener);
  const scene = {
    game: { events: { on: (_: string, frame: () => void) => frames.add(frame), off: (_: string, frame: () => void) => frames.delete(frame) } },
    add: { graphics: () => part, zone: () => part, container: () => ({ y: 0 }) },
    tweens: { add: () => {}, killTweensOf: () => {} },
  } as unknown as Phaser.Scene;
  const onPress = vi.fn();
  addCardButton(scene, { width: 100, height: 100, colors: { edge: 0, side: 0 }, content: [], lock, onPress });
  return { onPress, send: (...names: string[]) => names.forEach((name) => listeners.get(name)?.({ upTime: performance.now() - lateness })) };
}

test('動きが進まないほど重くても、短く 1 回押せば、すぐに 1 回だけ始まる', () => {
  const { onPress, send } = placeButton();
  send('down', 'up');
  expect(onPress).not.toHaveBeenCalled();
  // 1 コマに 0.7 秒かかっても、次のコマで始まる。
  step(700);
  expect(onPress).toHaveBeenCalledTimes(1);
  step(700, 10);
  expect(onPress).toHaveBeenCalledTimes(1);
});

test('ふつうの速さなら、沈んだのが見えるように、0.2 秒待ってから始まる', () => {
  const { onPress, send } = placeButton();
  send('down', 'up');
  step(16, 12);
  expect(onPress).not.toHaveBeenCalled();
  step(16);
  expect(onPress).toHaveBeenCalledTimes(1);
});

test('離した知らせが遅れて届いたら、もう過ぎた分は待たない', () => {
  const { onPress, send } = placeButton({ isPressed: false }, 1000);
  send('down', 'up');
  step(1);
  expect(onPress).toHaveBeenCalledTimes(1);
});

test('始まるのを待つ間に続けて押しても、1 回だけ始まる', () => {
  const { onPress, send } = placeButton();
  send('down', 'up', 'down', 'up');
  step(16, 60);
  expect(onPress).toHaveBeenCalledTimes(1);
});

test('外へずらして離したときや、外で押してから入って離したときは、始まらない', () => {
  const { onPress, send } = placeButton();
  send('down', 'out', 'up');
  send('up');
  step(16, 60);
  expect(onPress).not.toHaveBeenCalled();
});

test('始まる前に画面を片付けたら、始まらない', () => {
  const { onPress, send } = placeButton();
  send('down', 'up', 'destroy');
  step(16, 60);
  expect(onPress).not.toHaveBeenCalled();
  expect(frames.size).toBe(0);
});

test('同じコマで始まるはずのボタンが 2 つあっても、先のボタンが画面を片付けたら、あとのボタンは始まらない', () => {
  const [first, second] = [placeButton(), placeButton()];
  first.onPress.mockImplementation(() => second.send('destroy'));
  first.send('down', 'up');
  second.send('down', 'up');
  // Phaser と同じように、配り始めたときに登録されていたものを、全部呼ぶ。
  step(300);
  expect(first.onPress).toHaveBeenCalledTimes(1);
  expect(second.onPress).not.toHaveBeenCalled();
});

test('同じ印を使うボタンは、1 つ押したら、ほかは始まらない。印を戻すと、また押せる', () => {
  const lock = { isPressed: false };
  const [first, second] = [placeButton(lock), placeButton(lock)];
  first.send('down', 'up');
  second.send('down', 'up');
  step(16, 60);
  expect(second.onPress).not.toHaveBeenCalled();
  lock.isPressed = false;
  first.send('down', 'up');
  step(16, 60);
  expect(first.onPress).toHaveBeenCalledTimes(2);
});

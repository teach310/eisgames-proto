import { describe, expect, it } from 'vitest';
import { bend, blink, cheer, drift, joy, type Motion, type Now, stretch, swing, turn } from './motion';

const POINTS = [{ x: 0, y: 0 }, { x: 30, y: -40 }, { x: -25, y: 12 }];

function at(motion: Motion, time: number, progress: number | null = null) {
  const now: Now = { turn: time, joy: (id) => (id === 'found' ? progress : null) };
  return POINTS.map((point) => {
    const p = { ...point };
    motion.at(now)(p);
    return p;
  });
}

function expectSame(a: { x: number; y: number }[], b: { x: number; y: number }[]) {
  a.forEach((p, i) => {
    expect(p.x).toBeCloseTo(b[i].x, 6);
    expect(p.y).toBeCloseTo(b[i].y, 6);
  });
}

describe('動き', () => {
  const motions: [string, Motion][] = [
    ['drift', drift(3, 5, 2, 0.3)],
    ['swing', swing(2, 0, 10, 4, 0.1)],
    ['stretch', stretch(4, 0, 0, 0.1, 0.05)],
    ['bend', bend((p, wave) => turn(p, 0, 0, 5 * wave(6, p.y / 50)))],
    ['まばたき（開いた目）', blink(-10, 0.3).open],
    ['まばたき（閉じた目）', blink(-10, 0.3).closed],
  ];

  it.each(motions)('%s は、1 周すると最初の形に戻る', (_, motion) => {
    for (const time of [0, 0.13, 0.7]) expectSame(at(motion, time), at(motion, time + 1));
  });

  it('同じ時刻なら、いつも同じ形になる', () => {
    for (const [, motion] of motions) expectSame(at(motion, 0.37), at(motion, 0.37));
  });

  it('まばたきは、開いた目と閉じた目の、どちらか片方だけを出す', () => {
    const { open, closed } = blink(0, 0.3);
    let closedCount = 0;
    for (let i = 0; i < 1000; i++) {
      const height = (motion: Motion) => at(motion, i / 1000)[1].y;
      const isClosed = Math.abs(height(closed)) > 0;
      expect(Math.abs(height(open)) > 0).toBe(!isClosed);
      if (isClosed) closedCount += 1;
    }
    expect(closedCount).toBeGreaterThan(0);
    expect(closedCount).toBeLessThan(50);
  });
});

describe('見つけたときの喜び', () => {
  const hop = joy('found', 0, 0);
  const wag = cheer('found', (p, strength) => void (p.x += 10 * strength));

  it('見つけていなければ動かず、喜び始めと終わりは、元の形とつながる', () => {
    for (const motion of [hop, wag]) {
      expectSame(at(motion, 0.2, null), POINTS);
      expectSame(at(motion, 0.2, 0), POINTS);
      expectSame(at(motion, 0.2, 1), POINTS);
    }
  });

  it('途中では、はっきり動く', () => {
    expect(at(hop, 0.2, 0.25)[0].y).toBeLessThan(-5);
    expect(at(wag, 0.2, 0.125)[0].x).toBeGreaterThan(5);
  });

  it('ほかのまちがいを見つけても、動かない', () => {
    expectSame(at(joy('other', 0, 0), 0.2, 0.5), POINTS);
  });
});

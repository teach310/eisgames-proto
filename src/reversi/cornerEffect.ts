import type Phaser from 'phaser';
import { addText, GAME_WIDTH, prefersReducedMotion } from '../common';
import { playTone } from '../sound';

// 角を取ったときの演出と、角の石に残す印。角が特別な場所だと、文ではなく体験で伝える。

const GOLD = 0xffc933;
const LIGHT_GOLD = 0xfff0a8;

/** 角の石のまわりに残す、金色のふちと小さなきらめき。真ん中の赤い点には重ならない。 */
export function addCornerMark(scene: Phaser.Scene, x: number, y: number, cellSize: number) {
  const ring = scene.add.circle(0, 2, cellSize * 0.455).setStrokeStyle(5, GOLD);
  const sparkle = scene.add.star(cellSize * 0.31, -cellSize * 0.31, 4, 4, 14, LIGHT_GOLD).setStrokeStyle(2, 0xc98a00);
  if (!prefersReducedMotion()) {
    scene.tweens.add({ targets: sparkle, scale: 0.6, alpha: 0.6, duration: 1100, ease: 'Sine.InOut', yoyo: true, repeat: -1 });
  }
  return scene.add.container(x, y, [ring, sparkle]);
}

/** 遊ぶ人が角に置いたとき。石が着地したところから呼ぶ。出したものを返すので、途中でやめるときは消す。 */
export function celebrateCorner(scene: Phaser.Scene, x: number, y: number, isTopRow: boolean) {
  const parts: Phaser.GameObjects.GameObject[] = [...spreadRings(scene, x, y, 2, 210)];
  if (!prefersReducedMotion()) {
    scene.cameras.main.shake(220, 0.007);
    parts.push(...burstStars(scene, x, y, 18, 270));
  }
  // 掛け声は、角から盤の内側へ寄せて、画面からはみ出さないようにする。
  const shout = addText(scene, x < GAME_WIDTH / 2 ? 190 : GAME_WIDTH - 190, y + (isTopRow ? 118 : -118), 'すごい！', 80, {
    fontStyle: 'bold',
    color: '#ffe066',
    stroke: '#7a3d00',
    strokeThickness: 16,
    padding: { x: 10, y: 14 },
  }).setOrigin(0.5);
  parts.push(shout);
  if (!prefersReducedMotion()) scene.tweens.add({ targets: shout, scale: { from: 0.3, to: 1 }, duration: 260, ease: 'Back.Out' });
  scene.tweens.add({ targets: shout, alpha: 0, delay: 850, duration: 250, onComplete: () => shout.destroy() });

  // どんと低い音のあとに、明るい音が駆け上がる。
  playTone(scene, 98, 0.3);
  [784, 988, 1175, 1568].forEach((frequency, i) => playTone(scene, frequency, 0.28, 0.08 + i * 0.08));
  return parts;
}

/** コンピューターが角に置いたとき。同じ金色を、小さく静かに見せる。 */
export function noticeCorner(scene: Phaser.Scene, x: number, y: number) {
  const parts = spreadRings(scene, x, y, 1, 110);
  if (!prefersReducedMotion()) parts.push(...burstStars(scene, x, y, 6, 110));
  playTone(scene, 659, 0.25);
  playTone(scene, 880, 0.3, 0.12);
  return parts;
}

/** 金色の輪が、ふわっと広がって消える。 */
function spreadRings(scene: Phaser.Scene, x: number, y: number, count: number, radius: number): Phaser.GameObjects.GameObject[] {
  return Array.from({ length: count }, (_, i) => {
    const ring = scene.add.circle(x, y, radius, GOLD, 0.28).setStrokeStyle(12, LIGHT_GOLD, 0.9).setAlpha(0);
    scene.tweens.add({
      targets: ring,
      scale: prefersReducedMotion() ? 0.6 : { from: 0.2, to: 1 },
      alpha: { from: 0.9, to: 0 },
      delay: i * 160,
      duration: 700,
      ease: 'Sine.Out',
      onComplete: () => ring.destroy(),
    });
    return ring;
  });
}

/** 星が、石のまわりから四方にはじける。 */
function burstStars(scene: Phaser.Scene, x: number, y: number, count: number, distance: number): Phaser.GameObjects.GameObject[] {
  return Array.from({ length: count }, (_, i) => {
    const angle = (i / count) * Math.PI * 2;
    const reach = distance * (i % 2 === 0 ? 1 : 0.65);
    const size = i % 2 === 0 ? 24 : 16;
    const star = scene.add.star(x, y, 5, size * 0.48, size, i % 3 === 0 ? LIGHT_GOLD : GOLD).setStrokeStyle(2, 0xb87700);
    scene.tweens.add({
      targets: star,
      x: x + Math.cos(angle) * reach,
      y: y + Math.sin(angle) * reach,
      angle: 200,
      duration: 900,
      ease: 'Cubic.Out',
    });
    scene.tweens.add({ targets: star, alpha: 0, delay: 550, duration: 350, onComplete: () => star.destroy() });
    return star;
  });
}

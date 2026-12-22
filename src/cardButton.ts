import type Phaser from 'phaser';
import { Input } from 'phaser';
import { playTone } from './sound';

// 縁と厚みのある、カードの形のボタン。押すと沈む。ゲームを選ぶ画面と、リバーシの相手選びで使う。

export const CARD_EDGE = 22;
/** ボタンの厚み。押すと、この分だけ沈む。 */
export const CARD_DEPTH = 24;

export interface CardColors {
  /** 縁の色と、下に見える厚みの色 */
  edge: number;
  side: number;
}

interface CardOptions {
  width: number;
  height: number;
  colors: CardColors;
  /** カードに載せるもの。カードの真ん中が (0, 0) */
  content: Phaser.GameObjects.GameObject[];
  /** 同じ画面のカードで共有する印。1 枚押したら、ほかのカードも反応しなくなる。 */
  lock: { isPressed: boolean };
  onPress: () => void;
}

/** ボタンを作る。真ん中が (0, 0) で、CARD_DEPTH の分だけ下にはみ出す。 */
export function addCardButton(scene: Phaser.Scene, options: CardOptions): Phaser.GameObjects.Container {
  const { width, height, colors, content, lock, onPress } = options;
  const left = -width / 2;
  const top = -height / 2;

  // 動かない厚みの上に、押すと沈む面を重ねる。
  const base = scene.add.graphics();
  base.fillStyle(0x17405e, 0.22).fillRoundedRect(left - 6, top + CARD_DEPTH + 14, width + 12, height, 56);
  base.fillStyle(colors.side).fillRoundedRect(left, top + CARD_DEPTH, width, height, 52);

  const frame = scene.add.graphics();
  frame.fillStyle(colors.edge).fillRoundedRect(left, top, width, height, 52);
  frame
    .fillStyle(0xfffaf0)
    .fillRoundedRect(left + CARD_EDGE, top + CARD_EDGE, width - CARD_EDGE * 2, height - CARD_EDGE * 2, 32);
  const face = scene.add.container(0, 0, [frame, ...content]);

  const hitArea = scene.add
    .zone(0, CARD_DEPTH / 2, width, height + CARD_DEPTH)
    .setInteractive({ useHandCursor: true });
  let pressed = false;
  hitArea.on(Input.Events.GAMEOBJECT_POINTER_DOWN, () => {
    if (lock.isPressed) return;
    pressed = true;
    face.y = CARD_DEPTH - 4;
  });
  hitArea.on(Input.Events.GAMEOBJECT_POINTER_OUT, () => {
    if (lock.isPressed) return;
    pressed = false;
    face.y = 0;
  });
  hitArea.on(Input.Events.GAMEOBJECT_POINTER_UP, () => {
    if (!pressed || lock.isPressed) return;
    lock.isPressed = true;
    playTone(scene, 660);
    playTone(scene, 880, 0.2, 0.09);
    // すばやく押しても沈んだのが見えるように、少し待ってから浮かせて始める。
    scene.tweens.add({ targets: face, y: 0, delay: 90, duration: 110, onComplete: onPress });
  });

  return scene.add.container(0, 0, [base, face, hitArea]);
}

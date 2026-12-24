import type Phaser from 'phaser';
import { Core, GameObjects, Input } from 'phaser';
import { pressTime } from './pressTime';
import { CARD_DEPTH, CARD_EDGE } from './sizes';
import { playTone } from './sound';

// 縁と厚みのある、カードの形のボタン。押すと沈む。ゲームを選ぶ画面と、リバーシの相手選びで使う。

export { CARD_DEPTH, CARD_EDGE };

export interface CardColors {
  /** 縁の色と、下に見える厚みの色 */
  edge: number;
  side: number;
}

/** 押したあと、沈んだまま見せる時間と、浮かせる時間（ミリ秒）。浮き終わるころに、押したことを実行する。 */
const SINK_TIME = 90;
const RISE_TIME = 110;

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
  /** 押したことを始める時刻。待っていなければ null */
  let startAt: number | null = null;
  // 動きが終わるのを待って始めると、動作が重いときに何秒も遅れて、押しても効かないように見える。
  // Phaser の動きの時計は、1 コマに 0.5 秒より長くかかると、ほとんど進まないため。そこで、コマの始めに実際の時刻を見て決める。
  const startLater = () => {
    if (startAt === null || performance.now() < startAt) return;
    startAt = null;
    scene.tweens.killTweensOf(face);
    face.y = 0;
    onPress();
  };
  const { events } = scene.game;
  events.on(Core.Events.PRE_STEP, startLater);
  // 待っている間に画面を片付けたら、始めない。同じコマで、ほかのボタンが先に片付けたときは、off のあとでも呼ばれるので、時刻も消す。
  hitArea.once(GameObjects.Events.DESTROY, () => {
    startAt = null;
    events.off(Core.Events.PRE_STEP, startLater);
  });
  hitArea.on(Input.Events.GAMEOBJECT_POINTER_DOWN, () => {
    if (lock.isPressed) return;
    pressed = true;
    scene.tweens.killTweensOf(face);
    face.y = CARD_DEPTH - 4;
  });
  hitArea.on(Input.Events.GAMEOBJECT_POINTER_OUT, () => {
    if (lock.isPressed) return;
    pressed = false;
    face.y = 0;
  });
  hitArea.on(Input.Events.GAMEOBJECT_POINTER_UP, (pointer: Phaser.Input.Pointer) => {
    if (!pressed || lock.isPressed) return;
    pressed = false;
    lock.isPressed = true;
    playTone(scene, 660);
    playTone(scene, 880, 0.2, 0.09);
    // すばやく押しても沈んだのが見えるように、少し待ってから浮かせて始める。
    scene.tweens.add({ targets: face, y: 0, delay: SINK_TIME, duration: RISE_TIME });
    // 重いと、離してから知らせが届くまでにも時間がかかる。もう過ぎた分は待たない。
    startAt = pressTime(pointer.upTime) + SINK_TIME + RISE_TIME;
  });

  return scene.add.container(0, 0, [base, face, hitArea]);
}

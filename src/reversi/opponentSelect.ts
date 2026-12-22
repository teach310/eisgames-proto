import type Phaser from 'phaser';
import { addCardButton, CARD_DEPTH, CARD_EDGE } from '../cardButton';
import { addText, GAME_WIDTH, prefersReducedMotion } from '../common';
import { addAnimal, addCrown, addPointingHand } from './animals';
import type { Level } from './cpu';
import { type Opponent, OPPONENTS, recommendOpponent } from './opponents';

const CENTER_X = GAME_WIDTH / 2;
const CARD_WIDTH = 640;
const CARD_HEIGHT = 262;
const FIRST_CARD_Y = 486;
const CARD_STEP = 304;

/** 相手を選ぶ画面を並べる。押された相手を onChoose に渡す。 */
export function addOpponentSelect(scene: Phaser.Scene, beaten: ReadonlySet<Level>, onChoose: (opponent: Opponent) => void) {
  addText(scene, CENTER_X, 176, 'だれと あそぶ？', 76, {
    fontStyle: 'bold',
    color: '#1c5fa8',
    stroke: '#ffffff',
    strokeThickness: 18,
    padding: { x: 10, y: 14 },
  }).setOrigin(0.5);
  addCrownRow(scene, beaten);

  const recommended = recommendOpponent(beaten);
  const lock = { isPressed: false };
  OPPONENTS.forEach((opponent, index) => {
    const y = FIRST_CARD_Y + index * CARD_STEP;
    const isRecommended = opponent === recommended;
    const halo = isRecommended ? addHalo(scene, y) : null;

    const content: Phaser.GameObjects.GameObject[] = [
      addAnimal(scene, -190, 0, opponent.animal, opponent.size),
      addText(scene, 44, 0, opponent.name, 57, { fontStyle: 'bold', color: '#3b2a1a' }).setOrigin(0.5),
    ];
    // 勝った相手には、左上に王冠の印を付ける。
    if (beaten.has(opponent.level)) {
      content.push(addCrown(scene, -CARD_WIDTH / 2 + 42, -CARD_HEIGHT / 2 + 32, 108).setAngle(-14));
    }
    if (isRecommended) {
      const hand = addPointingHand(scene, 242, 4, 96);
      content.push(hand);
      if (!prefersReducedMotion()) {
        scene.tweens.add({ targets: hand, x: 229, duration: 550, ease: 'Sine.InOut', yoyo: true, repeat: -1 });
      }
    }
    const card = addCardButton(scene, {
      width: CARD_WIDTH,
      height: CARD_HEIGHT,
      colors: opponent.colors,
      content,
      lock,
      onPress: () => onChoose(opponent),
    }).setPosition(CENTER_X, y);

    // おすすめの 1 枚だけが、ゆっくり大きくなったり戻ったりする。
    if (halo && !prefersReducedMotion()) {
      scene.tweens.add({ targets: [card, halo], scale: 1.025, duration: 800, ease: 'Sine.InOut', yoyo: true, repeat: -1 });
    }
  });
}

/** もらった王冠を並べる。3 つそろったら、大きくして星で飾る。 */
function addCrownRow(scene: Phaser.Scene, beaten: ReadonlySet<Level>) {
  const isComplete = OPPONENTS.every(({ level }) => beaten.has(level));
  const y = 284;
  OPPONENTS.forEach(({ level }, index) => {
    const crown = addCrown(scene, CENTER_X + (index - 1) * (isComplete ? 104 : 84), y, isComplete ? 96 : 68, beaten.has(level));
    if (!isComplete || prefersReducedMotion()) return;
    scene.tweens.add({ targets: crown, y: y - 10, duration: 300, delay: index * 130, ease: 'Sine.Out', yoyo: true, repeat: -1, repeatDelay: 1600 });
  });
  if (!isComplete) return;
  for (const side of [-1, 1]) {
    scene.add.star(CENTER_X + side * 182, y + 6, 5, 12, 25, 0xffd43b).setStrokeStyle(4, 0xffffff);
    scene.add.star(CENTER_X + side * 228, y - 12, 5, 8, 17, 0xffd43b).setStrokeStyle(3, 0xffffff);
  }
}

/** おすすめのカードの後ろの、黄色い光 */
function addHalo(scene: Phaser.Scene, y: number) {
  const halo = scene.add.graphics({ x: CENTER_X, y });
  for (const [grow, alpha] of [[28, 0.35], [18, 0.55], [10, 1]]) {
    halo
      .fillStyle(0xfff27a, alpha)
      .fillRoundedRect(
        -CARD_WIDTH / 2 - grow,
        -CARD_HEIGHT / 2 - grow,
        CARD_WIDTH + grow * 2,
        CARD_HEIGHT + CARD_DEPTH + grow * 2,
        52 + Math.min(grow, CARD_EDGE),
      );
  }
  return halo;
}

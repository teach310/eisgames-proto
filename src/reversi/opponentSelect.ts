import type Phaser from 'phaser';
import { addText, GAME_WIDTH, prefersReducedMotion } from '../common';
import { playTone } from '../sound';
import { addAnimal, addCrown, addKid, addPointingHand } from './animals';
import type { Level } from './cpu';
import { addOutlinedText, addPlateButton, INK, PLATE_DEPTH, platePoints, PLATES, VERMILION } from './japaneseStyle';
import { type Opponent, OPPONENTS, recommendOpponent } from './opponents';
import { addSettingSelects } from './settingSelect';

const CENTER_X = GAME_WIDTH / 2;
const CARD_WIDTH = 640;
const CARD_HEIGHT = 176;
const FIRST_CARD_Y = 482;
const CARD_STEP = 215;
/** 「ふたりで」の札。コンピューターの相手とは別のものなので、少し離して一番下に置く。 */
const PAIR_CARD_Y = 1140;

/** 相手を選ぶ画面を並べる。押された相手を onChoose に渡す。「ふたりで」なら null を渡す。 */
export function addOpponentSelect(scene: Phaser.Scene, beaten: ReadonlySet<Level>, onChoose: (opponent: Opponent | null) => void) {
  addOutlinedText(scene, CENTER_X, 154, 'だれと あそぶ？', 74, VERMILION);
  addCrownRow(scene, beaten);
  addSettingSelects(scene, 284);

  const recommended = recommendOpponent(beaten);
  OPPONENTS.forEach((opponent, index) => {
    const y = FIRST_CARD_Y + index * CARD_STEP;
    const isRecommended = opponent === recommended;
    const halo = isRecommended ? addHalo(scene, y) : null;

    const content: Phaser.GameObjects.GameObject[] = [
      addAnimal(scene, -190, 0, opponent.animal, opponent.size),
      addText(scene, 44, 0, opponent.name, 57, { fontStyle: 'bold', color: INK }).setOrigin(0.5),
    ];
    // 勝った相手には、左上に王冠の印を付ける。
    if (beaten.has(opponent.level)) {
      content.push(addCrown(scene, -CARD_WIDTH / 2 + 42, -CARD_HEIGHT / 2 + 26, 88).setAngle(-14));
    }
    if (isRecommended) {
      const hand = addPointingHand(scene, 242, 4, 92);
      content.push(hand);
      if (!prefersReducedMotion()) {
        scene.tweens.add({ targets: hand, x: 229, duration: 550, ease: 'Sine.InOut', yoyo: true, repeat: -1 });
      }
    }
    const card = addCard(scene, y, opponent.plate, content, () => onChoose(opponent));

    // おすすめの 1 枚だけが、ゆっくり大きくなったり戻ったりする。
    if (halo && !prefersReducedMotion()) {
      scene.tweens.add({ targets: [card, halo], scale: 1.025, duration: 800, ease: 'Sine.InOut', yoyo: true, repeat: -1 });
    }
  });

  const pair = [
    addKid(scene, -232, 0, 'black', 132),
    addKid(scene, -112, 0, 'white', 132),
    addText(scene, 104, 0, 'ふたりで', 57, { fontStyle: 'bold', color: INK }).setOrigin(0.5),
  ];
  addCard(scene, PAIR_CARD_Y, 'purple', pair, () => onChoose(null));
}

function addCard(scene: Phaser.Scene, y: number, plate: keyof typeof PLATES, content: Phaser.GameObjects.GameObject[], onChoose: () => void) {
  return addPlateButton(scene, {
    x: CENTER_X,
    y,
    width: CARD_WIDTH,
    height: CARD_HEIGHT,
    colors: PLATES[plate],
    content,
    onClick: () => {
      playTone(scene, 660);
      playTone(scene, 880, 0.2, 0.09);
      onChoose();
    },
  });
}

/** もらった王冠を、右上に並べる。3 つそろったら、大きくして星で飾る。 */
function addCrownRow(scene: Phaser.Scene, beaten: ReadonlySet<Level>) {
  const isComplete = OPPONENTS.every(({ level }) => beaten.has(level));
  const centerX = 520;
  const y = 58;
  OPPONENTS.forEach(({ level }, index) => {
    const crown = addCrown(scene, centerX + (index - 1) * (isComplete ? 96 : 84), y, isComplete ? 88 : 68, beaten.has(level));
    if (!isComplete || prefersReducedMotion()) return;
    scene.tweens.add({ targets: crown, y: y - 10, duration: 300, delay: index * 130, ease: 'Sine.Out', yoyo: true, repeat: -1, repeatDelay: 1600 });
  });
  if (!isComplete) return;
  for (const side of [-1, 1]) {
    scene.add.star(centerX + side * 166, y + 4, 5, 11, 23, 0xffd43b).setStrokeStyle(3, 0xb87700);
  }
}

/** おすすめの札の後ろの、金色の光 */
function addHalo(scene: Phaser.Scene, y: number) {
  const halo = scene.add.graphics({ x: CENTER_X, y });
  for (const [grow, color, alpha] of [[27, 0xffc933, 0.35], [18, 0xffc933, 0.6], [9, 0xffe37a, 1]]) {
    halo.fillStyle(color, alpha).fillPoints(platePoints(CARD_WIDTH + grow * 2, CARD_HEIGHT + PLATE_DEPTH + grow * 2, 18 + grow / 2, PLATE_DEPTH / 2), true);
  }
  return halo;
}

import Phaser from 'phaser';
import { addText, GAME_WIDTH, MENU_KEY, PICTURE_HEIGHT, PICTURE_WIDTH } from '../common';
import { type GameEntry, games } from '../games';
import { showMenuBackground } from '../menuBackground';
import { playTone } from '../sound';

const CENTER_X = GAME_WIDTH / 2;

const TITLE = 'ミニゲーム';
const TITLE_COLORS = ['#f03e3e', '#f76707', '#2b8a3e', '#1c6fd6', '#9c36b5'];

/** ボタンの縁の色と、下に見える厚みの色。ゲームの順に使い、足りなくなったら最初に戻る。 */
const CARD_COLORS = [
  { edge: 0xff922b, side: 0xc2570a },
  { edge: 0xf06595, side: 0xa61e4d },
  { edge: 0x845ef7, side: 0x5030b0 },
  { edge: 0x20a090, side: 0x0b655a },
];
const CARD_EDGE = 22;
const CARD_WIDTH = PICTURE_WIDTH + CARD_EDGE * 2;
const CARD_HEIGHT = PICTURE_HEIGHT + 130 + CARD_EDGE * 2;
/** ボタンの厚み。押すと、この分だけ沈む。 */
const CARD_DEPTH = 24;

/** ボタンを並べる範囲 */
const CARD_AREA = { x: 40, y: 400, width: GAME_WIDTH - 80, height: 820 };
const CARD_GAP = 36;

/** ゲームを選ぶ画面。games.ts の一覧を、絵のボタンにして並べる。 */
export class MenuScene extends Phaser.Scene {
  private isStarting = false;
  /** OS の「視差効果を減らす」が有効かどうか */
  private reducesMotion = false;

  constructor() {
    super(MENU_KEY);
  }

  create() {
    this.isStarting = false;
    this.reducesMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, showMenuBackground());

    this.addTitle();
    addText(this, CENTER_X, 330, 'おして あそぼう！', 44, { fontStyle: 'bold', color: '#17405e' }).setOrigin(0.5);

    const { positions, scale } = layOutCards(games.length);
    games.forEach((game, index) => {
      const card = this.addCard(game, index).setPosition(positions[index].x, positions[index].y);
      this.popIn(card, scale, 350 + index * 100);
    });
  }

  /** 題名を 1 文字ずつ、色と傾きを変えて置く。順に飛び出したあと、ときどき順に跳ねる。 */
  private addTitle() {
    [...TITLE].forEach((char, i) => {
      const x = CENTER_X + (i - (TITLE.length - 1) / 2) * 128;
      const letter = addText(this, x, 190, char, 132, {
        fontStyle: 'bold',
        color: TITLE_COLORS[i % TITLE_COLORS.length],
        stroke: '#ffffff',
        strokeThickness: 26,
        padding: { x: 10, y: 16 },
      });
      letter.setOrigin(0.5).setAngle(i % 2 === 0 ? -6 : 6);
      this.popIn(letter, 1, i * 80);
      if (this.reducesMotion) return;
      this.tweens.add({
        targets: letter,
        y: 164,
        duration: 260,
        ease: 'Sine.Out',
        yoyo: true,
        delay: 1600 + i * 110,
        repeat: -1,
        repeatDelay: 3200,
      });
    });
  }

  /** 絵と名前の入ったボタンを作る。中心が (0, 0) で、大きさは CARD_WIDTH x CARD_HEIGHT。 */
  private addCard(game: GameEntry, index: number): Phaser.GameObjects.Container {
    const { edge, side } = CARD_COLORS[index % CARD_COLORS.length];
    const left = -CARD_WIDTH / 2;
    const top = -CARD_HEIGHT / 2;

    // 動かない厚みの上に、押すと沈む面を重ねる。
    const base = this.add.graphics();
    base.fillStyle(0x17405e, 0.22).fillRoundedRect(left - 6, top + CARD_DEPTH + 14, CARD_WIDTH + 12, CARD_HEIGHT, 56);
    base.fillStyle(side).fillRoundedRect(left, top + CARD_DEPTH, CARD_WIDTH, CARD_HEIGHT, 52);

    const frame = this.add.graphics();
    frame.fillStyle(edge).fillRoundedRect(left, top, CARD_WIDTH, CARD_HEIGHT, 52);
    frame
      .fillStyle(0xfffaf0)
      .fillRoundedRect(left + CARD_EDGE, top + CARD_EDGE, PICTURE_WIDTH, CARD_HEIGHT - CARD_EDGE * 2, 32);
    const picture = this.add.graphics({ x: left + CARD_EDGE, y: top + CARD_EDGE });
    game.drawPicture(picture);
    // 絵の上の角を、縁の色で丸く隠す。
    const corners = this.add.graphics();
    corners.fillStyle(edge);
    fillCorner(corners, left + CARD_EDGE, top + CARD_EDGE, 1, 32);
    fillCorner(corners, left + CARD_EDGE + PICTURE_WIDTH, top + CARD_EDGE, -1, 32);
    const name = addText(this, 0, top + CARD_EDGE + PICTURE_HEIGHT + 65, game.title, 84, {
      fontStyle: 'bold',
      color: '#3b2a1a',
    }).setOrigin(0.5);
    const face = this.add.container(0, 0, [frame, picture, corners, name]);

    const hitArea = this.add
      .zone(0, CARD_DEPTH / 2, CARD_WIDTH, CARD_HEIGHT + CARD_DEPTH)
      .setInteractive({ useHandCursor: true });
    let pressed = false;
    hitArea.on(Phaser.Input.Events.GAMEOBJECT_POINTER_DOWN, () => {
      pressed = true;
      face.y = CARD_DEPTH - 4;
    });
    hitArea.on(Phaser.Input.Events.GAMEOBJECT_POINTER_OUT, () => {
      if (this.isStarting) return;
      pressed = false;
      face.y = 0;
    });
    hitArea.on(Phaser.Input.Events.GAMEOBJECT_POINTER_UP, () => {
      if (!pressed || this.isStarting) return;
      this.isStarting = true;
      playTone(this, 660);
      playTone(this, 880, 0.2, 0.09);
      // すばやく押しても沈んだのが見えるように、少し待ってから浮かせて始める。
      this.tweens.add({ targets: face, y: 0, delay: 90, duration: 110, onComplete: () => this.scene.start(game.key) });
    });

    return this.add.container(0, 0, [base, face, hitArea]);
  }

  /** ぽんと飛び出すように出す。 */
  private popIn(target: Phaser.GameObjects.Text | Phaser.GameObjects.Container, scale: number, delay: number) {
    target.setScale(scale);
    if (this.reducesMotion) return;
    target.setScale(0);
    this.tweens.add({ targets: target, scale, delay, duration: 420, ease: 'Back.Out' });
  }
}

/** ボタンの位置と大きさを決める。1〜3 列のうち、ボタンが一番大きくなる列の数にする。 */
function layOutCards(count: number) {
  const fullHeight = CARD_HEIGHT + CARD_DEPTH;
  const options = [1, 2, 3].map((columns) => {
    const rows = Math.ceil(count / columns);
    const width = (CARD_AREA.width - CARD_GAP * (columns - 1)) / columns;
    const height = (CARD_AREA.height - CARD_GAP * (rows - 1)) / rows;
    return { columns, rows, scale: Math.min(width / CARD_WIDTH, height / fullHeight) };
  });
  const { columns, rows, scale } = options.reduce((best, next) => (next.scale > best.scale ? next : best));

  const stepX = CARD_WIDTH * scale + CARD_GAP;
  const stepY = fullHeight * scale + CARD_GAP;
  const positions = Array.from({ length: count }, (_, index) => {
    const row = Math.floor(index / columns);
    // 最後の段が半端なときは、真ん中に寄せる。
    const inRow = Math.min(columns, count - row * columns);
    return {
      x: CENTER_X + ((index % columns) - (inRow - 1) / 2) * stepX,
      y: CARD_AREA.y + CARD_AREA.height / 2 + (row - (rows - 1) / 2) * stepY - (CARD_DEPTH / 2) * scale,
    };
  });
  return { positions, scale };
}

/** 四角い絵の角を丸く見せるための、三日月のような形をぬる。direction は絵の内側の向き（右が 1、左が -1）。 */
function fillCorner(g: Phaser.GameObjects.Graphics, x: number, y: number, direction: 1 | -1, radius: number) {
  const points = [new Phaser.Math.Vector2(x, y)];
  for (let i = 0; i <= 12; i++) {
    const angle = (i / 12) * (Math.PI / 2);
    points.push(
      new Phaser.Math.Vector2(x + direction * radius * (1 - Math.sin(angle)), y + radius * (1 - Math.cos(angle))),
    );
  }
  g.fillPoints(points, true);
}

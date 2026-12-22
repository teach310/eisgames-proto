import Phaser from 'phaser';
import { addCardButton, CARD_DEPTH, CARD_EDGE, type CardColors } from '../cardButton';
import { addText, GAME_WIDTH, MENU_KEY, PICTURE_HEIGHT, PICTURE_WIDTH, prefersReducedMotion } from '../common';
import { type GameEntry, games } from '../games';
import { showMenuBackground } from '../menuBackground';
import { playMusic, prepareMusic } from '../music/music';
import { playTone, unlockSound } from '../sound';

const CENTER_X = GAME_WIDTH / 2;

const TITLE = 'ミニゲーム';
const TITLE_COLORS = ['#f03e3e', '#f76707', '#2b8a3e', '#1c6fd6', '#9c36b5'];

/** ボタンの縁の色と、下に見える厚みの色。ゲームの順に使い、足りなくなったら最初に戻る。 */
const CARD_COLORS: CardColors[] = [
  { edge: 0xff922b, side: 0xc2570a },
  { edge: 0xf06595, side: 0xa61e4d },
  { edge: 0x845ef7, side: 0x5030b0 },
  { edge: 0x20a090, side: 0x0b655a },
];
const CARD_WIDTH = PICTURE_WIDTH + CARD_EDGE * 2;
const CARD_HEIGHT = PICTURE_HEIGHT + 130 + CARD_EDGE * 2;

/** ボタンを並べる範囲 */
const CARD_AREA = { x: 40, y: 400, width: GAME_WIDTH - 80, height: 820 };
const CARD_GAP = 36;

/** 「はじめる」を押したあと、続けて押した指がゲームを選ばないように待つ時間（ミリ秒） */
const UNLOCK_WAIT = 900;
/** 押し続けていても、待つのはここまで（ミリ秒） */
const UNLOCK_LIMIT = 3000;

/**
 * ゲームを選ぶ画面。games.ts の一覧を、絵のボタンにして並べる。
 * ブラウザの決まりで、画面に触れるまで音を出せない。そこで、ページを開いたときだけ
 * 先に「はじめる」のボタンを出し、押されてから曲を鳴らしてゲームを並べる。
 */
export class MenuScene extends Phaser.Scene {
  /** 「はじめる」を押したかどうか。ゲームから戻ったときは、もう聞かない。 */
  private hasBegun = false;

  constructor() {
    super(MENU_KEY);
  }

  create() {
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, showMenuBackground());
    this.addTitle();
    if (this.hasBegun) {
      this.showGames(0, { isPressed: false });
    } else {
      prepareMusic(this);
      this.showStartButton();
    }
  }

  /** 大きな「はじめる」ボタンを出す。ボタンの外や、ゲームの画面の外側を押しても始まる。 */
  private showStartButton() {
    const triangle = this.add.graphics();
    triangle.fillStyle(0xf76707).lineStyle(16, 0xf76707);
    const points = [[-250, -52], [-250, 52], [-164, 0]].map(([x, y]) => new Phaser.Math.Vector2(x, y));
    triangle.fillPoints(points, true).strokePoints(points, true, true);
    const label = addText(this, 58, 0, 'はじめる', 98, { fontStyle: 'bold', color: '#3b2a1a' }).setOrigin(0.5);
    const button = addCardButton(this, {
      width: 640,
      height: 290,
      colors: CARD_COLORS[0],
      content: [triangle, label],
      // 押したことは、ページ全体で受け取る。
      lock: { isPressed: true },
      onPress: () => {},
    }).setPosition(CENTER_X, 740);
    if (!prefersReducedMotion()) {
      this.tweens.add({ targets: button, scale: 1.05, duration: 700, ease: 'Sine.InOut', yoyo: true, repeat: -1 });
    }

    const press = () => {
      this.tweens.killTweensOf(button);
      button.setScale(0.94);
    };
    const begin = () => {
      document.removeEventListener('pointerdown', press);
      document.removeEventListener('pointerup', begin);
      document.removeEventListener('keydown', begin);
      this.hasBegun = true;
      unlockSound(this, () => {
        playTone(this, 660);
        playTone(this, 880, 0.2, 0.09);
      });
      this.tweens.killTweensOf(button);
      this.tweens.add({ targets: button, scale: 0.7, alpha: 0, duration: 220, ease: 'Sine.In', onComplete: () => button.destroy() });

      const lock = { isPressed: true };
      this.showGames(200, lock);
      // 動きの遅い端末でも待ちが延びないように、ゲームの中の時計ではなく、実際の時間で測る。
      const unlockLater = () => window.setTimeout(() => (lock.isPressed = false), UNLOCK_WAIT);
      let timer = unlockLater();
      const extend = () => {
        window.clearTimeout(timer);
        if (lock.isPressed) timer = unlockLater();
      };
      document.addEventListener('pointerdown', extend);
      window.setTimeout(() => document.removeEventListener('pointerdown', extend), UNLOCK_LIMIT);
    };
    document.addEventListener('pointerdown', press);
    document.addEventListener('pointerup', begin);
    document.addEventListener('keydown', begin);
  }

  private showGames(delay: number, lock: { isPressed: boolean }) {
    playMusic(this, 'menu');
    const guide = addText(this, CENTER_X, 330, 'おして あそぼう！', 44, { fontStyle: 'bold', color: '#17405e' }).setOrigin(0.5);
    if (delay > 0) this.popIn(guide, 1, delay);

    const { positions, scale } = layOutCards(games.length);
    games.forEach((game, index) => {
      const card = this.addCard(game, index, lock).setPosition(positions[index].x, positions[index].y);
      this.popIn(card, scale, delay === 0 ? 350 + index * 100 : delay + index * 100);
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
      if (prefersReducedMotion()) return;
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
  private addCard(game: GameEntry, index: number, lock: { isPressed: boolean }) {
    const colors = CARD_COLORS[index % CARD_COLORS.length];
    const left = -PICTURE_WIDTH / 2;
    const top = -CARD_HEIGHT / 2 + CARD_EDGE;
    const picture = this.add.container(left, top, game.createPicture(this));
    // 絵の上の角を、縁の色で丸く隠す。
    const corners = this.add.graphics();
    corners.fillStyle(colors.edge);
    fillCorner(corners, left, top, 1, 32);
    fillCorner(corners, left + PICTURE_WIDTH, top, -1, 32);
    const name = addText(this, 0, top + PICTURE_HEIGHT + 65, game.title, 84, {
      fontStyle: 'bold',
      color: '#3b2a1a',
    }).setOrigin(0.5);

    return addCardButton(this, {
      width: CARD_WIDTH,
      height: CARD_HEIGHT,
      colors,
      content: [picture, corners, name],
      lock,
      onPress: () => this.scene.start(game.key),
    });
  }

  /** ぽんと飛び出すように出す。 */
  private popIn(target: Phaser.GameObjects.Text | Phaser.GameObjects.Container, scale: number, delay: number) {
    target.setScale(scale);
    if (prefersReducedMotion()) return;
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

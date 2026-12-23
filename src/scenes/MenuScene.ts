import Phaser from 'phaser';
import { addCardButton, CARD_DEPTH, CARD_EDGE, type CardColors } from '../cardButton';
import { addText, GAME_HEIGHT, GAME_WIDTH, MENU_KEY, PICTURE_HEIGHT, PICTURE_WIDTH, prefersReducedMotion } from '../common';
import { type GameEntry, games } from '../games';
import { showMenuBackground } from '../menuBackground';
import { playMusic, prepareMusic } from '../music/music';
import { playTone, unlockSound } from '../sound';
import { showTitleShapes } from '../titleShapes';

const CENTER_X = GAME_WIDTH / 2;

const TITLE = 'ミニゲーム';
/** タイトル画面での、題名の文字の場所と傾き。小さめに 2 段で出して、「はじめる」を押すと大きくなる。 */
const TITLE_LETTERS = [
  { x: 302, y: 437, angle: -9 },
  { x: 418, y: 429, angle: 8 },
  { x: 244, y: 555, angle: -7 },
  { x: 360, y: 564, angle: 5 },
  { x: 476, y: 553, angle: 10 },
];
const TITLE_SCALE = 0.88;
/** メニューへ移るとき、いったんここまで大きくしてから、メニューの大きさ（1）に落ち着かせる。 */
const PEAK_SCALE = 1.2;
const START_BUTTON_Y = 820;
/** 「はじめる」のボタンの大きさ。640x280 で作ったものを、縁や文字ごと縮める。 */
const START_BUTTON_SCALE = 0.62;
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
const UNLOCK_WAIT = 1200;
/** 押し続けていても、待つのはここまで（ミリ秒） */
const UNLOCK_LIMIT = 3000;

/**
 * ゲームを選ぶ画面。games.ts の一覧を、絵のボタンにして並べる。
 * ブラウザの決まりで、画面に触れるまで音を出せない。そこで、ページを開いたときだけ
 * 先にタイトルと「はじめる」のボタンを出し、押されたら曲を鳴らして、そのままメニューに変わる。
 */
export class MenuScene extends Phaser.Scene {
  /** 「はじめる」を押したかどうか。ゲームから戻ったときは、もう聞かない。 */
  private hasBegun = false;

  constructor() {
    super(MENU_KEY);
  }

  create() {
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, showMenuBackground());
    const letters = this.addTitle();
    if (this.hasBegun) {
      letters.forEach((letter, i) => {
        this.popIn(letter, 1, i * 80);
        this.hop(letter, i, 1600);
      });
      this.addGames({ isPressed: false }).show(350);
      return;
    }
    prepareMusic(this);
    this.showTitleScreen(letters);
  }

  /** タイトル画面。題名を出し、色とりどりの図形で囲む。ボタンの外や、ゲームの画面の外側を押しても始まる。 */
  private showTitleScreen(letters: Phaser.GameObjects.Text[]) {
    const isReduced = prefersReducedMotion();
    const shapes = showTitleShapes(START_BUTTON_Y - GAME_HEIGHT / 2);
    letters.forEach((letter, i) => {
      const { x, y, angle } = TITLE_LETTERS[i];
      letter.setPosition(x, y).setAngle(angle).setScale(TITLE_SCALE);
      if (isReduced) return;
      this.tweens.add({ targets: letter, y: y - 14, duration: 300, delay: 300 + i * 130, ease: 'Sine.Out', yoyo: true, repeat: -1, repeatDelay: 1100 });
    });
    // 押したあとの動きが引っかからないように、ゲームのボタンも先に作って隠しておく。
    const lock = { isPressed: true };
    const menuParts = this.addGames(lock);
    const button = this.addStartButton();

    const press = () => {
      this.tweens.killTweensOf(button);
      button.setScale(START_BUTTON_SCALE * 0.92);
    };
    const begin = () => {
      for (const [type, listener] of listeners) document.removeEventListener(type, listener);
      this.hasBegun = true;
      unlockSound(this, () => [523, 659, 784, 1047].forEach((frequency, i) => playTone(this, frequency, 0.16, i * 0.07)));
      shapes.burst(isReduced);
      this.tweens.killTweensOf([button, ...letters]);
      // ボタンは、ふくらんではじける。
      this.tweens.add({ targets: button, scale: START_BUTTON_SCALE * (isReduced ? 1 : 1.25), alpha: 0, duration: 170, ease: 'Quad.Out', onComplete: () => button.destroy() });
      letters.forEach((letter, i) => this.sendToMenu(letter, i, isReduced));
      menuParts.show(isReduced ? 0 : 620);
      this.unlockLater(lock);
    };
    const listeners = [['pointerdown', press], ['pointerup', begin], ['keydown', begin]] as const;
    for (const [type, listener] of listeners) document.addEventListener(type, listener);
  }

  /** 「はじめる」のボタン。押したことはページ全体で受け取るので、ここでは受け取らない。 */
  private addStartButton() {
    const triangle = this.add.graphics();
    triangle.fillStyle(0xf76707).lineStyle(16, 0xf76707);
    const points = [[-250, -52], [-250, 52], [-164, 0]].map(([x, y]) => new Phaser.Math.Vector2(x, y));
    triangle.fillPoints(points, true).strokePoints(points, true, true);
    const label = addText(this, 58, 0, 'はじめる', 98, { fontStyle: 'bold', color: '#3b2a1a' }).setOrigin(0.5);
    const button = addCardButton(this, {
      width: 640,
      height: 280,
      colors: CARD_COLORS[0],
      content: [triangle, label],
      lock: { isPressed: true },
      onPress: () => {},
    }).setPosition(CENTER_X, START_BUTTON_Y).setScale(START_BUTTON_SCALE);
    if (!prefersReducedMotion()) {
      this.tweens.add({ targets: button, scale: START_BUTTON_SCALE * 1.05, duration: 600, ease: 'Sine.InOut', yoyo: true, repeat: -1 });
    }
    return button;
  }

  /** 題名の文字を、大きくしながら上へ跳ねさせて、メニューでの場所に収める。 */
  private sendToMenu(letter: Phaser.GameObjects.Text, i: number, isReduced: boolean) {
    const { x, y, angle } = menuLetter(i);
    if (isReduced) {
      letter.setPosition(x, y).setAngle(angle).setScale(1);
      this.tweens.add({ targets: letter, alpha: { from: 0, to: 1 }, duration: 200 });
      return;
    }
    const delay = i * 45;
    this.tweens.add({ targets: letter, x, angle, duration: 620, delay, ease: 'Sine.InOut' });
    // 大きさは、下の跳ねる動きと同じ 740 ミリ秒で終わらせる。
    this.tweens.chain({
      targets: letter,
      tweens: [
        { scale: PEAK_SCALE, duration: 460, delay, ease: 'Sine.InOut' },
        { scale: 1, duration: 280, ease: 'Sine.InOut' },
      ],
    });
    this.tweens.chain({
      targets: letter,
      tweens: [
        { y: 115, duration: 360, delay, ease: 'Quad.Out' },
        { y, duration: 380, ease: 'Bounce.Out' },
      ],
    });
    this.hop(letter, i, 2600);
  }

  /** 続けて押した指がゲームを選ばないように、しばらく押せなくする。押している間は、もう少し延ばす。 */
  private unlockLater(lock: { isPressed: boolean }) {
    // 動きの遅い端末でも待ちが延びないように、ゲームの中の時計ではなく、実際の時間で測る。
    const startTimer = () => window.setTimeout(() => (lock.isPressed = false), UNLOCK_WAIT);
    let timer = startTimer();
    const extend = () => {
      window.clearTimeout(timer);
      if (lock.isPressed) timer = startTimer();
    };
    document.addEventListener('pointerdown', extend);
    window.setTimeout(() => document.removeEventListener('pointerdown', extend), UNLOCK_LIMIT);
  }

  /** ゲームのボタンを隠して並べる。show を呼ぶと、曲を鳴らして、ぽんと出す。 */
  private addGames(lock: { isPressed: boolean }) {
    const guide = addText(this, CENTER_X, 330, 'おして あそぼう！', 44, { fontStyle: 'bold', color: '#17405e' })
      .setOrigin(0.5)
      .setVisible(false);
    const { positions, scale } = layOutCards(games.length);
    const cards = games.map((game, index) => {
      game.prepare?.(this);
      const { x, y } = positions[index];
      return this.addCard(game, index, lock).setPosition(x, y).setScale(scale).setVisible(false);
    });

    const show = (delay: number) => {
      playMusic(this, 'menu');
      guide.setVisible(true);
      if (!prefersReducedMotion()) this.tweens.add({ targets: guide.setAlpha(0), alpha: 1, duration: 250, delay });
      cards.forEach((card, index) => this.popIn(card.setVisible(true), scale, delay + index * 100));
    };
    return { show };
  }

  /** 題名を 1 文字ずつ、色と傾きを変えて置く。 */
  private addTitle() {
    return [...TITLE].map((char, i) => {
      const { x, y, angle } = menuLetter(i);
      const letter = addText(this, x, y, char, 132, {
        fontStyle: 'bold',
        color: TITLE_COLORS[i % TITLE_COLORS.length],
        stroke: '#ffffff',
        strokeThickness: 26,
        padding: { x: 10, y: 16 },
        // タイトル画面から移るときは大きくするので、ぼやけないように一番大きいときに合わせて描く。
        resolution: this.hasBegun ? 1 : PEAK_SCALE,
      });
      return letter.setOrigin(0.5).setAngle(angle);
    });
  }

  /** 題名の文字を、ときどき順に跳ねさせる。 */
  private hop(letter: Phaser.GameObjects.Text, i: number, delay: number) {
    if (prefersReducedMotion()) return;
    this.tweens.add({
      targets: letter,
      y: menuLetter(i).y - 26,
      duration: 260,
      ease: 'Sine.Out',
      yoyo: true,
      delay: delay + i * 110,
      repeat: -1,
      repeatDelay: 3200,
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
    // 長い名前は、カードに収まるように縮める。
    name.setScale(Math.min(1, (PICTURE_WIDTH - 24) / name.width));

    return addCardButton(this, {
      width: CARD_WIDTH,
      height: CARD_HEIGHT,
      colors,
      content: [picture, corners, name],
      lock,
      onPress: () => (game.enter ? game.enter(this) : this.scene.start(game.key)),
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

/** メニューでの、題名の i 番目の文字の場所と傾き */
function menuLetter(i: number) {
  return { x: CENTER_X + (i - (TITLE.length - 1) / 2) * 128, y: 190, angle: i % 2 === 0 ? -6 : 6 };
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

import Phaser from 'phaser';
import { addButton, addText, GAME_HEIGHT, GAME_WIDTH, MENU_KEY } from '../common';

const BASKET_WIDTH = 160;
const BASKET_HEIGHT = 70;
const BASKET_Y = 1130;
/** 左右キーで動く速さ（1 秒あたりのピクセル数） */
const BASKET_KEY_SPEED = 900;

const ITEM_SIZE = 80;
const STAR_POINTS = 10;
const MAX_MISSES = 3;
const BEST_SCORE_STORAGE_KEY = 'eisgames.catch.best';

type ArcadeImage = Phaser.Physics.Arcade.Image;

/** 落ちものキャッチ。星を受け皿で取り、爆弾をよける。 */
export class CatchScene extends Phaser.Scene {
  static readonly KEY = 'catch';

  private score = 0;
  private misses = 0;
  private elapsedSeconds = 0;
  private isOver = false;
  private lastItemX = 0;

  // 「!」は、コンストラクタではなく create() で必ず入れるという印。
  private basket!: ArcadeImage;
  private stars!: Phaser.Physics.Arcade.Group;
  private bombs!: Phaser.Physics.Arcade.Group;
  private cursors?: Phaser.Types.Input.Keyboard.CursorKeys;
  private scoreText!: Phaser.GameObjects.Text;
  private lifeIcons: Phaser.GameObjects.Image[] = [];

  constructor() {
    super(CatchScene.KEY);
  }

  /** 始まるたびに最初に呼ばれる。シーンは使い回されるので、前回の値をここで戻す。 */
  init() {
    this.score = 0;
    this.misses = 0;
    this.elapsedSeconds = 0;
    this.isOver = false;
    this.lastItemX = GAME_WIDTH / 2;
    this.lifeIcons = [];
  }

  /** 素材を用意する。画像ファイルは使わず、図形を描いてテクスチャ（絵の素材）にする。 */
  preload() {
    // テクスチャはゲーム全体で共有され、シーンが終わっても残る。作るのは 1 回だけ。
    if (this.textures.exists('star')) return;
    this.drawStarTexture();
    this.drawBombTexture();
    this.drawBasketTexture();
  }

  /** 画面に出すものを並べ、当たり判定と操作をつなぐ。 */
  create() {
    this.basket = this.physics.add.image(GAME_WIDTH / 2, BASKET_Y, 'basket');
    this.stars = this.physics.add.group();
    this.bombs = this.physics.add.group();

    // 重なったときに呼ぶ関数を登録する。判定は Phaser が毎フレーム行う。
    this.physics.add.overlap(this.basket, this.stars, (_basket, star) => this.catchStar(star as ArcadeImage));
    this.physics.add.overlap(this.basket, this.bombs, () => this.endGame('爆弾に当たった！'));

    this.scoreText = addText(this, 30, 24, '0 点', 48, { fontStyle: 'bold' });
    addText(this, 30, 90, `最高 ${loadBestScore()} 点`, 28, { color: '#b8c4f0' });
    for (let i = 0; i < MAX_MISSES; i++) {
      this.lifeIcons.push(this.add.image(GAME_WIDTH - 50 - i * 60, 56, 'star').setScale(0.65));
    }

    const hint = addText(this, GAME_WIDTH / 2, 640, '左右にドラッグ、または ← → キー', 34).setOrigin(0.5);
    this.tweens.add({ targets: hint, alpha: 0, delay: 2000, duration: 600 });

    // マウスは押している間だけ、指は触れている間だけ isDown が true になる。
    const followPointer = (pointer: Phaser.Input.Pointer) => {
      if (pointer.isDown) this.moveBasketTo(pointer.x);
    };
    this.input.on(Phaser.Input.Events.POINTER_DOWN, followPointer);
    this.input.on(Phaser.Input.Events.POINTER_MOVE, followPointer);
    this.cursors = this.input.keyboard?.createCursorKeys();

    this.time.delayedCall(600, () => this.dropItem());
  }

  /** 毎フレーム呼ばれる。delta は前のフレームからの時間（ミリ秒）。 */
  update(_time: number, delta: number) {
    if (this.isOver) return;
    const seconds = delta / 1000;
    this.elapsedSeconds += seconds;

    const direction = Number(this.cursors?.right.isDown ?? false) - Number(this.cursors?.left.isDown ?? false);
    if (direction !== 0) this.moveBasketTo(this.basket.x + direction * BASKET_KEY_SPEED * seconds);

    this.removeFallenItems();
  }

  private moveBasketTo(x: number) {
    if (this.isOver) return;
    this.basket.x = Phaser.Math.Clamp(x, BASKET_WIDTH / 2, GAME_WIDTH - BASKET_WIDTH / 2);
  }

  /** 星か爆弾を 1 つ落とし、次に落とす予約をする。時間がたつほど速く、間隔は短くなる。 */
  private dropItem() {
    const speed = Math.min(380 + this.elapsedSeconds * 9, 950);
    const interval = Math.max(950 - this.elapsedSeconds * 11, 400);
    const bombChance = Math.min(0.2 + this.elapsedSeconds * 0.003, 0.4);

    const isBomb = Math.random() < bombChance;
    const x = this.chooseDropX();
    // 速さなどの物理の値は、グループに入れたあとで設定する（入れるときに初期値へ戻るため）。
    const item: ArcadeImage = (isBomb ? this.bombs : this.stars).create(x, -ITEM_SIZE, isBomb ? 'bomb' : 'star');
    // 当たり判定は絵より少し小さい円にする。爆弾はさらに小さくして、かすっただけでは当たらないようにする。
    const radius = isBomb ? 24 : 34;
    item.setCircle(radius, ITEM_SIZE / 2 - radius, ITEM_SIZE / 2 - radius);
    item.setVelocityY(speed);
    item.setAngularVelocity(isBomb ? 0 : 90);

    this.time.delayedCall(interval, () => this.dropItem());
  }

  /** 直前と近い場所を避ける。星と爆弾が重なって、取りようがなくなるのを防ぐ。 */
  private chooseDropX() {
    let x: number;
    do {
      x = Phaser.Math.Between(ITEM_SIZE, GAME_WIDTH - ITEM_SIZE);
    } while (Math.abs(x - this.lastItemX) < 180);
    this.lastItemX = x;
    return x;
  }

  private catchStar(star: ArcadeImage) {
    if (this.isOver) return;
    const popup = addText(this, star.x, BASKET_Y - 70, `+${STAR_POINTS}`, 40, { color: '#ffe066' }).setOrigin(0.5);
    this.tweens.add({ targets: popup, y: popup.y - 70, alpha: 0, duration: 500, onComplete: () => popup.destroy() });
    star.destroy();
    this.score += STAR_POINTS;
    this.scoreText.setText(`${this.score} 点`);
  }

  /** 画面の下に出たものを消す。星だったら、落とした数を増やす。 */
  private removeFallenItems() {
    const hasFallen = (item: Phaser.GameObjects.GameObject) => (item as ArcadeImage).y > GAME_HEIGHT + ITEM_SIZE / 2;

    this.bombs.getChildren().filter(hasFallen).forEach((bomb) => bomb.destroy());
    this.stars.getChildren().filter(hasFallen).forEach((star) => {
      star.destroy();
      this.missStar();
    });
  }

  private missStar() {
    if (this.isOver) return;
    this.misses += 1;
    this.lifeIcons[MAX_MISSES - this.misses].setTint(0x000000).setAlpha(0.35);
    if (this.misses >= MAX_MISSES) this.endGame(`星を ${MAX_MISSES} 回落とした！`);
  }

  private endGame(reason: string) {
    if (this.isOver) return;
    this.isOver = true;
    this.physics.pause();
    this.time.removeAllEvents();
    this.cameras.main.shake(200, 0.01);

    const previousBest = loadBestScore();
    const isNewBest = this.score > previousBest;
    if (isNewBest) saveBestScore(this.score);

    const centerX = GAME_WIDTH / 2;
    this.add.rectangle(centerX, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, 0x000000, 0.65);
    addText(this, centerX, 300, 'おしまい', 72, { fontStyle: 'bold' }).setOrigin(0.5);
    addText(this, centerX, 390, reason, 32, { color: '#b8c4f0' }).setOrigin(0.5);
    addText(this, centerX, 510, `${this.score} 点`, 96, { fontStyle: 'bold', color: '#ffe066' }).setOrigin(0.5);
    const bestMessage = isNewBest ? '最高点を更新！' : `最高 ${previousBest} 点`;
    addText(this, centerX, 610, bestMessage, 36).setOrigin(0.5);

    addButton(this, centerX, 760, 480, 110, () => this.scene.restart());
    addText(this, centerX, 760, 'もう一度', 42, { fontStyle: 'bold' }).setOrigin(0.5);
    addButton(this, centerX, 900, 480, 110, () => this.scene.start(MENU_KEY));
    addText(this, centerX, 900, 'ゲームを選ぶ画面に戻る', 34).setOrigin(0.5);
  }

  private drawStarTexture() {
    const center = ITEM_SIZE / 2;
    // 外側と内側の点を交互に 10 個つなぐと、5 つの角の星になる。
    const points = Array.from({ length: 10 }, (_, i) => {
      const radius = i % 2 === 0 ? center - 2 : center * 0.48;
      const angle = -Math.PI / 2 + (i * Math.PI) / 5;
      return new Phaser.Math.Vector2(center + radius * Math.cos(angle), center + radius * Math.sin(angle));
    });
    const g = this.make.graphics();
    g.fillStyle(0xffd43b).fillPoints(points, true);
    g.generateTexture('star', ITEM_SIZE, ITEM_SIZE).destroy();
  }

  private drawBombTexture() {
    const g = this.make.graphics();
    g.lineStyle(6, 0xd9a066).lineBetween(50, 22, 62, 8);
    g.fillStyle(0xff6b35).fillCircle(64, 8, 7);
    g.fillStyle(0xe03131).fillCircle(38, 46, 32);
    g.fillStyle(0x1b1b2f).fillCircle(38, 46, 27);
    g.fillStyle(0xffffff, 0.7).fillCircle(28, 36, 6);
    g.generateTexture('bomb', ITEM_SIZE, ITEM_SIZE).destroy();
  }

  private drawBasketTexture() {
    const g = this.make.graphics();
    g.fillStyle(0x2f9e8f).fillRoundedRect(10, 10, BASKET_WIDTH - 20, BASKET_HEIGHT - 10, { tl: 0, tr: 0, bl: 36, br: 36 });
    g.fillStyle(0x63e6be).fillRoundedRect(0, 0, BASKET_WIDTH, 20, 10);
    g.generateTexture('basket', BASKET_WIDTH, BASKET_HEIGHT).destroy();
  }
}

// ブラウザの設定によっては localStorage が使えず例外になる。そのときは最高点なしで遊べるようにする。

function loadBestScore(): number {
  try {
    return Number(localStorage.getItem(BEST_SCORE_STORAGE_KEY)) || 0;
  } catch {
    return 0;
  }
}

function saveBestScore(score: number) {
  try {
    localStorage.setItem(BEST_SCORE_STORAGE_KEY, String(score));
  } catch {
    // 保存できなくても、ゲームは続けられる。
  }
}

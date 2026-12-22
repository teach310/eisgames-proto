import Phaser from 'phaser';
import { addButton, addText, GAME_HEIGHT, GAME_WIDTH, MENU_KEY } from '../common';
import { chooseMove, type Level } from '../reversi/cpu';
import {
  type Board,
  BOARD_SIZE,
  countStones,
  createBoard,
  findFlips,
  findMoves,
  findNextTurn,
  findWinner,
  opponentOf,
  placeStone,
  type Stone,
} from '../reversi/rules';
import { isMuted, playTone, toggleMute } from '../sound';

const CENTER_X = GAME_WIDTH / 2;
// 幅の狭いスマホでも指で押せるように、盤は画面の幅いっぱいに近い大きさにする。
const CELL_SIZE = Math.floor(704 / BOARD_SIZE);
const BOARD_PIXELS = CELL_SIZE * BOARD_SIZE;
const BOARD_LEFT = (GAME_WIDTH - BOARD_PIXELS) / 2;
const BOARD_TOP = 398;
const BOARD_CENTER_Y = BOARD_TOP + BOARD_PIXELS / 2;
const STONE_SIZE = CELL_SIZE * 0.82;
/** マス目の黒い線の太さ */
const LINE_WIDTH = 3;

const TURN_Y = 206;
const SCORE_BAR = { x: 40, y: 312, width: 640, height: 60 };

/** 帯の上の数字。片方の色だけになっても読めるように、反対の色で縁取る。 */
const SCORE_STYLES = {
  black: { fontStyle: 'bold', color: '#ffffff', stroke: '#141414', strokeThickness: 8 },
  white: { fontStyle: 'bold', color: '#141414', stroke: '#ffffff', strokeThickness: 8 },
};

const BOARD_COLOR = 0x1f8a4c;
const LINE_COLOR = 0x0b1a10;
/** 置ける場所の、少しだけ明るい緑と、真ん中の小さな点 */
const OPEN_TILE_COLOR = 0x35a562;
const OPEN_DOT_COLOR = 0xc5eba0;
const STONE_COLORS: Record<Stone, number> = { black: 0x141414, white: 0xfafafa };
const STONE_EDGE_COLORS: Record<Stone, number> = { black: 0x4a4a4a, white: 0xb4b4b4 };
const ACTIVE_COLOR = 0xffe066;

// 待ち時間（ミリ秒）
const FLIP_INTERVAL = 260;
const THINKING_TIME = 1000;
const RESTING_TIME = 2200;

const LEVELS: { level: Level; label: string; stars: number; size: number; color: number; pressedColor: number }[] = [
  { level: 'weak', label: 'よわい', stars: 1, size: 80, color: 0x0f7c8a, pressedColor: 0x0a5964 },
  { level: 'normal', label: 'ふつう', stars: 2, size: 110, color: 0x3558c8, pressedColor: 0x27408f },
  { level: 'strong', label: 'つよい', stars: 3, size: 140, color: 0x8a3fb0, pressedColor: 0x652c82 },
];

type Disc = Phaser.GameObjects.Arc;

/** リバーシ。遊ぶ人（黒）が先に打ち、コンピューター（白）と石をはさみ合う。 */
export class ReversiScene extends Phaser.Scene {
  static readonly KEY = 'reversi';

  private level: Level = 'weak';
  private board: Board = createBoard();
  /** 遊ぶ人が打つ直前の盤。「もどす」で、うしろから 1 つずつ取り出す。 */
  private history: Board[] = [];
  /** 遊ぶ人が打てるときだけ true。演出中や、相手の番は false */
  private canPlay = false;
  private isOver = false;
  /** 画面を作り直すたびに増える番号。古い画面の続きが、あとから動くのを防ぐ。 */
  private flowId = 0;

  // 「!」は、コンストラクタではなく startMatch() で必ず入れるという印。
  private tiles: Phaser.GameObjects.Rectangle[] = [];
  private stones: (Disc | null)[] = [];
  private openDots: Disc[] = [];
  /** 最後に置いた石に付ける、小さな赤い点 */
  private lastMark!: Disc;
  private turnIcons!: Record<Stone, { tile: Phaser.GameObjects.Rectangle; disc: Disc }>;
  private turnText!: Phaser.GameObjects.Text;
  private hintText!: Phaser.GameObjects.Text;
  private scoreBar!: Phaser.GameObjects.Graphics;
  private scoreTexts!: Record<Stone, Phaser.GameObjects.Text>;
  /** 帯のうち、黒の割合（0〜1） */
  private blackRatio = { value: 0.5 };
  /** 「おやすみ」の知らせに使っているもの */
  private restingParts: Phaser.GameObjects.GameObject[] = [];
  private undoButton!: Phaser.GameObjects.Rectangle;
  private undoLabel!: Phaser.GameObjects.Text;

  constructor() {
    super(ReversiScene.KEY);
  }

  create() {
    // 手のひらが画面に触れていても、別の指で押せるようにする（マウス 1 つと、指 3 本）。
    this.input.addPointer(Math.max(0, 4 - this.input.manager.pointersTotal));
    this.showLevelSelect();
  }

  // ---- 強さを選ぶ画面 ----

  private showLevelSelect() {
    this.clearScreen();
    addText(this, CENTER_X, 190, 'リバーシ', 84, { fontStyle: 'bold' }).setOrigin(0.5);
    addText(this, CENTER_X, 300, 'つよさを えらんでね', 44, { color: '#ffe066' }).setOrigin(0.5);

    LEVELS.forEach(({ level, label, stars, size, color, pressedColor }, index) => {
      const y = 490 + index * 250;
      const start = () => {
        this.level = level;
        playTone(this, 660);
        this.startMatch();
      };
      addButton(this, CENTER_X, y, 620, 220, start, color, pressedColor);
      this.addTile(170, y, 176);
      this.bounce(this.addDisc(170, y, 'white', size), index * 150);
      addText(this, 460, y - 30, label, 68, { fontStyle: 'bold' }).setOrigin(0.5);
      for (let i = 0; i < 3; i++) {
        this.add.star(400 + i * 60, y + 55, 5, 11, 24, i < stars ? 0xffd43b : 0x000000, i < stars ? 1 : 0.25);
      }
    });

    this.addTopButtons(() => this.scene.start(MENU_KEY));
  }

  // ---- 対戦の画面 ----

  private startMatch() {
    this.clearScreen();
    this.board = createBoard();
    this.history = [];
    this.isOver = false;

    this.addTopButtons(() => this.showLevelSelect());
    this.createTurnPanel();
    this.createScoreBar();
    this.createBoardView();
    this.undoButton = addButton(this, CENTER_X, 1190, 420, 116, () => this.undo());
    this.undoLabel = addText(this, CENTER_X, 1190, 'もどす', 50, { fontStyle: 'bold' }).setOrigin(0.5);

    this.showBoard();
    this.startBlackTurn();
  }

  private createTurnPanel() {
    this.turnIcons = {
      black: { tile: this.addTile(100, TURN_Y, 140), disc: this.addDisc(100, TURN_Y, 'black', 110) },
      white: {
        tile: this.addTile(GAME_WIDTH - 100, TURN_Y, 140),
        disc: this.addDisc(GAME_WIDTH - 100, TURN_Y, 'white', 110),
      },
    };
    this.turnText = addText(this, CENTER_X, 188, '', 42, { fontStyle: 'bold' }).setOrigin(0.5);
    this.hintText = addText(this, CENTER_X, 254, 'ひかる ところを おしてね', 28, { color: '#ffe066' }).setOrigin(0.5);
  }

  private createScoreBar() {
    const { x, y, width, height } = SCORE_BAR;
    this.scoreBar = this.add.graphics();
    this.scoreTexts = {
      black: addText(this, x + 20, y + height / 2, '', 42, SCORE_STYLES.black).setOrigin(0, 0.5),
      white: addText(this, x + width - 20, y + height / 2, '', 42, SCORE_STYLES.white).setOrigin(1, 0.5),
    };
  }

  private createBoardView() {
    // 黒い板の上に緑のマスをすき間をあけて並べ、すき間を黒い線に見せる。
    const boardSize = BOARD_PIXELS + LINE_WIDTH + 10;
    this.add.rectangle(CENTER_X, BOARD_CENTER_Y, boardSize, boardSize, LINE_COLOR);
    this.tiles = [];
    this.openDots = [];
    this.stones = [];
    this.board.cells.forEach((_, index) => {
      const { x, y } = cellCenter(index);
      const tile = this.add
        .rectangle(x, y, CELL_SIZE - LINE_WIDTH, CELL_SIZE - LINE_WIDTH, BOARD_COLOR)
        // 絵より少し広く、線の上まで反応させる。
        .setInteractive({
          hitArea: new Phaser.Geom.Rectangle(-LINE_WIDTH / 2, -LINE_WIDTH / 2, CELL_SIZE, CELL_SIZE),
          hitAreaCallback: Phaser.Geom.Rectangle.Contains,
          useHandCursor: true,
        });
      tile.on(Phaser.Input.Events.GAMEOBJECT_POINTER_DOWN, () => this.pressTile(index));
      this.tiles.push(tile);
      this.openDots.push(this.add.circle(x, y, CELL_SIZE * 0.11, OPEN_DOT_COLOR).setVisible(false));
    });
    // 盤の目印の点。端から 2 マス目の角に 4 つ置く。
    for (const col of [2, BOARD_SIZE - 2]) {
      for (const row of [2, BOARD_SIZE - 2]) {
        this.add.circle(BOARD_LEFT + col * CELL_SIZE, BOARD_TOP + row * CELL_SIZE, 7, LINE_COLOR);
      }
    }
    this.lastMark = this.add.circle(0, 0, CELL_SIZE * 0.08, 0xe03131);
  }

  /** 今の盤のとおりに、石と帯を並べ直す。 */
  private showBoard() {
    this.stones.forEach((stone) => stone?.destroy());
    this.stones = this.board.cells.map((cell, index) => {
      if (cell === null) return null;
      const { x, y } = cellCenter(index);
      return this.addDisc(x, y, cell, STONE_SIZE);
    });
    this.lastMark.setVisible(false);
    this.showScore(countStones(this.board));
  }

  private showScore(count: Record<Stone, number>) {
    this.scoreTexts.black.setText(String(count.black));
    this.scoreTexts.white.setText(String(count.white));
    this.tweens.add({
      targets: this.blackRatio,
      value: count.black / (count.black + count.white),
      duration: 200,
      onUpdate: () => this.drawScoreBar(),
      onComplete: () => this.drawScoreBar(),
    });
  }

  private drawScoreBar() {
    const { x, y, width, height } = SCORE_BAR;
    drawRatioBar(this.scoreBar, x, y, width, height, this.blackRatio.value);
  }

  /** 番になったほうを黄色い枠で囲んで石をはずませ、待っているほうを小さくする。 */
  private showTurn(turn: Stone) {
    for (const stone of ['black', 'white'] as const) {
      const { tile, disc } = this.turnIcons[stone];
      const isActive = stone === turn;
      this.tweens.killTweensOf(disc);
      disc.setY(TURN_Y).setScale(isActive ? 1 : 0.7);
      tile.setAlpha(isActive ? 1 : 0.6).setStrokeStyle(isActive ? 8 : 0, ACTIVE_COLOR);
      if (isActive) this.bounce(disc);
    }
    this.turnText
      .setText(turn === 'black' ? '◀ きみの ばん' : 'あいての ばん ▶')
      .setColor(turn === 'black' ? '#ffe066' : '#ffffff');
    this.hintText.setVisible(turn === 'black' && this.history.length === 0);
  }

  // ---- 番の流れ ----

  private startBlackTurn() {
    this.showTurn('black');
    this.canPlay = true;
    this.updateUndoButton();
    for (const index of findMoves(this.board, 'black')) {
      this.tiles[index].setFillStyle(OPEN_TILE_COLOR);
      const dot = this.openDots[index].setVisible(true).setAlpha(1);
      this.tweens.add({ targets: dot, alpha: 0.4, duration: 700, yoyo: true, repeat: -1 });
    }
  }

  private pressTile(index: number) {
    if (this.canPlay && findFlips(this.board, index, 'black').length > 0) {
      this.history.push(this.board);
      this.canPlay = false;
      this.hideOpenTiles();
      this.updateUndoButton();
      void this.playFrom(index, 'black');
      return;
    }
    this.wobble(index);
  }

  /** 石を 1 つ置き、相手の番や、おやすみを進めて、次に遊ぶ人が打てるところまで行く。 */
  private async playFrom(index: number, stone: Stone) {
    await this.animateMove(index, stone);
    const { turn, resting } = findNextTurn(this.board, stone);
    if (turn === null) {
      this.isOver = true;
      this.updateUndoButton();
      await this.wait(1200);
      this.showResult();
      return;
    }
    if (resting) await this.showResting(resting);
    if (turn === 'black') {
      this.startBlackTurn();
      return;
    }
    this.showTurn('white');
    await this.wait(THINKING_TIME);
    void this.playFrom(chooseMove(this.board, 'white', this.level), 'white');
  }

  /** 石を置いて、はさんだ石を 1 つずつひっくり返す。 */
  private async animateMove(index: number, stone: Stone) {
    const flips = findFlips(this.board, index, stone);
    const count = countStones(this.board);
    this.board = placeStone(this.board, index, stone);

    const { x, y } = cellCenter(index);
    const placed = this.addDisc(x, y, stone, STONE_SIZE);
    this.stones[index] = placed;
    this.tweens.add({ targets: placed, scale: { from: 1.5, to: 1 }, duration: 220, ease: 'Back.Out' });
    this.children.bringToTop(this.lastMark.setPosition(x, y).setVisible(true));
    count[stone] += 1;
    this.showScore(count);
    playTone(this, stone === 'black' ? 523 : 392);
    await this.wait(450);

    for (const [order, flipped] of flips.entries()) {
      this.flipStone(flipped, stone);
      count[stone] += 1;
      count[opponentOf(stone)] -= 1;
      this.showScore(count);
      // ひっくり返すたびに、音が少しずつ高くなる。
      playTone(this, (stone === 'black' ? 587 : 440) * 2 ** (Math.min(order, 12) / 12), 0.12);
      await this.wait(FLIP_INTERVAL);
    }
    await this.wait(350);
  }

  /** 横幅を 0 まで縮め、色を変えて戻す。くるっと回ったように見える。 */
  private flipStone(index: number, to: Stone) {
    const stone = this.stones[index];
    if (!stone) return;
    this.children.bringToTop(stone);
    this.tweens.chain({
      targets: stone,
      tweens: [
        {
          scaleX: 0,
          scaleY: 1.2,
          duration: 130,
          ease: 'Sine.In',
          onComplete: () => paintDisc(stone, to),
        },
        { scaleX: 1, scaleY: 1, duration: 200, ease: 'Back.Out' },
      ],
    });
  }

  private async showResting(resting: Stone) {
    const y = BOARD_CENTER_Y;
    const parts = [
      this.add.rectangle(CENTER_X, y, 600, 420, 0x16204a, 0.95).setRounded(36).setStrokeStyle(6, 0xffffff),
      this.addTile(CENTER_X, y - 85, 180),
      this.addDisc(CENTER_X, y - 85, resting, 130),
      addText(this, CENTER_X + 150, y - 140, 'ぐう', 40, { color: '#b8c4f0' }).setOrigin(0.5),
      addText(this, CENTER_X, y + 65, `${resting === 'black' ? 'きみ' : 'あいて'}は おやすみ`, 56, { fontStyle: 'bold' }).setOrigin(0.5),
      addText(this, CENTER_X, y + 145, 'おける ところが ないよ', 34, { color: '#dbe3ff' }).setOrigin(0.5),
    ];
    this.restingParts = parts;
    playTone(this, 440, 0.25);
    playTone(this, 330, 0.35, 0.25);
    await this.wait(RESTING_TIME);
    this.hideResting();
  }

  private hideResting() {
    this.restingParts.forEach((part) => part.destroy());
    this.restingParts = [];
  }

  /** 遊ぶ人が最後に打つ前まで戻す。相手が考えている間や、ひっくり返している途中でも戻せる。 */
  private undo() {
    if (this.isOver) return;
    const previous = this.history.pop();
    if (!previous) return;
    this.stopFlow();
    this.hideResting();
    this.hideOpenTiles();
    this.tiles.forEach((tile, index) => tile.setX(cellCenter(index).x));
    this.board = previous;
    this.showBoard();
    playTone(this, 494, 0.12);
    playTone(this, 370, 0.15, 0.1);
    this.startBlackTurn();
  }

  private updateUndoButton() {
    const alpha = this.history.length > 0 && !this.isOver ? 1 : 0.35;
    this.undoButton.setAlpha(alpha);
    this.undoLabel.setAlpha(alpha);
  }

  private hideOpenTiles() {
    this.tiles.forEach((tile) => tile.setFillStyle(BOARD_COLOR));
    this.openDots.forEach((dot) => {
      this.tweens.killTweensOf(dot);
      dot.setVisible(false);
    });
  }

  /** 置けないマスを押したとき。しかられた感じにならないよう、左右に小さく揺らすだけにする。 */
  private wobble(index: number) {
    const { x } = cellCenter(index);
    const tile = this.tiles[index];
    if (tile.x !== x) return; // もう揺れている
    const targets = [tile, this.stones[index]].filter((target) => target !== null);
    this.tweens.add({
      targets,
      x: { from: x - 5, to: x + 5 },
      duration: 80,
      yoyo: true,
      repeat: 1,
      onComplete: () => targets.forEach((target) => target.setX(x)),
    });
    playTone(this, 260, 0.08);
  }

  // ---- 終わりの画面 ----

  private showResult() {
    const winner = findWinner(this.board);
    const count = countStones(this.board);
    // 下の盤やボタンを押せないように、全体をおおう。
    this.add.rectangle(CENTER_X, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, 0x16204a).setInteractive();

    const [title, message] = {
      black: ['やったね！', 'きみの かち'],
      white: ['たのしかったね！', 'しろの かち'],
      draw: ['すごい！', 'おなじ かず'],
    }[winner ?? 'draw'];
    addText(this, CENTER_X, 170, title, 80, { fontStyle: 'bold', color: '#ffe066' }).setOrigin(0.5);
    addText(this, CENTER_X, 275, message, 46, { fontStyle: 'bold' }).setOrigin(0.5);

    // 盤と同じ緑の上に、両方の石を並べる。勝ったほうは少し大きくする。
    this.add.rectangle(CENTER_X, 455, 520, 230, BOARD_COLOR).setRounded(28);
    this.bounce(this.addDisc(235, 462, 'black', winner === 'white' ? 120 : 170));
    this.bounce(this.addDisc(485, 462, 'white', winner === 'black' ? 120 : 170), 250);

    drawRatioBar(this.add.graphics(), 60, 610, 600, 76, count.black / (count.black + count.white));
    addText(this, 85, 648, String(count.black), 54, SCORE_STYLES.black).setOrigin(0, 0.5);
    addText(this, 635, 648, String(count.white), 54, SCORE_STYLES.white).setOrigin(1, 0.5);

    const addChoice = (y: number, height: number, label: string, fontSize: number, onClick: () => void, colors: number[] = []) => {
      addButton(this, CENTER_X, y, 520, height, onClick, ...colors);
      addText(this, CENTER_X, y, label, fontSize, { fontStyle: 'bold' }).setOrigin(0.5);
    };
    addChoice(810, 150, 'もういっかい', 60, () => this.startMatch(), [0xd9480f, 0xa33409]);
    addChoice(970, 110, 'つよさを かえる', 42, () => this.showLevelSelect());
    addChoice(1110, 110, 'ほかの ゲーム', 42, () => this.scene.start(MENU_KEY));

    const melody = winner === 'white' ? [523, 587, 659] : [523, 659, 784, 1047];
    melody.forEach((frequency, i) => playTone(this, frequency, 0.3, i * 0.15));
    if (winner === 'black') this.dropConfetti();
  }

  private dropConfetti() {
    for (let i = 0; i < 40; i++) {
      const color = Phaser.Utils.Array.GetRandom([0xffd43b, 0xff8787, 0x63e6be, 0x74c0fc]);
      const paper = this.add.rectangle(Phaser.Math.Between(20, GAME_WIDTH - 20), -30, 16, 24, color);
      this.tweens.add({
        targets: paper,
        y: GAME_HEIGHT + 30,
        angle: Phaser.Math.Between(180, 720),
        delay: Phaser.Math.Between(0, 1200),
        duration: Phaser.Math.Between(1800, 3200),
        onComplete: () => paper.destroy(),
      });
    }
  }

  // ---- 部品 ----

  private addTopButtons(onBack: () => void) {
    addButton(this, 120, 62, 190, 84, onBack);
    addText(this, 120, 62, 'やめる', 36, { fontStyle: 'bold' }).setOrigin(0.5);

    const x = GAME_WIDTH - 85;
    const icon = this.add.graphics({ x, y: 62 });
    addButton(this, x, 62, 120, 84, () => {
      toggleMute();
      drawSpeaker(icon, isMuted());
      playTone(this, 660);
    });
    this.children.bringToTop(icon);
    drawSpeaker(icon, isMuted());
  }

  private addDisc(x: number, y: number, stone: Stone, size: number): Disc {
    return paintDisc(this.add.circle(x, y, size / 2), stone);
  }

  /** 石の下にしく、盤と同じ緑の四角。暗い背景の上でも、黒い石がはっきり見える。 */
  private addTile(x: number, y: number, size: number) {
    return this.add.rectangle(x, y, size, size, BOARD_COLOR).setRounded(20);
  }

  /** 今の場所を真ん中にして、上下にはずませる。 */
  private bounce(target: Disc, delay = 0) {
    const y = { from: target.y + 7, to: target.y - 7 };
    this.tweens.add({ targets: target, y, duration: 420, delay, ease: 'Sine.Out', yoyo: true, repeat: -1 });
  }

  /** 画面のものをすべて消し、動いている流れも止める。 */
  private clearScreen() {
    this.stopFlow();
    this.canPlay = false;
    this.restingParts = [];
    [...this.children.list].forEach((child) => child.destroy());
  }

  private stopFlow() {
    this.flowId += 1;
    this.tweens.killAll();
  }

  /** 少し待つ。待っている間に stopFlow() が呼ばれたら、続きには進まない。 */
  private wait(milliseconds: number): Promise<void> {
    const { flowId } = this;
    return new Promise((resolve) => {
      this.time.delayedCall(milliseconds, () => {
        if (flowId === this.flowId) resolve();
      });
    });
  }
}

function paintDisc(disc: Disc, stone: Stone) {
  return disc.setFillStyle(STONE_COLORS[stone]).setStrokeStyle(3, STONE_EDGE_COLORS[stone]);
}

function cellCenter(index: number) {
  return {
    x: BOARD_LEFT + ((index % BOARD_SIZE) + 0.5) * CELL_SIZE,
    y: BOARD_TOP + (Math.floor(index / BOARD_SIZE) + 0.5) * CELL_SIZE,
  };
}

/** 2 色の帯。左が黒、右が白。長いほうが多い。 */
function drawRatioBar(g: Phaser.GameObjects.Graphics, x: number, y: number, width: number, height: number, blackRatio: number) {
  const radius = height / 2;
  const blackWidth = width * blackRatio;
  g.clear();
  g.fillStyle(blackRatio >= 1 ? STONE_COLORS.black : STONE_COLORS.white).fillRoundedRect(x, y, width, height, radius);
  if (blackWidth > radius && blackRatio < 1) {
    g.fillStyle(STONE_COLORS.black).fillRoundedRect(x, y, blackWidth, height, { tl: radius, bl: radius, tr: 0, br: 0 });
  }
  g.lineStyle(5, 0xffffff).strokeRoundedRect(x, y, width, height, radius);
}

/** 音のボタンの絵。消しているときは × を付ける。 */
function drawSpeaker(g: Phaser.GameObjects.Graphics, muted: boolean) {
  g.clear();
  g.fillStyle(0xffffff).fillRect(-34, -10, 14, 20).fillTriangle(-30, 0, -6, -24, -6, 24);
  g.lineStyle(6, 0xffffff);
  if (muted) {
    g.lineBetween(8, -12, 32, 12).lineBetween(32, -12, 8, 12);
    return;
  }
  g.beginPath().arc(-4, 0, 16, -0.8, 0.8).strokePath();
  g.beginPath().arc(-4, 0, 30, -0.8, 0.8).strokePath();
}

import Phaser from 'phaser';
import { addButton, addText, GAME_HEIGHT, GAME_WIDTH, MENU_KEY } from '../common';
import { characterTexture, createCharacterTextures } from '../reversi/characters';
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
const CELL_SIZE = Math.floor(672 / BOARD_SIZE);
const BOARD_PIXELS = CELL_SIZE * BOARD_SIZE;
const BOARD_LEFT = (GAME_WIDTH - BOARD_PIXELS) / 2;
const BOARD_TOP = 434;
const STONE_SIZE = CELL_SIZE * 0.88;

const SCORE_BAR = { x: 40, y: 330, width: 640, height: 60 };

const TILE_COLOR = 0x6cc08b;
const OPEN_TILE_COLOR = 0xfff0a0;
const STONE_COLORS: Record<Stone, number> = { sun: 0xf26a0a, drop: 0x1f5fd6 };

// 待ち時間（ミリ秒）
const FLIP_INTERVAL = 260;
const THINKING_TIME = 1000;
const RESTING_TIME = 2200;

const LEVELS: { level: Level; label: string; stars: number; size: number; color: number; pressedColor: number }[] = [
  { level: 'weak', label: 'よわい', stars: 1, size: 100, color: 0x2b8a57, pressedColor: 0x1f6640 },
  { level: 'normal', label: 'ふつう', stars: 2, size: 140, color: 0x3558c8, pressedColor: 0x27408f },
  { level: 'strong', label: 'つよい', stars: 3, size: 180, color: 0x8a3fb0, pressedColor: 0x652c82 },
];

type Image = Phaser.GameObjects.Image;

/** リバーシ。遊ぶ人（おひさま）が先に打ち、コンピューター（しずく）と石をはさみ合う。 */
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
  private stones: (Image | null)[] = [];
  private glows: Phaser.GameObjects.Arc[] = [];
  private lastMark!: Phaser.GameObjects.Rectangle;
  private turnIcons!: Record<Stone, Image>;
  private turnText!: Phaser.GameObjects.Text;
  private hintText!: Phaser.GameObjects.Text;
  private scoreBar!: Phaser.GameObjects.Graphics;
  private scoreTexts!: Record<Stone, Phaser.GameObjects.Text>;
  /** 帯のうち、おひさまの色の割合（0〜1） */
  private sunRatio = { value: 0.5 };
  /** 「おやすみ」の知らせに使っているもの */
  private restingParts: Phaser.GameObjects.GameObject[] = [];
  private undoButton!: Phaser.GameObjects.Rectangle;
  private undoLabel!: Phaser.GameObjects.Text;

  constructor() {
    super(ReversiScene.KEY);
  }

  preload() {
    createCharacterTextures(this);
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
      const icon = this.addCharacter(190, y, 'drop', size);
      this.bounce(icon, index * 150);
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
    this.undoButton = addButton(this, CENTER_X, 1195, 420, 116, () => this.undo());
    this.undoLabel = addText(this, CENTER_X, 1195, 'もどす', 50, { fontStyle: 'bold' }).setOrigin(0.5);

    this.showBoard();
    this.startSunTurn();
  }

  private createTurnPanel() {
    this.turnIcons = {
      sun: this.addCharacter(110, 210, 'sun', 150),
      drop: this.addCharacter(GAME_WIDTH - 110, 210, 'drop', 150),
    };
    this.turnText = addText(this, CENTER_X, 195, '', 52, { fontStyle: 'bold' }).setOrigin(0.5);
    this.hintText = addText(this, CENTER_X, 262, 'ひかる ところを おしてね', 28, { color: '#ffe066' }).setOrigin(0.5);
  }

  private createScoreBar() {
    const { x, y, width, height } = SCORE_BAR;
    this.scoreBar = this.add.graphics();
    const style = { fontStyle: 'bold', stroke: '#16204a', strokeThickness: 8 };
    this.scoreTexts = {
      sun: addText(this, x + 20, y + height / 2, '', 42, style).setOrigin(0, 0.5),
      drop: addText(this, x + width - 20, y + height / 2, '', 42, style).setOrigin(1, 0.5),
    };
  }

  private createBoardView() {
    const boardCenterY = BOARD_TOP + BOARD_PIXELS / 2;
    this.add.rectangle(CENTER_X, boardCenterY, BOARD_PIXELS + 24, BOARD_PIXELS + 24, 0x2f7d55).setRounded(20);
    this.tiles = [];
    this.glows = [];
    this.stones = [];
    this.board.cells.forEach((_, index) => {
      const { x, y } = cellCenter(index);
      const tile = this.add
        .rectangle(x, y, CELL_SIZE - 6, CELL_SIZE - 6, TILE_COLOR)
        .setRounded(14)
        // 絵より少し広く、となりのマスとのすき間まで反応させる。
        .setInteractive({
          hitArea: new Phaser.Geom.Rectangle(-3, -3, CELL_SIZE, CELL_SIZE),
          hitAreaCallback: Phaser.Geom.Rectangle.Contains,
          useHandCursor: true,
        });
      tile.on(Phaser.Input.Events.GAMEOBJECT_POINTER_DOWN, () => this.pressTile(index));
      this.tiles.push(tile);
      this.glows.push(this.add.circle(x, y, CELL_SIZE * 0.24, 0xffa94d).setVisible(false));
    });
    this.lastMark = this.add
      .rectangle(0, 0, CELL_SIZE - 6, CELL_SIZE - 6)
      .setRounded(14)
      .setStrokeStyle(6, 0xffffff);
  }

  /** 今の盤のとおりに、石と帯を並べ直す。 */
  private showBoard() {
    this.stones.forEach((stone) => stone?.destroy());
    this.stones = this.board.cells.map((cell, index) => {
      if (cell === null) return null;
      const { x, y } = cellCenter(index);
      return this.addCharacter(x, y, cell, STONE_SIZE);
    });
    this.lastMark.setVisible(false);
    this.showScore(countStones(this.board));
  }

  private showScore(count: Record<Stone, number>) {
    this.scoreTexts.sun.setText(String(count.sun));
    this.scoreTexts.drop.setText(String(count.drop));
    this.tweens.add({
      targets: this.sunRatio,
      value: count.sun / (count.sun + count.drop),
      duration: 200,
      onUpdate: () => this.drawScoreBar(),
      onComplete: () => this.drawScoreBar(),
    });
  }

  private drawScoreBar() {
    const { x, y, width, height } = SCORE_BAR;
    drawRatioBar(this.scoreBar, x, y, width, height, this.sunRatio.value);
  }

  /** 番になったほうを大きくはずませ、待っているほうを小さく薄くする。 */
  private showTurn(turn: Stone) {
    for (const stone of ['sun', 'drop'] as const) {
      const icon = this.turnIcons[stone];
      this.tweens.killTweensOf(icon);
      const isActive = stone === turn;
      icon.setAlpha(isActive ? 1 : 0.4).setDisplaySize(isActive ? 160 : 100, isActive ? 160 : 100).setY(210);
      if (isActive) this.bounce(icon);
    }
    this.turnText
      .setText(turn === 'sun' ? '◀ きみの ばん' : 'あいての ばん ▶')
      .setColor(turn === 'sun' ? '#ffc078' : '#91c5ff');
    this.hintText.setVisible(turn === 'sun' && this.history.length === 0);
  }

  // ---- 番の流れ ----

  private startSunTurn() {
    this.showTurn('sun');
    this.canPlay = true;
    this.updateUndoButton();
    for (const index of findMoves(this.board, 'sun')) {
      this.tiles[index].setFillStyle(OPEN_TILE_COLOR);
      const glow = this.glows[index].setVisible(true).setScale(1).setAlpha(0.9);
      this.tweens.add({ targets: glow, scale: 1.35, alpha: 0.45, duration: 600, yoyo: true, repeat: -1 });
    }
  }

  private pressTile(index: number) {
    if (this.canPlay && findFlips(this.board, index, 'sun').length > 0) {
      this.history.push(this.board);
      this.canPlay = false;
      this.hideOpenTiles();
      this.updateUndoButton();
      void this.playFrom(index, 'sun');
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
    if (turn === 'sun') {
      this.startSunTurn();
      return;
    }
    this.showTurn('drop');
    await this.wait(THINKING_TIME);
    void this.playFrom(chooseMove(this.board, 'drop', this.level), 'drop');
  }

  /** 石を置いて、はさんだ石を 1 つずつひっくり返す。 */
  private async animateMove(index: number, stone: Stone) {
    const flips = findFlips(this.board, index, stone);
    const count = countStones(this.board);
    this.board = placeStone(this.board, index, stone);

    const { x, y } = cellCenter(index);
    const placed = this.addCharacter(x, y, stone, STONE_SIZE);
    this.stones[index] = placed;
    this.tweens.add({ targets: placed, scale: { from: placed.scale * 1.5, to: placed.scale }, duration: 220, ease: 'Back.Out' });
    this.lastMark.setPosition(x, y).setVisible(true);
    count[stone] += 1;
    this.showScore(count);
    playTone(this, stone === 'sun' ? 523 : 392);
    await this.wait(450);

    for (const [order, flipped] of flips.entries()) {
      this.flipStone(flipped, stone);
      count[stone] += 1;
      count[opponentOf(stone)] -= 1;
      this.showScore(count);
      // ひっくり返すたびに、音が少しずつ高くなる。
      playTone(this, (stone === 'sun' ? 587 : 440) * 2 ** (Math.min(order, 12) / 12), 0.12);
      await this.wait(FLIP_INTERVAL);
    }
    await this.wait(350);
  }

  /** 横幅を 0 まで縮め、絵を取りかえて戻す。くるっと回ったように見える。 */
  private flipStone(index: number, to: Stone) {
    const stone = this.stones[index];
    if (!stone) return;
    const fullScale = stone.scaleY;
    this.children.bringToTop(stone);
    this.tweens.chain({
      targets: stone,
      tweens: [
        {
          scaleX: 0,
          scaleY: fullScale * 1.2,
          duration: 130,
          ease: 'Sine.In',
          onComplete: () => stone.setTexture(characterTexture(to)),
        },
        { scaleX: fullScale, scaleY: fullScale, duration: 200, ease: 'Back.Out' },
      ],
    });
  }

  private async showResting(resting: Stone) {
    const y = BOARD_TOP + BOARD_PIXELS / 2;
    const parts = [
      this.add.rectangle(CENTER_X, y, 600, 420, 0x16204a, 0.95).setRounded(36).setStrokeStyle(8, STONE_COLORS[resting]),
      this.add.image(CENTER_X, y - 85, characterTexture(resting, 'sleep')).setDisplaySize(190, 190),
      addText(this, CENTER_X + 130, y - 150, 'ぐう', 40, { color: '#b8c4f0' }).setOrigin(0.5),
      addText(this, CENTER_X, y + 65, `${resting === 'sun' ? 'きみ' : 'あいて'}は おやすみ`, 56, { fontStyle: 'bold' }).setOrigin(0.5),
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
    this.tiles.forEach((tile) => tile.setAngle(0));
    this.board = previous;
    this.showBoard();
    playTone(this, 494, 0.12);
    playTone(this, 370, 0.15, 0.1);
    this.startSunTurn();
  }

  private updateUndoButton() {
    const alpha = this.history.length > 0 && !this.isOver ? 1 : 0.35;
    this.undoButton.setAlpha(alpha);
    this.undoLabel.setAlpha(alpha);
  }

  private hideOpenTiles() {
    this.tiles.forEach((tile) => tile.setFillStyle(TILE_COLOR));
    this.glows.forEach((glow) => {
      this.tweens.killTweensOf(glow);
      glow.setVisible(false);
    });
  }

  /** 置けないマスを押したとき。しかられた感じにならないよう、小さく揺らすだけにする。 */
  private wobble(index: number) {
    // 石の大きさはひっくり返す動きが使うので、ここでは傾きだけを動かす。
    const tile = this.tiles[index];
    if (tile.angle !== 0) return;
    const targets = [tile, this.stones[index]].filter((target) => target !== null);
    this.tweens.add({
      targets,
      angle: { from: -5, to: 5 },
      duration: 80,
      yoyo: true,
      repeat: 1,
      onComplete: () => targets.forEach((target) => target.setAngle(0)),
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
      sun: ['やったね！', 'きみの かち'],
      drop: ['たのしかったね！', 'しずくの かち'],
      draw: ['すごい！', 'おなじ かず'],
    }[winner ?? 'draw'];
    addText(this, CENTER_X, 170, title, 80, { fontStyle: 'bold', color: '#ffe066' }).setOrigin(0.5);
    addText(this, CENTER_X, 275, message, 46, { fontStyle: 'bold' }).setOrigin(0.5);

    // 負けても、ふたりとも笑って並ぶ。勝ったほうは少し大きくする。
    this.bounce(this.addCharacter(220, 450, 'sun', winner === 'drop' ? 190 : 240));
    this.bounce(this.addCharacter(500, 450, 'drop', winner === 'sun' ? 190 : 240), 250);

    drawRatioBar(this.add.graphics(), 60, 610, 600, 76, count.sun / (count.sun + count.drop));
    const style = { fontStyle: 'bold', stroke: '#16204a', strokeThickness: 8 };
    addText(this, 85, 648, String(count.sun), 54, style).setOrigin(0, 0.5);
    addText(this, 635, 648, String(count.drop), 54, style).setOrigin(1, 0.5);

    const addChoice = (y: number, height: number, label: string, fontSize: number, onClick: () => void, colors: number[] = []) => {
      addButton(this, CENTER_X, y, 520, height, onClick, ...colors);
      addText(this, CENTER_X, y, label, fontSize, { fontStyle: 'bold' }).setOrigin(0.5);
    };
    addChoice(810, 150, 'もういっかい', 60, () => this.startMatch(), [0xd9480f, 0xa33409]);
    addChoice(970, 110, 'つよさを かえる', 42, () => this.showLevelSelect());
    addChoice(1110, 110, 'ほかの ゲーム', 42, () => this.scene.start(MENU_KEY));

    const melody = winner === 'drop' ? [523, 587, 659] : [523, 659, 784, 1047];
    melody.forEach((frequency, i) => playTone(this, frequency, 0.3, i * 0.15));
    if (winner === 'sun') this.dropConfetti();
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

  private addCharacter(x: number, y: number, stone: Stone, size: number): Image {
    return this.add.image(x, y, characterTexture(stone)).setDisplaySize(size, size);
  }

  private bounce(target: Image, delay = 0) {
    this.tweens.add({ targets: target, y: target.y - 14, duration: 420, delay, ease: 'Sine.Out', yoyo: true, repeat: -1 });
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

function cellCenter(index: number) {
  return {
    x: BOARD_LEFT + ((index % BOARD_SIZE) + 0.5) * CELL_SIZE,
    y: BOARD_TOP + (Math.floor(index / BOARD_SIZE) + 0.5) * CELL_SIZE,
  };
}

/** 2 色の帯。左がおひさま、右がしずく。長いほうが多い。 */
function drawRatioBar(g: Phaser.GameObjects.Graphics, x: number, y: number, width: number, height: number, sunRatio: number) {
  const radius = height / 2;
  const sunWidth = width * sunRatio;
  g.clear();
  g.fillStyle(sunRatio >= 1 ? STONE_COLORS.sun : STONE_COLORS.drop).fillRoundedRect(x, y, width, height, radius);
  if (sunWidth > radius && sunRatio < 1) {
    g.fillStyle(STONE_COLORS.sun).fillRoundedRect(x, y, sunWidth, height, { tl: radius, bl: radius, tr: 0, br: 0 });
    g.fillStyle(0xffffff).fillRect(x + sunWidth - 3, y, 6, height);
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

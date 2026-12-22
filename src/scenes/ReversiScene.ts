import Phaser from 'phaser';
import { addButton, addText, GAME_HEIGHT, GAME_WIDTH, MENU_KEY, prefersReducedMotion } from '../common';
import { showMenuBackground } from '../menuBackground';
import { addAnimal, addCrown } from '../reversi/animals';
import { addBoardFrame } from '../reversi/boardFrame';
import { addCornerMark, celebrateCorner, noticeCorner } from '../reversi/cornerEffect';
import { chooseMove } from '../reversi/cpu';
import {
  ACTIVE_EDGE,
  addOutlinedText,
  addPlateButton,
  INDIGO,
  INK,
  PAPER,
  PLATES,
  VERMILION,
  WOOD_EDGE,
} from '../reversi/japaneseStyle';
import { type Opponent, OPPONENTS } from '../reversi/opponents';
import { addOpponentSelect } from '../reversi/opponentSelect';
import { loadBeaten, recordWin } from '../reversi/progress';
import { showRoomBackground } from '../reversi/roomBackground';
import {
  type Board,
  BOARD_SIZE,
  countStones,
  createBoard,
  findFlips,
  findMoves,
  findNextTurn,
  findWinner,
  isCorner,
  opponentOf,
  placeStone,
  type Stone,
} from '../reversi/rules';
import { addStone, flipStone, prepareFlip } from '../reversi/stone';
import { isMuted, playTone, toggleMute } from '../sound';

const CENTER_X = GAME_WIDTH / 2;
// 幅の狭いスマホでも指で押せるように、盤は木の枠を入れて画面の幅いっぱいにする。
const CELL_SIZE = Math.floor(672 / BOARD_SIZE);
const BOARD_PIXELS = CELL_SIZE * BOARD_SIZE;
const BOARD_LEFT = (GAME_WIDTH - BOARD_PIXELS) / 2;
const BOARD_TOP = 408;
/** 木の枠の外側の 1 辺 */
const FRAME_SIZE = 716;
const BOARD_CENTER_Y = BOARD_TOP + BOARD_PIXELS / 2;
const FRAME_AREA = new Phaser.Geom.Rectangle(CENTER_X - FRAME_SIZE / 2, BOARD_CENTER_Y - FRAME_SIZE / 2, FRAME_SIZE, FRAME_SIZE);
const STONE_SIZE = Math.round(CELL_SIZE * 0.82);
/** マス目の黒い線の太さ */
const LINE_WIDTH = 3;

const TURN_Y = 204;
const SCORE_BAR = { x: 40, y: 304, width: 640, height: 60 };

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
/** 多さの帯の色 */
const STONE_COLORS: Record<Stone, number> = { black: 0x141414, white: 0xfafafa };

// 待ち時間（ミリ秒）
const FLIP_INTERVAL = 260;
const THINKING_TIME = 1000;
const RESTING_TIME = 2200;

type Image = Phaser.GameObjects.Image;

/** リバーシ。遊ぶ人（黒）が先に打ち、コンピューター（白）と石をはさみ合う。 */
export class ReversiScene extends Phaser.Scene {
  static readonly KEY = 'reversi';

  private opponent: Opponent = OPPONENTS[0];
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
  private openDots: Phaser.GameObjects.Arc[] = [];
  /** 最後に置いた石に付ける、小さな赤い点 */
  private lastMark!: Phaser.GameObjects.Arc;
  private turnIcons!: Record<Stone, { tile: Phaser.GameObjects.Rectangle; face: Image }>;
  private turnText!: Phaser.GameObjects.Text;
  private hintText!: Phaser.GameObjects.Text;
  private scoreBar!: Phaser.GameObjects.Graphics;
  private scoreTexts!: Record<Stone, Phaser.GameObjects.Text>;
  /** 帯のうち、黒の割合（0〜1） */
  private blackRatio = { value: 0.5 };
  /** 角の石に付けた金色の印。マスの番号ごとに持つ。 */
  private cornerMarks = new Map<number, Phaser.GameObjects.Container>();
  /** 「おやすみ」の知らせや角の演出など、しばらくすると消えるもの */
  private temporaryParts: Phaser.GameObjects.GameObject[] = [];
  /** 今の画面の後ろに出している背景を片付ける関数 */
  private hideBackground: (() => void) | null = null;
  private undoButton!: Phaser.GameObjects.Container;

  constructor() {
    super(ReversiScene.KEY);
  }

  preload() {
    prepareFlip(this, STONE_SIZE);
  }

  create() {
    // 手のひらが画面に触れていても、別の指で押せるようにする（マウス 1 つと、指 3 本）。
    this.input.addPointer(Math.max(0, 4 - this.input.manager.pointersTotal));
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.clearBackground());
    this.showOpponentSelect();
  }

  // ---- 相手を選ぶ画面 ----

  private showOpponentSelect() {
    this.clearScreen();
    this.hideBackground = showMenuBackground();
    this.addTopButtons(() => this.scene.start(MENU_KEY));
    addOpponentSelect(this, loadBeaten(), (opponent) => {
      this.opponent = opponent;
      this.startMatch();
    });
  }

  // ---- 対戦の画面 ----

  private startMatch() {
    this.clearScreen();
    this.hideBackground = showRoomBackground();
    this.board = createBoard();
    this.history = [];
    this.isOver = false;

    this.addPlateTopButtons();
    this.createTurnPanel();
    this.createScoreBar();
    this.createBoardView();
    this.undoButton = addPlateButton(this, {
      x: CENTER_X,
      y: 1202,
      width: 420,
      height: 108,
      colors: PLATES.blue,
      content: { text: 'もどす', fontSize: 50 },
      onClick: () => this.undo(),
    });

    this.showBoard();
    this.startBlackTurn();
  }

  private createTurnPanel() {
    this.turnIcons = {
      black: { tile: this.addTile(100, TURN_Y, 140), face: addStone(this, 100, TURN_Y, 'black', 100) },
      white: {
        tile: this.addTile(GAME_WIDTH - 100, TURN_Y, 140),
        face: addAnimal(this, GAME_WIDTH - 100, TURN_Y, this.opponent.animal, 116),
      },
    };
    // 相手の石が白だと分かるように、顔のわきに小さく添える。
    addStone(this, GAME_WIDTH - 156, TURN_Y + 52, 'white', 44);
    this.turnText = addOutlinedText(this, CENTER_X, 186, '', 42, INK);
    this.hintText = addOutlinedText(this, CENTER_X, 252, 'ひかる ところを おしてね', 28, INDIGO);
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
    addBoardFrame(this, CENTER_X, BOARD_CENTER_Y, BOARD_PIXELS, FRAME_SIZE);
    // 黒い板の上に緑のマスをすき間をあけて並べ、すき間を黒い線に見せる。
    const boardSize = BOARD_PIXELS + LINE_WIDTH + 5;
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
      return addStone(this, x, y, cell, STONE_SIZE);
    });
    this.cornerMarks.forEach((mark) => mark.destroy());
    this.cornerMarks.clear();
    this.board.cells.forEach((cell, index) => {
      if (cell !== null && isCorner(this.board, index)) this.markCorner(index);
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

  /** 番になったほうを朱色の枠で囲んではずませ、待っているほうを小さくする。 */
  private showTurn(turn: Stone) {
    for (const stone of ['black', 'white'] as const) {
      const { tile, face } = this.turnIcons[stone];
      const isActive = stone === turn;
      this.tweens.killTweensOf(face);
      face.setY(TURN_Y).setScale(isActive ? 1 : 0.7);
      tile.setStrokeStyle(isActive ? 10 : 6, isActive ? ACTIVE_EDGE : WOOD_EDGE);
      if (isActive) this.bounce(face);
    }
    this.turnText
      .setText(turn === 'black' ? '◀ きみの ばん' : 'あいての ばん ▶')
      .setColor(turn === 'black' ? VERMILION : INDIGO);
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
    void this.playFrom(chooseMove(this.board, 'white', this.opponent.level), 'white');
  }

  /** 石を置いて、はさんだ石を 1 つずつひっくり返す。 */
  private async animateMove(index: number, stone: Stone) {
    const flips = findFlips(this.board, index, stone);
    const count = countStones(this.board);
    this.board = placeStone(this.board, index, stone);

    const { x, y } = cellCenter(index);
    const placed = addStone(this, x, y, stone, STONE_SIZE);
    this.stones[index] = placed;
    count[stone] += 1;
    this.showScore(count);
    if (isCorner(this.board, index)) {
      await this.landOnCorner(index, stone, placed);
    } else {
      this.tweens.add({ targets: placed, scale: { from: 1.5, to: 1 }, duration: 220, ease: 'Back.Out' });
      this.showLastMark(index);
      playTone(this, stone === 'black' ? 523 : 392);
      await this.wait(450);
    }

    for (const [order, flipped] of flips.entries()) {
      const image = this.stones[flipped];
      if (image) {
        this.children.bringToTop(image);
        flipStone(this, image, stone, STONE_SIZE);
      }
      count[stone] += 1;
      count[opponentOf(stone)] -= 1;
      this.showScore(count);
      // ひっくり返すたびに、音が少しずつ高くなる。
      playTone(this, (stone === 'black' ? 587 : 440) * 2 ** (Math.min(order, 12) / 12), 0.12);
      await this.wait(FLIP_INTERVAL);
    }
    await this.wait(350);
  }

  /** 角に置いたとき。遊ぶ人なら石が高いところからどんと着地して、星がはじける。 */
  private async landOnCorner(index: number, stone: Stone, placed: Image) {
    const { x, y } = cellCenter(index);
    const isPlayer = stone === 'black';
    if (isPlayer && !prefersReducedMotion()) {
      this.tweens.add({ targets: placed, scale: { from: 2.6, to: 1 }, duration: 240, ease: 'Cubic.In' });
      await this.wait(240);
    } else {
      this.tweens.add({ targets: placed, scale: { from: 1.5, to: 1 }, duration: 220, ease: 'Back.Out' });
    }
    this.temporaryParts = isPlayer ? celebrateCorner(this, x, y, FRAME_AREA, index < BOARD_SIZE) : noticeCorner(this, x, y, FRAME_AREA);
    this.markCorner(index);
    this.showLastMark(index);
    await this.wait(isPlayer ? 950 : 700);
  }

  private markCorner(index: number) {
    const { x, y } = cellCenter(index);
    this.cornerMarks.set(index, addCornerMark(this, x, y, CELL_SIZE));
  }

  private showLastMark(index: number) {
    const { x, y } = cellCenter(index);
    this.children.bringToTop(this.lastMark.setPosition(x, y).setVisible(true));
  }

  private async showResting(resting: Stone) {
    const y = BOARD_CENTER_Y;
    this.temporaryParts = [
      this.add.rectangle(CENTER_X, y, 600, 420, PAPER, 0.97).setRounded(36).setStrokeStyle(8, WOOD_EDGE),
      this.addTile(CENTER_X, y - 85, 180),
      addStone(this, CENTER_X, y - 85, resting, 130),
      addText(this, CENTER_X + 150, y - 140, 'ぐう', 40, { color: INDIGO }).setOrigin(0.5),
      addText(this, CENTER_X, y + 65, `${resting === 'black' ? 'きみ' : 'あいて'}は おやすみ`, 56, { fontStyle: 'bold', color: INK }).setOrigin(0.5),
      addText(this, CENTER_X, y + 145, 'おける ところが ないよ', 34, { color: INK }).setOrigin(0.5),
    ];
    playTone(this, 440, 0.25);
    playTone(this, 330, 0.35, 0.25);
    await this.wait(RESTING_TIME);
    this.removeTemporaryParts();
  }

  private removeTemporaryParts() {
    this.temporaryParts.forEach((part) => part.destroy());
    this.temporaryParts = [];
  }

  /** 遊ぶ人が最後に打つ前まで戻す。相手が考えている間や、ひっくり返している途中でも戻せる。 */
  private undo() {
    if (this.isOver) return;
    const previous = this.history.pop();
    if (!previous) return;
    this.stopFlow();
    this.removeTemporaryParts();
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
    const targets = [tile, this.stones[index], this.cornerMarks.get(index)].filter((target) => target != null);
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
    const { name, animal, level } = this.opponent;
    if (winner === 'black') recordWin(level);
    const count = countStones(this.board);
    this.clearScreen();
    this.hideBackground = showRoomBackground();

    const [title, message] = {
      black: ['やったね！', 'きみの かち'],
      white: ['たのしかったね！', `${name}の かち`],
      draw: ['すごい！', 'おなじ かず'],
    }[winner ?? 'draw'];
    addOutlinedText(this, CENTER_X, 170, title, 80, VERMILION);
    addOutlinedText(this, CENTER_X, 275, message, 46, INK);

    // 盤と同じ緑の上に、自分の石と、相手の顔を並べる。勝ったほうは少し大きくする。
    this.add.rectangle(CENTER_X, 455, 560, 230, BOARD_COLOR).setRounded(28).setStrokeStyle(12, 0xcf9752);
    this.bounce(addStone(this, 190, 452, 'black', winner === 'white' ? 110 : 150));
    this.bounce(addAnimal(this, 530, 452, animal, winner === 'black' ? 140 : 190), 250);
    addStone(this, 456, 524, 'white', 48);
    if (winner === 'black') this.dropCrown();

    drawRatioBar(this.add.graphics(), 60, 610, 600, 76, count.black / (count.black + count.white));
    addText(this, 85, 648, String(count.black), 54, SCORE_STYLES.black).setOrigin(0, 0.5);
    addText(this, 635, 648, String(count.white), 54, SCORE_STYLES.white).setOrigin(1, 0.5);

    const addChoice = (y: number, height: number, text: string, fontSize: number, colors: typeof PLATES.red, onClick: () => void) =>
      addPlateButton(this, { x: CENTER_X, y, width: 520, height, colors, content: { text, fontSize }, onClick });
    addChoice(810, 144, 'もういっかい', 60, PLATES.red, () => this.startMatch());
    addChoice(970, 108, 'ほかの あいて', 42, PLATES.blue, () => this.showOpponentSelect());
    addChoice(1110, 108, 'ほかの ゲーム', 42, PLATES.green, () => this.scene.start(MENU_KEY));

    const melody = winner === 'white' ? [523, 587, 659] : [523, 659, 784, 1047];
    melody.forEach((frequency, i) => playTone(this, frequency, 0.3, i * 0.15));
    if (winner === 'black' && !prefersReducedMotion()) this.dropConfetti();
  }

  /** 勝ってもらった王冠が、上から降りてくる。 */
  private dropCrown() {
    const crown = addCrown(this, 352, 446, 150);
    if (prefersReducedMotion()) return;
    this.tweens.add({ targets: crown, y: { from: 40, to: 446 }, duration: 900, delay: 300, ease: 'Bounce.Out' });
    crown.setY(-100);
  }

  private dropConfetti() {
    for (let i = 0; i < 40; i++) {
      const color = Phaser.Utils.Array.GetRandom([0xd8432b, 0x2f659c, 0xe0a21a, 0x5c8a35, 0xe88aa5]);
      const paper = this.add.rectangle(Phaser.Math.Between(20, GAME_WIDTH - 20), -30, 16, 24, color).setAlpha(0);
      this.tweens.add({
        targets: paper,
        y: GAME_HEIGHT + 30,
        angle: Phaser.Math.Between(180, 720),
        delay: Phaser.Math.Between(0, 1200),
        duration: Phaser.Math.Between(1800, 3200),
        // 上下の端で急に切れて見えないように、端に近いほど薄くする。
        onUpdate: () => paper.setAlpha(Phaser.Math.Clamp(Math.min(paper.y, GAME_HEIGHT - paper.y) / 100, 0, 1)),
        onComplete: () => paper.destroy(),
      });
    }
  }

  // ---- 部品 ----

  /** 対戦画面の、木札の形の「やめる」と音のボタン */
  private addPlateTopButtons() {
    addPlateButton(this, {
      x: 120,
      y: 58,
      width: 190,
      height: 80,
      colors: PLATES.wood,
      content: { text: 'やめる', fontSize: 36 },
      onClick: () => this.showOpponentSelect(),
    });
    const icon = this.add.graphics();
    const draw = () => drawSpeaker(icon, isMuted(), 0x3d2616);
    draw();
    addPlateButton(this, {
      x: GAME_WIDTH - 85,
      y: 58,
      width: 120,
      height: 80,
      colors: PLATES.wood,
      content: icon,
      onClick: () => {
        toggleMute();
        draw();
        playTone(this, 660);
      },
    });
  }

  /** 相手選びの画面の「やめる」と音のボタン */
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

  /** 石や顔の下にしく、盤と同じ緑の四角。白い石もはっきり見える。 */
  private addTile(x: number, y: number, size: number) {
    return this.add.rectangle(x, y, size, size, BOARD_COLOR).setRounded(20).setStrokeStyle(6, WOOD_EDGE);
  }

  /** 今の場所を真ん中にして、上下にはずませる。 */
  private bounce(target: Image, delay = 0) {
    const y = { from: target.y + 7, to: target.y - 7 };
    this.tweens.add({ targets: target, y, duration: 420, delay, ease: 'Sine.Out', yoyo: true, repeat: -1 });
  }

  /** 画面のものをすべて消し、動いている流れも止める。 */
  private clearScreen() {
    this.stopFlow();
    this.canPlay = false;
    this.temporaryParts = [];
    this.cornerMarks.clear();
    this.clearBackground();
    [...this.children.list].forEach((child) => child.destroy());
  }

  private clearBackground() {
    this.hideBackground?.();
    this.hideBackground = null;
  }

  private stopFlow() {
    this.flowId += 1;
    this.tweens.killAll();
    this.cameras.main.resetFX(); // 盤の揺れを止める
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

/** 2 色の帯。左が黒、右が白。長いほうが多い。 */
function drawRatioBar(g: Phaser.GameObjects.Graphics, x: number, y: number, width: number, height: number, blackRatio: number) {
  const radius = height / 2;
  const blackWidth = width * blackRatio;
  g.clear();
  g.fillStyle(blackRatio >= 1 ? STONE_COLORS.black : STONE_COLORS.white).fillRoundedRect(x, y, width, height, radius);
  if (blackWidth > radius && blackRatio < 1) {
    g.fillStyle(STONE_COLORS.black).fillRoundedRect(x, y, blackWidth, height, { tl: radius, bl: radius, tr: 0, br: 0 });
  }
  g.lineStyle(6, WOOD_EDGE).strokeRoundedRect(x, y, width, height, radius);
}

/** 音のボタンの絵。消しているときは × を付ける。 */
function drawSpeaker(g: Phaser.GameObjects.Graphics, muted: boolean, color = 0xffffff) {
  g.clear();
  g.fillStyle(color).fillRect(-34, -10, 14, 20).fillTriangle(-30, 0, -6, -24, -6, 24);
  g.lineStyle(6, color);
  if (muted) {
    g.lineBetween(8, -12, 32, 12).lineBetween(32, -12, 8, 12);
    return;
  }
  g.beginPath().arc(-4, 0, 16, -0.8, 0.8).strokePath();
  g.beginPath().arc(-4, 0, 30, -0.8, 0.8).strokePath();
}

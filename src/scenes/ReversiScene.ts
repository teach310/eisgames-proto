import Phaser from 'phaser';
import { addText, GAME_HEIGHT, GAME_WIDTH, MENU_KEY, prefersReducedMotion } from '../common';
import { duckMusic, playMusic } from '../music/music';
import { addAnimal, addCrown, addKid } from '../reversi/animals';
import { addBoardFrame, BOARD_PIXELS, FRAME_SIZE, stoneSizeOf } from '../reversi/boardFrame';
import { addCornerMark, celebrateCorner, noticeCorner } from '../reversi/cornerEffect';
import { chooseMove } from '../reversi/cpu';
import { changeSceneBehindFusuma } from '../reversi/fusuma';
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
import { type Face, Match } from '../reversi/match';
import type { Opponent } from '../reversi/opponents';
import { addOpponentSelect } from '../reversi/opponentSelect';
import { finishReversiPictures } from '../reversi/prepare';
import { loadBeaten, recordWin } from '../reversi/progress';
import { QuitDialogScene } from '../reversi/quitDialog';
import { showRoomBackground } from '../reversi/roomBackground';
import {
  countStones,
  findFlips,
  findMoves,
  isCorner,
  opponentOf,
  type Stone,
} from '../reversi/rules';
import { boardSize, playerStone } from '../reversi/settings';
import { addStone, flipStone } from '../reversi/stone';
import { playTone } from '../sound';

const CENTER_X = GAME_WIDTH / 2;
const BOARD_LEFT = (GAME_WIDTH - BOARD_PIXELS) / 2;
const BOARD_TOP = 408;
const BOARD_CENTER_Y = BOARD_TOP + BOARD_PIXELS / 2;
const FRAME_AREA = new Phaser.Geom.Rectangle(CENTER_X - FRAME_SIZE / 2, BOARD_CENTER_Y - FRAME_SIZE / 2, FRAME_SIZE, FRAME_SIZE);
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
/** 相手が先に打つとき、始まってから打つまで。急に打って驚かせないように、長めに待つ。 */
const FIRST_THINKING_TIME = 2000;
const RESTING_TIME = 2200;
/** 二人で遊ぶとき、番の印が次の人のほうへ動く時間。この間は、前の人の連打で次の人の石が置かれないよう、受け付けない。 */
const TURN_PASSING_TIME = 300;
/** 相手選びと対戦の画面が入れ替わるときに、浮かび上がる時間 */
const FADE_TIME = 260;
/** 画面が入れ替わったあと、続けて押した指が次の画面のものを押さないように、受け付けない時間 */
const REST_INPUT_TIME = 400;

/** 終わりの画面での絵の大きさ。負けたほうだけ、少し小さくする。 */
const RESULT_FACE_SIZES = { normal: { stone: 150, animal: 190, kid: 205 }, behind: { stone: 110, animal: 140, kid: 165 } };

type Image = Phaser.GameObjects.Image;

/** リバーシ。コンピューターと、または二人で、交代で石をはさみ合う。黒が先に打つ。 */
export class ReversiScene extends Phaser.Scene {
  static readonly KEY = 'reversi';

  /** コンピューターの相手。二人で遊ぶときは null */
  private opponent: Opponent | null = null;
  private match = new Match(boardSize.load(), this.opponent, playerStone.load());
  /** 人が打てるときだけ true。演出中や、コンピューターの番は false */
  private canPlay = false;
  private isOver = false;
  private inputTimer = 0;
  /** 画面を作り直すたびに増える番号。古い画面の続きが、あとから動くのを防ぐ。 */
  private flowId = 0;

  // 「!」は、コンストラクタではなく startMatch() で必ず入れるという印。
  private tiles: Phaser.GameObjects.Rectangle[] = [];
  private stones: (Image | null)[] = [];
  private openDots: Phaser.GameObjects.Arc[] = [];
  /** 最後に置いた石に付ける、小さな赤い点 */
  private lastMark!: Phaser.GameObjects.Arc;
  private turnIcons!: Record<Stone, { tile: Phaser.GameObjects.Rectangle; face: Image }>;
  /** 二人で遊ぶとき、番の人の石のうしろで光る印。番が替わると、反対側へ動く。 */
  private turnGlow: Phaser.GameObjects.Rectangle | null = null;
  private turnText!: Phaser.GameObjects.Text;
  private hintText!: Phaser.GameObjects.Text;
  private scoreBar!: Phaser.GameObjects.Graphics;
  private scoreTexts!: Record<Stone, Phaser.GameObjects.Text>;
  /** 帯のうち、左の石の割合（0〜1） */
  private leftRatio = { value: 0.5 };
  /** 角の石に付けた金色の印。マスの番号ごとに持つ。 */
  private cornerMarks = new Map<number, Phaser.GameObjects.Container>();
  /** 「おやすみ」の知らせや角の演出など、しばらくすると消えるもの */
  private temporaryParts: Phaser.GameObjects.GameObject[] = [];
  private undoButton!: Phaser.GameObjects.Container;

  constructor() {
    super(ReversiScene.KEY);
  }

  preload() {
    finishReversiPictures(this);
  }

  create() {
    // 手のひらが画面に触れていても、別の指で押せるようにする（マウス 1 つと、指 3 本）。
    this.input.addPointer(Math.max(0, 4 - this.input.manager.pointersTotal));
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, showRoomBackground());
    if (!this.scene.get(QuitDialogScene.KEY)) this.scene.add(QuitDialogScene.KEY, QuitDialogScene);
    this.showOpponentSelect();
  }

  // ---- 相手を選ぶ画面 ----

  private showOpponentSelect() {
    this.clearScreen();
    playMusic(this, 'room');
    this.addQuitButton(() => this.returnToMenu());
    addOpponentSelect(this, loadBeaten(), (opponent) => {
      this.opponent = opponent;
      this.startMatch();
    });
  }

  private returnToMenu() {
    void changeSceneBehindFusuma(this, MENU_KEY, 'leave');
  }

  // ---- 対戦の画面 ----

  private startMatch() {
    this.clearScreen();
    playMusic(this, 'room');
    this.match = new Match(boardSize.load(), this.opponent, playerStone.load());
    this.isOver = false;

    this.addQuitButton(() => this.quitMatch());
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
    this.updateUndoButton();
    this.startTurn(FIRST_THINKING_TIME);
  }

  /** 対戦をやめて、相手選びに戻る。人が打ったあとなら、先に確かめる。待つ間は、対戦を丸ごと止める。 */
  private quitMatch() {
    if (!this.match.shouldAskBeforeQuit) {
      this.showOpponentSelect();
      return;
    }
    this.scene.launch(QuitDialogScene.KEY, {
      onContinue: () => this.scene.resume(),
      onQuit: () => {
        this.scene.resume();
        this.showOpponentSelect();
      },
    });
    this.scene.pause();
  }

  private createTurnPanel() {
    const { left, right } = this.match;
    this.turnGlow = this.match.showsTurnPassing
      ? this.add.rectangle(100, TURN_Y, 164, 164, 0xffc933).setRounded(30).setStrokeStyle(8, 0xffe37a)
      : null;
    const addIcon = (stone: Stone) => {
      const x = stone === left ? 100 : GAME_WIDTH - 100;
      const tile = this.addTile(x, TURN_Y, 140);
      return { tile, face: this.addFace(this.match.faceOf(stone), stone, x, TURN_Y, { stone: 100, animal: 116, kid: 130 }) };
    };
    this.turnIcons = { black: addIcon('black'), white: addIcon('white') };
    // コンピューターの石の色が分かるように、顔のわきに小さく添える。
    if (this.match.cpuOf(right)) addStone(this, GAME_WIDTH - 156, TURN_Y + 52, right, 44);
    this.turnText = addOutlinedText(this, CENTER_X, 186, '', 42, INK);
    this.hintText = addOutlinedText(this, CENTER_X, 252, 'ひかる ところを おしてね', 28, INDIGO);
  }

  private createScoreBar() {
    const { x, y, width, height } = SCORE_BAR;
    this.scoreBar = this.add.graphics();
    this.scoreTexts = this.addScoreTexts(x + 20, x + width - 20, y + height / 2, 42);
  }

  /** 帯の上の数字を置く。 */
  private addScoreTexts(left: number, right: number, y: number, fontSize: number) {
    const { left: leftStone } = this.match;
    const addScore = (stone: Stone) =>
      stone === leftStone
        ? addText(this, left, y, '', fontSize, SCORE_STYLES[stone]).setOrigin(0, 0.5)
        : addText(this, right, y, '', fontSize, SCORE_STYLES[stone]).setOrigin(1, 0.5);
    return { black: addScore('black'), white: addScore('white') };
  }

  private createBoardView() {
    const { cellSize } = this;
    addBoardFrame(this, CENTER_X, BOARD_CENTER_Y);
    // 黒い板の上に緑のマスをすき間をあけて並べ、すき間を黒い線に見せる。
    const boardSize = BOARD_PIXELS + LINE_WIDTH + 5;
    this.add.rectangle(CENTER_X, BOARD_CENTER_Y, boardSize, boardSize, LINE_COLOR);
    this.tiles = [];
    this.openDots = [];
    this.stones = [];
    this.board.cells.forEach((_, index) => {
      const { x, y } = this.cellCenter(index);
      const tile = this.add
        .rectangle(x, y, cellSize - LINE_WIDTH, cellSize - LINE_WIDTH, BOARD_COLOR)
        // 絵より少し広く、線の上まで反応させる。
        .setInteractive({
          hitArea: new Phaser.Geom.Rectangle(-LINE_WIDTH / 2, -LINE_WIDTH / 2, cellSize, cellSize),
          hitAreaCallback: Phaser.Geom.Rectangle.Contains,
          useHandCursor: true,
        });
      tile.on(Phaser.Input.Events.GAMEOBJECT_POINTER_DOWN, () => this.pressTile(index));
      this.tiles.push(tile);
      this.openDots.push(this.add.circle(x, y, cellSize * 0.11, OPEN_DOT_COLOR).setVisible(false));
    });
    // 盤の目印の点。8x8 のときだけ、端から 2 マス目の角に 4 つ置く。
    const dots = this.board.size === 8 ? [2, 6] : [];
    for (const col of dots) {
      for (const row of dots) this.add.circle(BOARD_LEFT + col * cellSize, BOARD_TOP + row * cellSize, 7, LINE_COLOR);
    }
    this.lastMark = this.add.circle(0, 0, cellSize * 0.08, 0xe03131);
  }

  /** 今の盤のとおりに、石と帯を並べ直す。 */
  private showBoard() {
    this.stones.forEach((stone) => stone?.destroy());
    this.stones = this.board.cells.map((cell, index) => {
      if (cell === null) return null;
      const { x, y } = this.cellCenter(index);
      return addStone(this, x, y, cell, stoneSizeOf(this.board.size));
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
      targets: this.leftRatio,
      value: count[this.match.left] / (count.black + count.white),
      duration: 200,
      onUpdate: () => this.drawScoreBar(),
      onComplete: () => this.drawScoreBar(),
    });
  }

  private drawScoreBar() {
    const { x, y, width, height } = SCORE_BAR;
    drawRatioBar(this.scoreBar, x, y, width, height, this.leftRatio.value, this.match.left);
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
    const isCpu = this.match.cpuOf(turn) !== null;
    this.turnText.setText(this.match.turnLabel(turn)).setColor(isCpu ? INDIGO : VERMILION);
    this.hintText.setVisible(!isCpu && !this.match.canUndo);
  }

  /** 光る印と番の文字を、番の人のほうへ動かす。動かすものがなければ false を返す。 */
  private passTurnGlow(turn: Stone) {
    const glow = this.turnGlow;
    if (!glow) return false;
    const x = this.turnIcons[turn].tile.x;
    this.turnText.setX(CENTER_X);
    if (glow.x === x) return false;
    playTone(this, turn === this.match.left ? 659 : 784, 0.12);
    if (prefersReducedMotion()) {
      glow.setX(x);
      return true;
    }
    this.tweens.add({ targets: glow, x, duration: TURN_PASSING_TIME, ease: 'Cubic.InOut' });
    this.tweens.add({ targets: this.turnText, x: { from: GAME_WIDTH - x, to: CENTER_X }, duration: TURN_PASSING_TIME, ease: 'Cubic.Out' });
    return true;
  }

  // ---- 番の流れ ----

  /** 今の番を始める。thinkingTime は、コンピューターが打つまでの時間 */
  private startTurn(thinkingTime = THINKING_TIME) {
    const { turn } = this.match;
    if (turn === null) return;
    this.showTurn(turn);
    const cpu = this.match.cpuOf(turn);
    if (cpu) void this.playCpuTurn(turn, cpu, thinkingTime);
    else void this.startPlayerTurn(turn);
  }

  private async startPlayerTurn(stone: Stone) {
    this.updateUndoButton();
    if (this.passTurnGlow(stone)) await this.wait(TURN_PASSING_TIME);
    this.canPlay = true;
    for (const index of findMoves(this.board, stone)) {
      this.tiles[index].setFillStyle(OPEN_TILE_COLOR);
      const dot = this.openDots[index].setVisible(true).setAlpha(1);
      this.tweens.add({ targets: dot, alpha: 0.4, duration: 700, yoyo: true, repeat: -1 });
    }
  }

  private pressTile(index: number) {
    const { turn } = this.match;
    if (this.canPlay && turn && findFlips(this.board, index, turn).length > 0) {
      this.canPlay = false;
      this.hideOpenTiles();
      void this.playFrom(index, turn);
      return;
    }
    this.wobble(index);
  }

  /** 石を 1 つ置き、おやすみがあれば知らせて、次の番を始める。 */
  private async playFrom(index: number, stone: Stone) {
    await this.animateMove(index, stone);
    const { turn, resting } = this.match;
    if (turn === null) {
      this.isOver = true;
      this.updateUndoButton();
      await this.wait(1200);
      this.showResult();
      return;
    }
    if (resting) await this.showResting(resting);
    this.startTurn();
  }

  private async playCpuTurn(stone: Stone, { level }: Opponent, thinkingTime: number) {
    await this.wait(thinkingTime);
    void this.playFrom(chooseMove(this.board, stone, level), stone);
  }

  /** 石を置いて、はさんだ石を 1 つずつひっくり返す。 */
  private async animateMove(index: number, stone: Stone) {
    const flips = findFlips(this.board, index, stone);
    const count = countStones(this.board);
    this.match.place(index);
    this.updateUndoButton();
    const isPlayer = this.match.cpuOf(stone) === null;

    const { x, y } = this.cellCenter(index);
    const placed = addStone(this, x, y, stone, stoneSizeOf(this.board.size));
    this.stones[index] = placed;
    count[stone] += 1;
    this.showScore(count);
    if (isCorner(this.board, index)) {
      await this.landOnCorner(index, stone, placed);
    } else {
      this.tweens.add({ targets: placed, scale: { from: 1.5, to: 1 }, duration: 220, ease: 'Back.Out' });
      this.showLastMark(index);
      playTone(this, isPlayer ? 523 : 392);
      await this.wait(450);
    }

    for (const [order, flipped] of flips.entries()) {
      const image = this.stones[flipped];
      if (image) {
        this.children.bringToTop(image);
        flipStone(this, image, stone, stoneSizeOf(this.board.size));
      }
      count[stone] += 1;
      count[opponentOf(stone)] -= 1;
      this.showScore(count);
      // ひっくり返すたびに、音が少しずつ高くなる。
      playTone(this, (isPlayer ? 587 : 440) * 2 ** (Math.min(order, 12) / 12), 0.12);
      await this.wait(FLIP_INTERVAL);
    }
    await this.wait(350);
  }

  /** 角に置いたとき。人が打ったなら石が高いところからどんと着地して、星がはじける。 */
  private async landOnCorner(index: number, stone: Stone, placed: Image) {
    const { x, y } = this.cellCenter(index);
    const isPlayer = this.match.cpuOf(stone) === null;
    if (isPlayer && !prefersReducedMotion()) {
      this.tweens.add({ targets: placed, scale: { from: 2.6, to: 1 }, duration: 240, ease: 'Cubic.In' });
      await this.wait(240);
    } else {
      this.tweens.add({ targets: placed, scale: { from: 1.5, to: 1 }, duration: 220, ease: 'Back.Out' });
    }
    duckMusic(isPlayer ? 1 : 0.5);
    this.temporaryParts = isPlayer ? celebrateCorner(this, x, y, FRAME_AREA, index < this.board.size) : noticeCorner(this, x, y, FRAME_AREA);
    this.markCorner(index);
    this.showLastMark(index);
    await this.wait(isPlayer ? 950 : 700);
  }

  private markCorner(index: number) {
    const { x, y } = this.cellCenter(index);
    this.cornerMarks.set(index, addCornerMark(this, x, y, this.cellSize));
  }

  private showLastMark(index: number) {
    const { x, y } = this.cellCenter(index);
    this.children.bringToTop(this.lastMark.setPosition(x, y).setVisible(true));
  }

  private async showResting(resting: Stone) {
    const y = BOARD_CENTER_Y;
    this.temporaryParts = [
      this.add.rectangle(CENTER_X, y, 600, 420, PAPER, 0.97).setRounded(36).setStrokeStyle(8, WOOD_EDGE),
      this.addTile(CENTER_X, y - 85, 180),
      addStone(this, CENTER_X, y - 85, resting, 130),
      addText(this, CENTER_X + 150, y - 140, 'ぐう', 40, { color: INDIGO }).setOrigin(0.5),
      addText(this, CENTER_X, y + 65, this.match.restingLabel(resting), 56, { fontStyle: 'bold', color: INK }).setOrigin(0.5),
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

  /** 人が最後に打つ前まで戻す。相手が考えている間や、ひっくり返している途中でも戻せる。 */
  private undo() {
    if (this.isOver || !this.match.undo()) return;
    this.stopFlow();
    this.canPlay = false;
    this.removeTemporaryParts();
    this.hideOpenTiles();
    this.tiles.forEach((tile, index) => tile.setX(this.cellCenter(index).x));
    this.showBoard();
    playTone(this, 494, 0.12);
    playTone(this, 370, 0.15, 0.1);
    this.startTurn();
  }

  private updateUndoButton() {
    const alpha = this.match.canUndo && !this.isOver ? 1 : 0.35;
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
    const { x } = this.cellCenter(index);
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
    const { result, left, right } = this.match;
    const { winner } = result;
    if (result.crown) recordWin(result.crown);
    const count = countStones(this.board);
    this.clearScreen();
    playMusic(this, 'room', true);

    addOutlinedText(this, CENTER_X, 170, result.title, 80, VERMILION);
    addOutlinedText(this, CENTER_X, 275, result.message, 46, INK);

    // 盤と同じ緑の上に、二人の絵を並べる。勝ったほうは少し大きくする。
    this.add.rectangle(CENTER_X, 455, 560, 230, BOARD_COLOR).setRounded(28).setStrokeStyle(12, 0xcf9752);
    [left, right].forEach((stone, order) => {
      const sizes = RESULT_FACE_SIZES[winner === opponentOf(stone) ? 'behind' : 'normal'];
      this.bounce(this.addFace(this.match.resultFaceOf(stone), stone, order === 0 ? 190 : 530, 452, sizes), order * 250);
    });
    if (this.match.cpuOf(right)) addStone(this, 456, 524, right, 48);
    if (result.crown) this.dropCrown();

    drawRatioBar(this.add.graphics(), 60, 610, 600, 76, count[left] / (count.black + count.white), left);
    const scoreTexts = this.addScoreTexts(85, 635, 648, 54);
    scoreTexts.black.setText(String(count.black));
    scoreTexts.white.setText(String(count.white));

    const addChoice = (y: number, height: number, text: string, fontSize: number, colors: typeof PLATES.red, onClick: () => void) =>
      addPlateButton(this, { x: CENTER_X, y, width: 520, height, colors, content: { text, fontSize }, onClick });
    addChoice(810, 144, 'もういっかい', 60, PLATES.red, () => this.startMatch());
    addChoice(970, 108, 'ほかの あいて', 42, PLATES.blue, () => this.showOpponentSelect());
    addChoice(1110, 108, 'ほかの ゲーム', 42, PLATES.green, () => this.returnToMenu());

    const melody = result.isCheerful ? [523, 659, 784, 1047] : [523, 587, 659];
    melody.forEach((frequency, i) => playTone(this, frequency, 0.3, i * 0.15));
    if (result.hasConfetti && !prefersReducedMotion()) this.dropConfetti();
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

  private get board() {
    return this.match.board;
  }

  private get cellSize() {
    return BOARD_PIXELS / this.board.size;
  }

  private cellCenter(index: number) {
    const { size } = this.board;
    return {
      x: BOARD_LEFT + ((index % size) + 0.5) * this.cellSize,
      y: BOARD_TOP + (Math.floor(index / size) + 0.5) * this.cellSize,
    };
  }

  /** 左上の、木札の形の「やめる」 */
  private addQuitButton(onClick: () => void) {
    addPlateButton(this, {
      x: 120,
      y: 58,
      width: 190,
      height: 80,
      colors: PLATES.wood,
      content: { text: 'やめる', fontSize: 36 },
      onClick,
    });
  }

  /** 石や顔の下にしく、盤と同じ緑の四角。白い石もはっきり見える。 */
  private addTile(x: number, y: number, size: number) {
    return this.add.rectangle(x, y, size, size, BOARD_COLOR).setRounded(20).setStrokeStyle(6, WOOD_EDGE);
  }

  /** 石を打つ人の絵を置く。 */
  private addFace(face: Face, stone: Stone, x: number, y: number, sizes: { stone: number; animal: number; kid: number }): Image {
    if (face === 'stone') return addStone(this, x, y, stone, sizes.stone);
    if (face === 'kid') return addKid(this, x, y, stone, sizes.kid);
    return addAnimal(this, x, y, face, sizes.animal);
  }

  /** 今の場所を真ん中にして、上下にはずませる。 */
  private bounce(target: Image, delay = 0) {
    const y = { from: target.y + 7, to: target.y - 7 };
    this.tweens.add({ targets: target, y, duration: 420, delay, ease: 'Sine.Out', yoyo: true, repeat: -1 });
  }

  /** 画面のものをすべて消し、動いている流れも止める。次の画面は、ふわっと浮かび上がる。 */
  private clearScreen() {
    this.stopFlow();
    this.canPlay = false;
    this.temporaryParts = [];
    this.cornerMarks.clear();
    [...this.children.list].forEach((child) => child.destroy());
    this.input.enabled = false;
    window.clearTimeout(this.inputTimer);
    this.inputTimer = window.setTimeout(() => (this.input.enabled = true), REST_INPUT_TIME);
    const { main } = this.cameras;
    this.tweens.add({ targets: main.setAlpha(0), alpha: 1, duration: FADE_TIME });
  }

  private stopFlow() {
    this.flowId += 1;
    this.tweens.killAll();
    this.cameras.main.resetFX().setAlpha(1); // 盤の揺れや、画面が浮かび上がる途中を終わらせる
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

/** 2 色の帯。左が leftStone の色で、長いほうが多い。 */
function drawRatioBar(
  g: Phaser.GameObjects.Graphics,
  x: number,
  y: number,
  width: number,
  height: number,
  leftRatio: number,
  leftStone: Stone,
) {
  const radius = height / 2;
  const leftWidth = width * leftRatio;
  const leftColor = STONE_COLORS[leftStone];
  g.clear();
  g.fillStyle(leftRatio >= 1 ? leftColor : STONE_COLORS[opponentOf(leftStone)]).fillRoundedRect(x, y, width, height, radius);
  if (leftWidth > radius && leftRatio < 1) {
    g.fillStyle(leftColor).fillRoundedRect(x, y, leftWidth, height, { tl: radius, bl: radius, tr: 0, br: 0 });
  }
  g.lineStyle(6, WOOD_EDGE).strokeRoundedRect(x, y, width, height, radius);
}

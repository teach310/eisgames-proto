import Phaser from 'phaser';
import { addText, GAME_HEIGHT, GAME_WIDTH, prefersReducedMotion } from '../common';
import { dimMusic } from '../music/music';
import { playTone } from '../sound';
import { addOutlinedText, addPlateButton, INK, PAPER, platePoints, PLATES, VERMILION, WOOD_EDGE } from './japaneseStyle';
import { addStone } from './stone';

// 対戦中に「やめる」を押したときの確認。うっかり触って、途中の盤が消えないようにする。
// 対戦の画面はシーンごと止めて、その上に重ねる。止めた時計や動きは、閉じると続きから進む。

const CENTER_X = GAME_WIDTH / 2;
/** うしろを暗くする色と濃さ */
const SHADE_COLOR = '#1c1008';
const SHADE_ALPHA = 0.5;
/** 開いてから、押したことを受け付けるまで（ミリ秒） */
const OPEN_WAIT = 300;
/** 「やめる」は、開いてから長めに待ち、連打が止まっていないと受け付けない（ミリ秒） */
const QUIT_WAIT = 800;
const QUIET_TIME = 500;

interface Choices {
  onContinue: () => void;
  onQuit: () => void;
}

export class QuitDialogScene extends Phaser.Scene {
  static readonly KEY = 'quit-dialog';

  private choices!: Choices;

  constructor() {
    super(QuitDialogScene.KEY);
  }

  init(choices: Choices) {
    this.choices = choices;
  }

  create() {
    const openedAt = performance.now();
    let pressedAt = -Infinity;
    let downAt = -Infinity;
    let isCalm = false;
    let isClosed = false;

    const close = (choose: () => void) => {
      if (isClosed || downAt - openedAt < OPEN_WAIT) return;
      isClosed = true;
      this.scene.stop();
      choose();
    };
    const resume = () => close(this.choices.onContinue);

    // ボタンより先に、押した時刻を覚える。
    this.input.on(Phaser.Input.Events.POINTER_DOWN, () => {
      downAt = performance.now();
      isCalm = downAt - openedAt >= QUIT_WAIT && downAt - pressedAt >= QUIET_TIME;
      pressedAt = downAt;
    });

    // 暗いところは「つづける」と同じ。
    const shade = this.add
      .rectangle(CENTER_X, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, Phaser.Display.Color.HexStringToColor(SHADE_COLOR).color, SHADE_ALPHA)
      .setInteractive();
    let isDownOnShade = false;
    shade.on(Phaser.Input.Events.GAMEOBJECT_POINTER_DOWN, () => (isDownOnShade = true));
    shade.on(Phaser.Input.Events.GAMEOBJECT_POINTER_UP, () => isDownOnShade && resume());

    const panel = this.add.graphics({ x: CENTER_X, y: 640 });
    panel.fillStyle(PAPER).fillPoints(platePoints(640, 740, 36), true);
    panel.lineStyle(10, WOOD_EDGE).strokePoints(platePoints(640, 740, 36), true, true);
    // 札の上を押しても、閉じないようにする。
    const blocker = this.add.zone(CENTER_X, 640, 640, 740).setInteractive();

    const title = addOutlinedText(this, CENTER_X, 364, 'やめる？', 76, VERMILION);
    const continueButton = addPlateButton(this, {
      x: CENTER_X,
      y: 590,
      width: 540,
      height: 290,
      colors: PLATES.red,
      content: [...this.drawBoardPicture(0, -44), addText(this, 0, 82, 'つづける', 68, { fontStyle: 'bold', color: INK }).setOrigin(0.5)],
      onClick: resume,
    });
    const quitButton = addPlateButton(this, {
      x: CENTER_X,
      y: 876,
      width: 340,
      height: 180,
      colors: PLATES.wood,
      content: [this.drawDoorPicture(-76, 0), addText(this, 52, 0, 'やめる', 44, { fontStyle: 'bold', color: INK }).setOrigin(0.5)],
      onClick: () => isCalm && close(this.choices.onQuit),
    });

    if (!prefersReducedMotion()) {
      const parts = [panel, blocker, title, continueButton, quitButton];
      this.tweens.add({ targets: parts, y: '+=24', duration: 0 });
      this.tweens.add({ targets: parts, y: '-=24', duration: 180, ease: 'Back.Out' });
    }

    // ゲームの画面の外側（余白）も暗くする。画面の大きさの枠を置き、その影で外側だけをぬる。
    const margin = document.createElement('div');
    margin.className = 'quit-shade';
    margin.style.boxShadow = `0 0 0 100vmax color-mix(in srgb, ${SHADE_COLOR} ${SHADE_ALPHA * 100}%, transparent)`;
    const fit = () => {
      const { left, top, width, height } = this.game.canvas.getBoundingClientRect();
      Object.assign(margin.style, { left: `${left}px`, top: `${top}px`, width: `${width}px`, height: `${height}px` });
    };
    fit();
    document.body.append(margin);
    this.scale.on(Phaser.Scale.Events.RESIZE, fit);
    // 余白を押したときも「つづける」
    let isDownOutside = false;
    const downOutside = (event: PointerEvent) => {
      if (event.target === this.game.canvas) return;
      downAt = performance.now();
      pressedAt = downAt;
      isDownOutside = true;
    };
    const upOutside = (event: PointerEvent) => {
      if (event.target !== this.game.canvas && isDownOutside) resume();
    };
    document.addEventListener('pointerdown', downOutside);
    document.addEventListener('pointerup', upOutside);

    dimMusic(true);
    playTone(this, 587, 0.12);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      margin.remove();
      this.scale.off(Phaser.Scale.Events.RESIZE, fit);
      document.removeEventListener('pointerdown', downOutside);
      document.removeEventListener('pointerup', upOutside);
      dimMusic(false);
    });
  }

  /** 石を並べた小さな盤の絵。「つづける」の目印。 */
  private drawBoardPicture(x: number, y: number): Phaser.GameObjects.GameObject[] {
    const cell = 38;
    const half = cell * 2;
    const board = this.add.graphics({ x, y });
    board.fillStyle(0x1f8a4c).fillRect(-half, -half, half * 2, half * 2);
    board.lineStyle(2, 0x0b1a10, 0.8);
    for (let i = -1; i <= 1; i++) board.lineBetween(i * cell, -half, i * cell, half).lineBetween(-half, i * cell, half, i * cell);
    board.lineStyle(8, WOOD_EDGE).strokeRect(-half - 3, -half - 3, half * 2 + 6, half * 2 + 6);
    const stones = ([[-1, -1], [0, 0], [0, -1], [-1, 0]] as const).map(([column, row]) =>
      addStone(this, x + (column + 0.5) * cell, y + (row + 0.5) * cell, column === row ? 'white' : 'black', 32),
    );
    return [board, ...stones];
  }

  /** 開いた扉から出ていく矢印の絵。「やめる」の目印。 */
  private drawDoorPicture(x: number, y: number) {
    const door = this.add.graphics({ x, y });
    // 戸口と、手前に開いた戸
    door.fillStyle(0x3d2616).fillRect(-46, -52, 56, 104);
    door.fillStyle(0xfff0a8).fillRect(-38, -44, 40, 96);
    door.fillStyle(0xb9782f).fillPoints([[-38, -44], [-12, -32], [-12, 64], [-38, 52]].map(([px, py]) => new Phaser.Math.Vector2(px, py)), true);
    door.fillStyle(0xfff0a8).fillCircle(-18, 14, 4);
    // 外へ向かう矢印
    door.fillStyle(0x2f659c).fillRect(-2, -9, 30, 18);
    door.fillTriangle(26, -24, 26, 24, 52, 0);
    return door;
  }
}

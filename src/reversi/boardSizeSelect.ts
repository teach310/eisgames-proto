import Phaser from 'phaser';
import { addText, GAME_WIDTH } from '../common';
import { playTone } from '../sound';
import { BOARD_SIZES, type BoardSize, loadBoardSize, saveBoardSize } from './boardSize';

const LABELS: Record<BoardSize, string> = { 6: 'ふつう', 8: 'おおきい' };
const WIDTH = 312;
const HEIGHT = 132;
const GAP = 16;
/** 小さな盤の絵の、1 マスの大きさ。どちらの盤も同じにして、広さの違いを見せる。 */
const CELL = 12;

/** 盤の大きさを選ぶボタンを、横に並べる。1 つが必ず選ばれている。y はボタンの真ん中。 */
export function addBoardSizeSelect(scene: Phaser.Scene, y: number) {
  const buttons = BOARD_SIZES.map((size, index) => {
    const x = GAME_WIDTH / 2 + (index - (BOARD_SIZES.length - 1) / 2) * (WIDTH + GAP);
    const panel = scene.add.graphics({ x, y });
    const picture = drawBoard(scene.add.graphics({ x: x - 92, y }), size);
    const label = addText(scene, x + 56, y, LABELS[size], 40, { fontStyle: 'bold', color: '#1c4f7c' }).setOrigin(0.5);
    const hitArea = scene.add.zone(x, y, WIDTH, HEIGHT).setInteractive({ useHandCursor: true });
    hitArea.on(Phaser.Input.Events.GAMEOBJECT_POINTER_DOWN, () => {
      saveBoardSize(size);
      playTone(scene, 587, 0.12);
      show();
    });
    return { size, panel, contents: [picture, label] };
  });

  const show = () => {
    const selected = loadBoardSize();
    for (const { size, panel, contents } of buttons) {
      const isSelected = size === selected;
      contents.forEach((content) => content.setAlpha(isSelected ? 1 : 0.55));
      drawPanel(panel, isSelected);
    }
  };
  show();
}

/** ボタンの地。選んでいるほうは、白い地と太い青の縁に、チェックの印を付ける。 */
function drawPanel(g: Phaser.GameObjects.Graphics, isSelected: boolean) {
  const left = -WIDTH / 2;
  const top = -HEIGHT / 2;
  g.clear();
  g.fillStyle(0xffffff, isSelected ? 1 : 0.4).fillRoundedRect(left, top, WIDTH, HEIGHT, 30);
  g.lineStyle(isSelected ? 8 : 4, isSelected ? 0x1c6fb8 : 0xffffff, isSelected ? 1 : 0.8);
  g.strokeRoundedRect(left, top, WIDTH, HEIGHT, 30);
  if (!isSelected) return;
  const x = WIDTH / 2 - 14;
  const y = top + 14;
  g.fillStyle(0x1c6fb8).fillCircle(x, y, 23);
  g.lineStyle(7, 0xffffff).beginPath().moveTo(x - 10, y).lineTo(x - 3, y + 8).lineTo(x + 11, y - 8).strokePath();
}

/** 真ん中に 4 つ石を置いた、小さな盤の絵 */
function drawBoard(g: Phaser.GameObjects.Graphics, size: number) {
  const half = (size * CELL) / 2;
  g.fillStyle(0x1f8a4c).fillRect(-half, -half, half * 2, half * 2);
  g.lineStyle(1.5, 0x0b1a10, 0.8);
  for (let i = 1; i < size; i++) {
    const line = i * CELL - half;
    g.lineBetween(line, -half, line, half).lineBetween(-half, line, half, line);
  }
  g.lineStyle(4, 0x8a5a2b).strokeRect(-half - 1, -half - 1, half * 2 + 2, half * 2 + 2);
  for (const [column, row] of [[-1, -1], [0, 0], [0, -1], [-1, 0]]) {
    g.fillStyle(column === row ? 0xffffff : 0x141414).fillCircle((column + 0.5) * CELL, (row + 0.5) * CELL, 4.6);
  }
  return g;
}

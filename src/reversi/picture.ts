import type Phaser from 'phaser';
import { PICTURE_HEIGHT, PICTURE_WIDTH } from '../common';

const CELL = 100;
/** b = 黒、w = 白、. = 空き */
const ROWS = ['..w..', '.bwb.', '.wbbw', '..w..'];

/** 選ぶ画面のボタンに出す絵。緑の盤に、白と黒の石が並んでいる。 */
export function drawReversiPicture(g: Phaser.GameObjects.Graphics) {
  g.fillStyle(0x23995a).fillRect(0, 0, PICTURE_WIDTH, PICTURE_HEIGHT);
  g.lineStyle(5, 0x0b1a10);
  for (let x = CELL; x < PICTURE_WIDTH; x += CELL) g.lineBetween(x, 0, x, PICTURE_HEIGHT);
  for (let y = CELL; y < PICTURE_HEIGHT; y += CELL) g.lineBetween(0, y, PICTURE_WIDTH, y);

  ROWS.forEach((row, rowIndex) => {
    [...row].forEach((stone, colIndex) => {
      if (stone === '.') return;
      const x = (colIndex + 0.5) * CELL;
      const y = (rowIndex + 0.5) * CELL;
      const isBlack = stone === 'b';
      g.fillStyle(0x000000, 0.3).fillCircle(x + 3, y + 7, 40); // 影
      g.fillStyle(isBlack ? 0x141414 : 0xfafafa).fillCircle(x, y, 40);
      g.lineStyle(3, isBlack ? 0x4a4a4a : 0xb4b4b4).strokeCircle(x, y, 40);
    });
  });
}

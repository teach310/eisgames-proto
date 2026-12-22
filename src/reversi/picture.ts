import type Phaser from 'phaser';
import { PICTURE_HEIGHT, PICTURE_WIDTH } from '../common';
import { addStone } from './stone';

const CELL = 100;
/** b = 黒、w = 白、. = 空き */
const ROWS = ['..w..', '.bwb.', '.wbbw', '..w..'];
const STONE_SIZE = 80;

/** 選ぶ画面のボタンに出す絵。緑の盤に、白と黒の石が並んでいる。 */
export function createReversiPicture(scene: Phaser.Scene): Phaser.GameObjects.GameObject[] {
  const board = scene.add.graphics();
  board.fillStyle(0x23995a).fillRect(0, 0, PICTURE_WIDTH, PICTURE_HEIGHT);
  board.lineStyle(5, 0x0b1a10);
  for (let x = CELL; x < PICTURE_WIDTH; x += CELL) board.lineBetween(x, 0, x, PICTURE_HEIGHT);
  for (let y = CELL; y < PICTURE_HEIGHT; y += CELL) board.lineBetween(0, y, PICTURE_WIDTH, y);

  const stones = ROWS.flatMap((row, rowIndex) =>
    [...row].flatMap((char, colIndex) => {
      if (char === '.') return [];
      const x = (colIndex + 0.5) * CELL;
      const y = (rowIndex + 0.5) * CELL;
      // ボタンは大きく出ることもあるので、2 倍で描いて縮め、ぼやけないようにする。
      return addStone(scene, x, y, char === 'b' ? 'black' : 'white', STONE_SIZE * 2).setScale(0.5);
    }),
  );
  return [board, ...stones];
}

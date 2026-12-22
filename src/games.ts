import type Phaser from 'phaser';
import { drawReversiPicture } from './reversi/picture';
import { ReversiScene } from './scenes/ReversiScene';

export interface GameEntry {
  /** シーンのキー。scene.start(キー) で始めるときの名前 */
  key: string;
  title: string;
  /** ボタンの絵を描く。左上が (0, 0) で、大きさは common.ts の PICTURE_WIDTH x PICTURE_HEIGHT */
  drawPicture: (g: Phaser.GameObjects.Graphics) => void;
  scene: new () => Phaser.Scene;
}

/** ゲームの一覧。1 本足すときは、ここに 1 行足す。 */
export const games: GameEntry[] = [
  { key: ReversiScene.KEY, title: 'リバーシ', drawPicture: drawReversiPicture, scene: ReversiScene },
];

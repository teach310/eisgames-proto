import type Phaser from 'phaser';
import { createReversiPicture } from './reversi/picture';
import { ReversiScene } from './scenes/ReversiScene';

export interface GameEntry {
  /** シーンのキー。scene.start(キー) で始めるときの名前 */
  key: string;
  title: string;
  /** ボタンの絵を作る。左上が (0, 0) で、大きさは common.ts の PICTURE_WIDTH x PICTURE_HEIGHT */
  createPicture: (scene: Phaser.Scene) => Phaser.GameObjects.GameObject[];
  scene: new () => Phaser.Scene;
}

/** ゲームの一覧。1 本足すときは、ここに 1 行足す。 */
export const games: GameEntry[] = [
  { key: ReversiScene.KEY, title: 'リバーシ', createPicture: createReversiPicture, scene: ReversiScene },
];

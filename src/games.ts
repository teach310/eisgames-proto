import type Phaser from 'phaser';
import { ReversiScene } from './scenes/ReversiScene';

interface GameEntry {
  /** シーンのキー。scene.start(キー) で始めるときの名前 */
  key: string;
  title: string;
  description: string;
  scene: new () => Phaser.Scene;
}

/** ゲームの一覧。1 本足すときは、ここに 1 行足す。 */
export const games: GameEntry[] = [
  { key: ReversiScene.KEY, title: 'リバーシ', description: 'はさんで くるっと ひっくりかえそう', scene: ReversiScene },
];

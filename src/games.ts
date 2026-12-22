import type Phaser from 'phaser';
import { CatchScene } from './scenes/CatchScene';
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
  { key: CatchScene.KEY, title: '落ちものキャッチ', description: '星を取って、爆弾をよけよう', scene: CatchScene },
  { key: ReversiScene.KEY, title: 'リバーシ', description: 'はさんで くるっと ひっくりかえそう', scene: ReversiScene },
];

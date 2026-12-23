import type Phaser from 'phaser';
import { createGattaiPicture } from './gattai/menuPicture';
import { changeSceneBehindSquish } from './gattai/squishCurtain';
import { changeSceneBehindLens } from './machigai/lensCurtain';
import { createMachigaiPicture } from './machigai/menuPicture';
import { changeSceneBehindFusuma } from './reversi/fusuma';
import { createReversiPicture } from './reversi/picture';
import { prepareReversiSlowly } from './reversi/prepare';
import { GattaiScene } from './scenes/GattaiScene';
import { MachigaiScene } from './scenes/MachigaiScene';
import { ReversiScene } from './scenes/ReversiScene';

export interface GameEntry {
  /** シーンのキー。scene.start(キー) で始めるときの名前 */
  key: string;
  title: string;
  /** ボタンの絵を作る。左上が (0, 0) で、大きさは common.ts の PICTURE_WIDTH x PICTURE_HEIGHT */
  createPicture: (scene: Phaser.Scene) => Phaser.GameObjects.GameObject[];
  scene: new () => Phaser.Scene;
  /** メニューからの切り替えに動きを付けるなら、ここで始める。なければ、すぐに切り替わる。 */
  enter?: (menu: Phaser.Scene) => void;
  /** メニューが出ている間に、先に用意しておくもの */
  prepare?: (menu: Phaser.Scene) => void;
}

/** ゲームの一覧。1 本足すときは、ここに 1 行足す。 */
export const games: GameEntry[] = [
  {
    key: ReversiScene.KEY,
    title: 'リバーシ',
    createPicture: createReversiPicture,
    scene: ReversiScene,
    enter: (menu) => void changeSceneBehindFusuma(menu, ReversiScene.KEY, 'enter'),
    prepare: prepareReversiSlowly,
  },
  {
    key: MachigaiScene.KEY,
    title: 'まちがいさがし',
    createPicture: createMachigaiPicture,
    scene: MachigaiScene,
    enter: (menu) => void changeSceneBehindLens(menu, MachigaiScene.KEY, 'enter'),
  },
  {
    key: GattaiScene.KEY,
    title: 'がったいモンスター',
    createPicture: createGattaiPicture,
    scene: GattaiScene,
    enter: (menu) => void changeSceneBehindSquish(menu, GattaiScene.KEY, 'enter'),
  },
];

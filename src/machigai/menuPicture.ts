import type Phaser from 'phaser';
import { PICTURE_HEIGHT, PICTURE_WIDTH } from '../common';
import { drawnTexture } from '../drawnTexture';
import { paintMenuPicture } from './icons';

/** 選ぶ画面のボタンに出す絵 */
export function createMachigaiPicture(scene: Phaser.Scene): Phaser.GameObjects.GameObject[] {
  const key = drawnTexture(scene, 'machigai-menu', PICTURE_WIDTH, PICTURE_HEIGHT, 1.5, paintMenuPicture);
  return [scene.add.image(0, 0, key).setOrigin(0).setDisplaySize(PICTURE_WIDTH, PICTURE_HEIGHT)];
}

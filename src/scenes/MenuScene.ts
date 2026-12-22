import Phaser from 'phaser';
import { addButton, addText, GAME_WIDTH, MENU_KEY } from '../common';
import { games } from '../games';

/** ゲームを選ぶ画面。games.ts の一覧を上から順に並べる。 */
export class MenuScene extends Phaser.Scene {
  constructor() {
    super(MENU_KEY);
  }

  create() {
    const centerX = GAME_WIDTH / 2;
    addText(this, centerX, 180, 'ミニゲーム集', 72, { fontStyle: 'bold' }).setOrigin(0.5);
    addText(this, centerX, 280, 'あそぶゲームを選んでください', 32, { color: '#b8c4f0' }).setOrigin(0.5);

    games.forEach((game, index) => {
      const y = 430 + index * 180;
      addButton(this, centerX, y, 600, 150, () => this.scene.start(game.key));
      addText(this, centerX, y - 25, game.title, 44, { fontStyle: 'bold' }).setOrigin(0.5);
      addText(this, centerX, y + 35, game.description, 28, { color: '#dbe3ff' }).setOrigin(0.5);
    });
  }
}

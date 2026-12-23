import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH } from './common';
import { games } from './games';
import { startPwa } from './pwa';
import { MenuScene } from './scenes/MenuScene';

// Phaser の本体。画面の大きさと、使うシーンをここで決める。
new Phaser.Game({
  type: Phaser.AUTO,
  // 背景の色は index.html の CSS で付ける。選ぶ画面で、後ろを流れる図形が透けて見えるようにするため。
  transparent: true,
  scale: {
    parent: 'game',
    // ゲームの中の座標は常に 720x1280。表示だけを、縦横比を保って画面に合わせる。
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
    width: GAME_WIDTH,
    height: GAME_HEIGHT,
  },
  // 先頭のシーンだけが自動で始まる。残りは scene.start(キー) で呼ばれるまで待つ。
  scene: [MenuScene, ...games.map((game) => game.scene)],
});

// html の menu は、タイトルとゲームを選ぶ画面が出ている間だけ付いている（src/menuBackground.ts）。
startPwa(() => document.documentElement.classList.contains('menu'));

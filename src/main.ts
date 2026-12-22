import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH } from './common';
import { games } from './games';
import { MenuScene } from './scenes/MenuScene';

// Phaser の本体。画面の大きさ、物理、使うシーンをここで決める。
new Phaser.Game({
  type: Phaser.AUTO,
  backgroundColor: '#16204a',
  scale: {
    parent: 'game',
    // ゲームの中の座標は常に 720x1280。表示だけを、縦横比を保って画面に合わせる。
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
    width: GAME_WIDTH,
    height: GAME_HEIGHT,
  },
  physics: {
    default: 'arcade',
    // true にすると、当たり判定の範囲が線で表示される。
    arcade: { debug: false },
  },
  // 先頭のシーンだけが自動で始まる。残りは scene.start(キー) で呼ばれるまで待つ。
  scene: [MenuScene, ...games.map((game) => game.scene)],
});

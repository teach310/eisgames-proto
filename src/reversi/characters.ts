import Phaser from 'phaser';
import type { Stone } from './rules';

// 石のキャラクター。オレンジのまわりがぎざぎざの「おひさま」と、青い上がとがった「しずく」。
// 色だけでなく形も変えて、どちらでも見分けられるようにする。

/** テクスチャの 1 辺の大きさ。置くときに setDisplaySize で縮める。 */
const SIZE = 200;

type Mood = 'smile' | 'sleep';

export function characterTexture(stone: Stone, mood: Mood = 'smile') {
  return `reversi-${stone}-${mood}`;
}

/** キャラクターのテクスチャを作る。テクスチャはゲーム全体で残るので、作るのは 1 回だけ。 */
export function createCharacterTextures(scene: Phaser.Scene) {
  if (scene.textures.exists(characterTexture('sun'))) return;
  for (const mood of ['smile', 'sleep'] as const) {
    const sun = scene.make.graphics();
    drawSunBody(sun);
    drawFace(sun, 100, mood, 0x5c2e00, 0xff6b4a);
    sun.generateTexture(characterTexture('sun', mood), SIZE, SIZE).destroy();

    const drop = scene.make.graphics();
    drawDropBody(drop);
    drawFace(drop, 122, mood, 0x0b1f4d, 0xff9ec4);
    drop.generateTexture(characterTexture('drop', mood), SIZE, SIZE).destroy();
  }
}

function drawSunBody(g: Phaser.GameObjects.Graphics) {
  // 外側と内側の点を交互につないで、12 本の光にする。白い縁、本体の順に重ねる。
  const rays = (outer: number, inner: number) =>
    Array.from({ length: 24 }, (_, i) => {
      const radius = i % 2 === 0 ? outer : inner;
      const angle = (i * Math.PI) / 12;
      return new Phaser.Math.Vector2(100 + radius * Math.cos(angle), 100 + radius * Math.sin(angle));
    });
  g.fillStyle(0xffffff).fillPoints(rays(98, 78), true);
  g.fillStyle(0xf26a0a).fillPoints(rays(88, 68), true);
  g.fillStyle(0xffb52e).fillCircle(100, 100, 64);
}

function drawDropBody(g: Phaser.GameObjects.Graphics) {
  // 下は丸く、上は 1 点にすぼまる形。丸に接する線を上の点まで引く。
  const drop = (tipY: number, radius: number) => {
    const centerY = 122;
    const tangent = Math.acos(radius / (centerY - tipY));
    const points = [new Phaser.Math.Vector2(100, tipY)];
    for (let i = 0; i <= 48; i++) {
      const angle = -Math.PI / 2 + tangent + (i / 48) * (Math.PI * 2 - tangent * 2);
      points.push(new Phaser.Math.Vector2(100 + radius * Math.cos(angle), centerY + radius * Math.sin(angle)));
    }
    return points;
  };
  g.fillStyle(0xffffff).fillPoints(drop(2, 76), true);
  g.fillStyle(0x1f5fd6).fillPoints(drop(18, 67), true);
  g.fillStyle(0x6fb6ff).fillEllipse(68, 88, 16, 26);
}

function drawFace(g: Phaser.GameObjects.Graphics, y: number, mood: Mood, lineColor: number, cheekColor: number) {
  g.fillStyle(cheekColor, 0.75).fillEllipse(58, y + 18, 22, 14).fillEllipse(142, y + 18, 22, 14);
  // 暗い色の上でも見えるように、目と口の下に白をしく。
  if (mood === 'smile') {
    for (const x of [76, 124]) {
      g.fillStyle(0xffffff).fillEllipse(x, y - 4, 26, 32);
      g.fillStyle(lineColor).fillCircle(x, y - 1, 9);
      g.fillStyle(0xffffff).fillCircle(x + 3, y - 5, 3);
    }
    g.fillStyle(0xffffff).slice(100, y + 14, 19, 0, Math.PI).fillPath();
    g.fillStyle(lineColor).slice(100, y + 16, 14, 0, Math.PI).fillPath();
    return;
  }
  for (const [width, color] of [[14, 0xffffff], [6, lineColor]]) {
    for (const x of [74, 126]) {
      g.lineStyle(width, color).beginPath().arc(x, y - 8, 13, 0.1, Math.PI - 0.1).strokePath();
    }
  }
  g.fillStyle(0xffffff).fillCircle(100, y + 22, 11);
  g.fillStyle(lineColor).fillCircle(100, y + 22, 7);
}

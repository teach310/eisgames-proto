import type Phaser from 'phaser';
import type { Stone } from './rules';

// 石の絵。片面が黒、もう片面が白の、厚みのある丸い石を、ほんの少し手前から見た形で描く。
// 光はいつも左上から当て、影は右下に落とす。ひっくり返る途中も 1 枚ずつ描き直すので、
// 石が回っても、光と影の向きは変わらない。
// 描いた絵は大きさと傾きごとに取っておき、同じ絵はすべての石で使い回す。

/** 半径を 1 としたときの、石の厚み */
const THICKNESS = 0.36;
/** 手前から見ている度合い。0 なら真上。大きいほど、下のふちの厚みがよく見える。 */
const VIEW_TILT = 0.36;
/** 1 回ひっくり返る間の絵の枚数（180 度を分ける数） */
const FLIP_STEPS = 24;

interface Colors {
  /** 平らな面の、光が当たる左上から右下への色 */
  face: [string, string, string];
  /** ふちの、左上から右下への色 */
  rim: [string, string];
  /** 面の角の、細い光と陰 */
  bevel: [string, string];
  /** 左上のやわらかいつや */
  sheen: string;
}

const COLORS: Record<Stone, Colors> = {
  black: {
    face: ['#484a4e', '#222326', '#131416'],
    rim: ['#3c3d40', '#08080a'],
    bevel: ['rgba(255, 255, 255, 0.28)', 'rgba(255, 255, 255, 0.04)'],
    sheen: 'rgba(255, 255, 255, 0.13)',
  },
  white: {
    face: ['#ffffff', '#fbfaf6', '#ebe9e2'],
    rim: ['#f4f2ec', '#b5b2a8'],
    bevel: ['rgba(255, 255, 255, 1)', 'rgba(110, 104, 90, 0.3)'],
    sheen: 'rgba(255, 255, 255, 0.7)',
  },
};

/** 上を向いている面ごとの、石の傾き（度） */
const ANGLES: Record<Stone, number> = { black: 0, white: 180 };

/** 石を置く。size は直径。 */
export function addStone(scene: Phaser.Scene, x: number, y: number, stone: Stone, size: number) {
  return scene.add.image(x, y, stoneTexture(scene, size, ANGLES[stone]));
}

/** ひっくり返る途中の絵を先に全部描いておく。遊んでいる途中で描いて、動きが引っかかるのを防ぐ。 */
export function prepareFlip(scene: Phaser.Scene, size: number) {
  for (let step = 0; step <= FLIP_STEPS; step++) stoneTexture(scene, size, (step / FLIP_STEPS) * 180);
}

/** 石を持ち上げながら 1 回ひっくり返す。 */
export function flipStone(scene: Phaser.Scene, image: Phaser.GameObjects.Image, to: Stone, size: number) {
  const end = ANGLES[to];
  const turn = { angle: 180 - end };
  const showAngle = () => image.setTexture(stoneTexture(scene, size, turn.angle));
  // 横を向くまでと、裏の面が出て盤に戻るまで。
  scene.tweens.chain({
    tweens: [
      { targets: turn, angle: 90, duration: 130, ease: 'Sine.In', onUpdate: showAngle },
      { targets: turn, angle: end, duration: 200, ease: 'Sine.Out', onUpdate: showAngle, onComplete: showAngle },
    ],
  });
  scene.tweens.chain({
    targets: image,
    tweens: [
      { scale: 1.2, duration: 130, ease: 'Sine.In' },
      { scale: 1, duration: 200, ease: 'Back.Out' },
    ],
  });
}

/** その大きさと傾きの絵の名前を返す。まだなければ描く。angle は 0 で黒が上、180 で白が上。 */
function stoneTexture(scene: Phaser.Scene, size: number, angle: number): string {
  const step = Math.round((angle / 180) * FLIP_STEPS);
  const key = `reversi-stone-${size}-${step}`;
  if (!scene.textures.exists(key)) {
    // 影がはみ出す分、石より大きくする。
    const side = Math.ceil(size * 1.5);
    const texture = scene.textures.createCanvas(key, side, side);
    // 重ねて描いたふちがぎざぎざしないように、2 倍の大きさで描いて縮める。
    const large = document.createElement('canvas');
    large.width = large.height = side * 2;
    const ctx = large.getContext('2d');
    if (texture && ctx) {
      ctx.translate(side, side);
      paintStone(ctx, size, (step / FLIP_STEPS) * Math.PI);
      texture.context.imageSmoothingQuality = 'high';
      texture.context.drawImage(large, 0, 0, side, side);
      texture.refresh();
    }
  }
  return key;
}

/** 石を 1 つ描く。平らに置いたときの、上の面の中心が (0, 0)。 */
function paintStone(ctx: CanvasRenderingContext2D, radius: number, angle: number) {
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const thickness = radius * THICKNESS;
  const halfWidth = Math.max(radius * Math.abs(cos), 0.5);
  /** 上を向いている面 */
  const top: Stone = cos >= 0 ? 'black' : 'white';
  const bottom: Stone = top === 'black' ? 'white' : 'black';

  // 影。石が立っている間は、持ち上がった分だけ少し遠くに落ちる。
  ctx.save();
  ctx.translate(radius * (0.09 + 0.08 * sin), radius * (0.17 + 0.08 * sin));
  ctx.scale((halfWidth + thickness * 0.5 * sin) / radius, 1);
  const shadow = ctx.createRadialGradient(0, 0, radius * 0.75, 0, 0, radius * 1.16);
  shadow.addColorStop(0, 'rgba(0, 20, 8, 0.5)');
  shadow.addColorStop(1, 'rgba(0, 20, 8, 0)');
  ctx.fillStyle = shadow;
  ctx.beginPath();
  ctx.arc(0, 0, radius * 1.16, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  /** 下の面から上の面までの、画面の上でのずれ。寝ていれば縦に少し、立っていれば横に厚みの分だけ。 */
  const across = thickness * sin * Math.sign(cos || 1);
  const up = thickness * VIEW_TILT * Math.abs(cos);

  // ふち。下の面から上の面まで、だ円を少しずつずらして重ねる。下の半分は裏の面の色になる。
  const layers = Math.ceil(thickness) * 2;
  for (let i = 0; i <= layers; i++) {
    const height = i / layers;
    ctx.fillStyle = diagonal(ctx, radius, COLORS[height < 0.5 ? bottom : top].rim);
    ctx.beginPath();
    ctx.ellipse(across * (height - 0.5), up * (1 - height), halfWidth, radius, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // 上の面
  ctx.translate(across * 0.5, 0);
  const colors = COLORS[top];
  ctx.beginPath();
  ctx.ellipse(0, 0, halfWidth, radius, 0, 0, Math.PI * 2);
  ctx.fillStyle = diagonal(ctx, radius, colors.face);
  ctx.fill();
  ctx.save();
  ctx.clip();
  ctx.scale(halfWidth / radius, 1);
  const sheen = ctx.createRadialGradient(-radius * 0.35, -radius * 0.42, 0, -radius * 0.35, -radius * 0.42, radius * 0.75);
  sheen.addColorStop(0, colors.sheen);
  sheen.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = sheen;
  ctx.fillRect(-radius, -radius, radius * 2, radius * 2);
  // 面の角。左上は光り、右下は陰になる。
  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.965, 0, Math.PI * 2);
  ctx.lineWidth = radius * 0.07;
  ctx.strokeStyle = diagonal(ctx, radius, colors.bevel);
  ctx.stroke();
  ctx.restore();
}

/** 左上から右下へ変わる色 */
function diagonal(ctx: CanvasRenderingContext2D, radius: number, colors: string[]) {
  const end = radius * 0.7;
  const gradient = ctx.createLinearGradient(-end, -end, end, end);
  colors.forEach((color, i) => gradient.addColorStop(i / (colors.length - 1), color));
  return gradient;
}

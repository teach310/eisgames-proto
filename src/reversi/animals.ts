import type Phaser from 'phaser';
import { canvasTexture } from '../canvasTexture';
import type { Stone } from './rules';

// 対戦相手のどうぶつの顔と、二人で遊ぶときの子どもと、王冠と、指さしの手。どれも 200 x 200 の枠の中に、真ん中を (0, 0) として描く。

export type Animal = 'chick' | 'dog' | 'lion';

type Paint = (ctx: CanvasRenderingContext2D) => void;

const BOX = 200;
const INK = '#3b2412';

export function addAnimal(scene: Phaser.Scene, x: number, y: number, animal: Animal, size: number) {
  return addDrawing(scene, x, y, animal, size, { chick: paintChick, dog: paintDog, lion: paintLion }[animal]);
}

/** 石を持って笑っている子ども。二人で遊ぶときの、その石を打つ人 */
export function addKid(scene: Phaser.Scene, x: number, y: number, stone: Stone, size: number) {
  return addDrawing(scene, x, y, `kid-${stone}`, size, (ctx) => paintKid(ctx, stone));
}

/** 王冠。won が false なら、まだもらっていない、からっぽの形だけ。 */
export function addCrown(scene: Phaser.Scene, x: number, y: number, size: number, won = true) {
  return addDrawing(scene, x, y, won ? 'crown' : 'crown-empty', size, (ctx) => paintCrown(ctx, won));
}

/** 左を指さす手 */
export function addPointingHand(scene: Phaser.Scene, x: number, y: number, size: number) {
  return addDrawing(scene, x, y, 'hand', size, paintHand);
}

function addDrawing(scene: Phaser.Scene, x: number, y: number, name: string, size: number, paint: Paint) {
  const key = canvasTexture(scene, `reversi-${name}-${size}`, size, (ctx) => {
    ctx.scale(size / BOX, size / BOX);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    paint(ctx);
  });
  return scene.add.image(x, y, key);
}

function oval(ctx: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, color: string, angle = 0) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, angle, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
}

/** 線を引く。points は、始まりの点のあとに、曲がる目安の点と着く点を 2 つずつ並べる。 */
function curve(ctx: CanvasRenderingContext2D, color: string, width: number, points: number[]) {
  ctx.beginPath();
  ctx.moveTo(points[0], points[1]);
  for (let i = 2; i < points.length; i += 4) {
    ctx.quadraticCurveTo(points[i], points[i + 1], points[i + 2], points[i + 3]);
  }
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.stroke();
}

function eyes(ctx: CanvasRenderingContext2D, dx: number, y: number, radius: number) {
  for (const x of [-dx, dx]) {
    oval(ctx, x, y, radius, radius * 1.15, INK);
    oval(ctx, x + radius * 0.3, y - radius * 0.4, radius * 0.36, radius * 0.36, '#ffffff');
  }
}

/** ひよこ。まんまるで、つぶらな目。 */
function paintChick(ctx: CanvasRenderingContext2D) {
  curve(ctx, '#eda600', 9, [0, -70, -4, -88, -20, -92]);
  curve(ctx, '#eda600', 9, [0, -70, 4, -92, 16, -96]);
  oval(ctx, 0, 10, 84, 80, '#eda600');
  oval(ctx, 0, 8, 78, 74, '#ffdb4a');
  oval(ctx, -50, 28, 15, 10, '#ffab8a');
  oval(ctx, 50, 28, 15, 10, '#ffab8a');
  eyes(ctx, 32, 2, 11);
  // くちばし
  oval(ctx, 0, 26, 17, 11, '#f2790f');
  curve(ctx, '#b35200', 4, [-14, 26, 0, 32, 14, 26]);
}

/** いぬ。たれ耳で、舌を出して笑っている。 */
function paintDog(ctx: CanvasRenderingContext2D) {
  oval(ctx, 0, 4, 76, 80, '#b9743a');
  oval(ctx, 0, 2, 71, 75, '#e5a765');
  oval(ctx, 30, -20, 27, 32, '#f7dcb8', 0.2);
  oval(ctx, -74, -6, 23, 50, '#8a4f22', 0.22);
  oval(ctx, 74, -6, 23, 50, '#8a4f22', -0.22);
  oval(ctx, 0, 40, 44, 32, '#fff3e0');
  // 舌は、口の線より先に描いて、上が隠れるようにする。
  oval(ctx, 0, 60, 13, 17, '#f2707f');
  oval(ctx, 0, 36, 30, 16, '#fff3e0');
  curve(ctx, INK, 6, [-28, 42, -14, 60, 0, 44, 14, 60, 28, 42]);
  oval(ctx, 0, 22, 17, 12, INK);
  oval(ctx, -5, 18, 5, 3, '#8d7466');
  eyes(ctx, 32, -16, 12);
  curve(ctx, '#8a4f22', 6, [-44, -42, -34, -49, -23, -43]);
  curve(ctx, '#8a4f22', 6, [44, -42, 34, -49, 23, -43]);
}

/** らいおん。大きなたてがみに、きりっとした眉と、きばの見える笑い顔。 */
function paintLion(ctx: CanvasRenderingContext2D) {
  for (const [radius, color] of [[25, '#8f3f0c'], [20, '#c55d17']] as const) {
    for (let i = 0; i < 14; i++) {
      const angle = (i / 14) * Math.PI * 2;
      oval(ctx, 72 * Math.cos(angle), 72 * Math.sin(angle), radius, radius, color);
    }
  }
  oval(ctx, 0, 0, 76, 76, '#c55d17');
  for (const side of [-1, 1]) {
    oval(ctx, side * 46, -46, 18, 18, '#e79a34');
    oval(ctx, side * 46, -46, 9, 9, '#8f3f0c');
  }
  oval(ctx, 0, 6, 62, 60, '#ffc65a');
  oval(ctx, 0, 34, 38, 25, '#fff1d6');
  eyes(ctx, 28, -8, 11);
  curve(ctx, '#7a3408', 9, [-44, -32, -32, -37, -18, -29]);
  curve(ctx, '#7a3408', 9, [44, -32, 32, -37, 18, -29]);
  // 口ときば
  ctx.beginPath();
  ctx.moveTo(-28, 34);
  ctx.quadraticCurveTo(0, 42, 28, 34);
  ctx.quadraticCurveTo(20, 60, 0, 60);
  ctx.quadraticCurveTo(-20, 60, -28, 34);
  ctx.fillStyle = '#a3262e';
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  for (const x of [-15, 15]) {
    ctx.beginPath();
    ctx.moveTo(x - 6, 37);
    ctx.lineTo(x + 6, 37);
    ctx.lineTo(x, 49);
    ctx.fill();
  }
  curve(ctx, INK, 5, [-28, 34, 0, 42, 28, 34]);
  oval(ctx, 0, 17, 15, 10, INK);
}

/** はっぴを着た子どもが、胸の前で大きな石を持っている。黒と白で、髪の形とはっぴの色を変える。 */
function paintKid(ctx: CanvasRenderingContext2D, stone: Stone) {
  const isBlack = stone === 'black';
  const hair = isBlack ? '#3b2412' : '#7a4320';
  const coat = isBlack ? '#2f8f83' : '#ee8a2c';
  const coatEdge = isBlack ? '#1c5f57' : '#a9560f';
  const skin = '#ffd9b3';
  const skinEdge = '#c98a55';

  // うしろの髪
  if (isBlack) oval(ctx, 0, -40, 57, 53, hair);
  else {
    ctx.beginPath();
    ctx.roundRect(-61, -94, 122, 106, [58, 58, 24, 24]);
    ctx.fillStyle = hair;
    ctx.fill();
  }
  // はっぴ
  ctx.beginPath();
  ctx.roundRect(-58, 14, 116, 82, [34, 34, 12, 12]);
  ctx.fillStyle = coat;
  ctx.fill();
  ctx.strokeStyle = coatEdge;
  ctx.lineWidth = 6;
  ctx.stroke();
  // 顔
  for (const side of [-1, 1]) if (isBlack) oval(ctx, side * 52, -30, 10, 12, skinEdge);
  oval(ctx, 0, -30, 51, 47, skinEdge);
  oval(ctx, 0, -31, 47, 43, skin);
  // 前髪
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(0, -31, 51, 47, 0, 0, Math.PI * 2);
  ctx.clip();
  ctx.fillStyle = hair;
  ctx.beginPath();
  ctx.moveTo(-60, -90);
  ctx.lineTo(60, -90);
  if (isBlack) for (const [x, y] of [[54, -44], [34, -58], [20, -46], [2, -60], [-14, -46], [-32, -58], [-54, -44]]) ctx.lineTo(x, y);
  else {
    ctx.lineTo(60, -50);
    ctx.quadraticCurveTo(0, -56, -60, -50);
  }
  ctx.fill();
  ctx.restore();
  if (isBlack) curve(ctx, hair, 10, [0, -88, 4, -96, 14, -95]);
  oval(ctx, -32, -14, 9, 6, '#ffab8a');
  oval(ctx, 32, -14, 9, 6, '#ffab8a');
  eyes(ctx, 19, -29, 7);
  // 開いた口で笑う
  ctx.beginPath();
  ctx.moveTo(-14, -13);
  ctx.quadraticCurveTo(0, -9, 14, -13);
  ctx.quadraticCurveTo(10, 5, 0, 5);
  ctx.quadraticCurveTo(-10, 5, -14, -13);
  ctx.fillStyle = '#b8323a';
  ctx.fill();
  // 石と、両わきの手
  oval(ctx, 0, 57, 40, 39, isBlack ? '#d9d6cc' : '#141414');
  oval(ctx, 0, 53, 40, 38, isBlack ? '#1c1d20' : '#ffffff');
  if (isBlack) oval(ctx, -13, 39, 15, 10, '#4a4c50', -0.5);
  for (const side of [-1, 1]) {
    oval(ctx, side * 41, 62, 14, 16, skinEdge);
    oval(ctx, side * 41, 62, 10, 12, skin);
  }
}

function paintCrown(ctx: CanvasRenderingContext2D, won: boolean) {
  const tips = [[-74, -34], [0, -62], [74, -34]];
  ctx.beginPath();
  ctx.moveTo(-60, 58);
  ctx.lineTo(-74, -30);
  ctx.lineTo(-34, 6);
  ctx.lineTo(0, -56);
  ctx.lineTo(34, 6);
  ctx.lineTo(74, -30);
  ctx.lineTo(60, 58);
  ctx.closePath();
  ctx.lineWidth = 12;
  if (!won) {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
    ctx.fill();
    ctx.setLineDash([15, 17]);
    ctx.strokeStyle = '#a98246';
    ctx.stroke();
    return;
  }
  ctx.strokeStyle = '#a86400';
  ctx.stroke();
  const gold = ctx.createLinearGradient(-60, -60, 60, 60);
  gold.addColorStop(0, '#ffe98a');
  gold.addColorStop(0.5, '#ffcb1f');
  gold.addColorStop(1, '#f2a100');
  ctx.fillStyle = gold;
  ctx.fill();
  curve(ctx, '#d98b00', 6, [-54, 34, 0, 40, 54, 34]);
  for (const [x, y] of tips) {
    oval(ctx, x, y, 15, 15, '#a86400');
    oval(ctx, x, y, 10, 10, '#ffe98a');
  }
  oval(ctx, 0, 14, 11, 13, '#e8384f');
  oval(ctx, -34, 20, 8, 9, '#2f8fe0');
  oval(ctx, 34, 20, 8, 9, '#2f8fe0');
}

function paintHand(ctx: CanvasRenderingContext2D) {
  // 同じ形を、太らせた紺、白の順に重ねて、全体に 1 本の縁を付ける。
  for (const [grow, color, sleeve] of [[8, '#17405e', '#17405e'], [0, '#ffffff', '#f0476a']] as const) {
    const part = (x: number, y: number, width: number, height: number, radius: number, fill: string) => {
      ctx.beginPath();
      ctx.roundRect(x - grow, y - grow, width + grow * 2, height + grow * 2, radius + grow);
      ctx.fillStyle = fill;
      ctx.fill();
    };
    part(52, -34, 34, 76, 8, sleeve);
    part(-82, -26, 96, 28, 14, color); // 人さし指
    part(-16, -44, 34, 40, 16, color); // 親指
    part(-16, -28, 70, 72, 22, color); // 手のひら
  }
  // にぎった指の線
  curve(ctx, '#17405e', 6, [-14, 10, -4, 10, 8, 10]);
  curve(ctx, '#17405e', 6, [-12, 27, -4, 27, 6, 27]);
}

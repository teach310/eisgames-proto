import type Phaser from 'phaser';
import { canvasTexture } from '../canvasTexture';

// 盤の大きさと、まわりの木の枠。
// 幅の狭いスマホでも指で押せるように、盤は木の枠を入れて画面の幅いっぱいにする。

/** 盤の 1 辺。6 と 8 のどちらでも割り切れる大きさ。マスが少ない盤では、その分マスと石が大きくなる。 */
export const BOARD_PIXELS = 672;
/** 木の枠の外側の 1 辺 */
export const FRAME_SIZE = 716;
/** 盤の手前に見える、木の厚み */
const DEPTH = 20;

/** 石の直径。boardSize は、1 辺のマスの数。 */
export function stoneSizeOf(boardSize: number) {
  return Math.round((BOARD_PIXELS / boardSize) * 0.82);
}

/** 盤のまわりの木の枠を置く。 */
export function addBoardFrame(scene: Phaser.Scene, x: number, y: number) {
  return scene.add.image(x, y, frameTexture(scene));
}

/** 枠の絵の名前を返す。まだなければ描く。 */
export function frameTexture(scene: Phaser.Scene) {
  const side = FRAME_SIZE + (DEPTH + 20) * 2;
  return canvasTexture(scene, 'reversi-frame', side, (ctx) => paintFrame(ctx, BOARD_PIXELS / 2, FRAME_SIZE / 2));
}

function paintFrame(ctx: CanvasRenderingContext2D, inner: number, outer: number) {
  // 机に落ちる、やわらかい影と、手前の厚み
  ctx.save();
  ctx.shadowColor = 'rgba(80, 48, 16, 0.5)';
  ctx.shadowBlur = 24;
  ctx.shadowOffsetY = 10;
  ctx.fillStyle = '#7c4a1e';
  ctx.beginPath();
  ctx.roundRect(-outer, -outer, outer * 2, outer * 2 + DEPTH, 12);
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.beginPath();
  ctx.roundRect(-outer, -outer, outer * 2, outer * 2, 12);
  ctx.clip();
  // 4 本の木を、角を斜めに合わせて組む。光は左上から当たるので、上と左を明るくする。
  const colors = ['#e2ad68', '#cf9752', '#c78d49', '#dba561'];
  colors.forEach((color, i) => {
    ctx.save();
    ctx.rotate((i * Math.PI) / 2);
    ctx.beginPath();
    ctx.moveTo(-outer, -outer);
    ctx.lineTo(outer, -outer);
    ctx.lineTo(inner, -inner);
    ctx.lineTo(-inner, -inner);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
    ctx.strokeStyle = 'rgba(110, 62, 20, 0.45)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.clip();
    // 木目
    ctx.strokeStyle = 'rgba(120, 70, 24, 0.28)';
    for (let line = 0; line < 4; line++) {
      const base = -outer + ((line + 0.7) / 4.4) * (outer - inner);
      ctx.beginPath();
      for (let x = -outer; x <= outer; x += 12) ctx.lineTo(x, base + Math.sin(x * 0.012 + line * 2 + i) * 2.4);
      ctx.stroke();
    }
    ctx.restore();
  });
  ctx.strokeStyle = 'rgba(255, 236, 190, 0.6)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(-outer + 1.5, -outer + 1.5, outer * 2 - 3, outer * 2 - 3, 11);
  ctx.stroke();
  ctx.restore();
}

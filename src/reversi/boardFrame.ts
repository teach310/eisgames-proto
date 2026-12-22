import type Phaser from 'phaser';
import { canvasTexture } from '../canvasTexture';

/** 盤の手前に見える、木の厚み */
const DEPTH = 20;

/** 盤のまわりの木の枠を置く。inner は盤の 1 辺、outer は枠の外側の 1 辺。 */
export function addBoardFrame(scene: Phaser.Scene, x: number, y: number, inner: number, outer: number) {
  const side = outer + (DEPTH + 20) * 2;
  const key = canvasTexture(scene, `reversi-frame-${inner}-${outer}`, side, (ctx) => paintFrame(ctx, inner / 2, outer / 2));
  return scene.add.image(x, y, key);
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

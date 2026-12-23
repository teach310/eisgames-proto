import type Phaser from 'phaser';

/**
 * 長方形の絵を描いて、名前を付けて取っておく。paint には、左上が (0, 0) で、width x height の描く場所を渡す。
 * resolution は、絵の長さ 1 を何画素で描くか。同じ名前と大きさの絵がもうあれば、描かずに使い回す。
 */
export function drawnTexture(
  scene: Phaser.Scene,
  name: string,
  width: number,
  height: number,
  resolution: number,
  paint: (ctx: CanvasRenderingContext2D) => void,
): string {
  const pixelWidth = Math.max(1, Math.round(width * resolution));
  const pixelHeight = Math.max(1, Math.round(height * resolution));
  const key = `${name}-${pixelWidth}x${pixelHeight}`;
  if (scene.textures.exists(key)) return key;
  const texture = scene.textures.createCanvas(key, pixelWidth, pixelHeight);
  if (texture) {
    const ctx = texture.context;
    ctx.save();
    ctx.scale(pixelWidth / width, pixelHeight / height);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    paint(ctx);
    ctx.restore();
    texture.refresh();
  }
  return key;
}

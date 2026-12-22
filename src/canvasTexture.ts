import type Phaser from 'phaser';

/**
 * 正方形の絵を描いて、名前を付けて取っておく。同じ名前の絵がもうあれば、描かずに使い回す。
 * paint には、真ん中が (0, 0) の描く場所を渡す。ふちがなめらかになるよう、2 倍で描いて縮める。
 */
export function canvasTexture(
  scene: Phaser.Scene,
  key: string,
  side: number,
  paint: (ctx: CanvasRenderingContext2D) => void,
): string {
  if (scene.textures.exists(key)) return key;
  const texture = scene.textures.createCanvas(key, side, side);
  const large = document.createElement('canvas');
  large.width = large.height = side * 2;
  const ctx = large.getContext('2d');
  if (texture && ctx) {
    ctx.translate(side, side);
    ctx.scale(2, 2);
    paint(ctx);
    texture.context.imageSmoothingQuality = 'high';
    texture.context.drawImage(large, 0, 0, side, side);
    texture.refresh();
  }
  return key;
}

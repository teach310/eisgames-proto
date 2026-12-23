import Phaser from 'phaser';
import { drawnTexture } from '../drawnTexture';
import { at, type Ctx, draw, line, oval } from './brush';
import { centerOf } from './hitArea';
import type { Place } from './layout';
import { ART_HEIGHT, ART_WIDTH, type Picture, type Spot } from './pictures/picture';
import { HINT_RADIUS } from './round';

// 遊ぶ画面で絵の上に重ねるものと、止まった絵を、Phaser の部品にする。動く絵は livingPictures.ts にある。

/** 2 枚の絵と、カードの絵。大きいので、画面を作り直すたびに片付ける。 */
export const ART_PREFIX = 'machigai-art-';

/** 印やボタンの絵。画面の大きさが変わるまで使い回す。 */
export const ICON_PREFIX = 'machigai-icon-';

export function clearArts(scene: Phaser.Scene) {
  for (const key of scene.textures.getTextureKeys()) if (key.startsWith(ART_PREFIX)) scene.textures.remove(key);
}

/** 画面の大きさに合わせて描いた、印やボタンの絵。大きさが変わると名前も変わるので、残すとたまっていく。 */
export function clearIcons(scene: Phaser.Scene) {
  for (const key of scene.textures.getTextureKeys()) if (key.startsWith(ICON_PREFIX)) scene.textures.remove(key);
}

/** 止まった絵を、place いっぱいに置く。縦横の割合が違うときは、真ん中を切り出す。 */
export function addArt(
  scene: Phaser.Scene,
  { x, y, width, height }: Place,
  { picture, name, resolution, radius, isChanged = () => false }: {
    picture: Picture;
    /** ほかの絵と区別する名前 */
    name: string;
    /** 長さ 1 を何画素で描くか */
    resolution: number;
    /** 角の丸み */
    radius: number;
    isChanged?: (id: string) => boolean;
  },
) {
  const key = drawnTexture(scene, `${ART_PREFIX}${picture.id}-${name}`, width, height, resolution, (ctx) => {
    const scale = Math.max(width / ART_WIDTH, height / ART_HEIGHT);
    ctx.beginPath();
    ctx.roundRect(0, 0, width, height, radius);
    ctx.clip();
    ctx.translate((width - ART_WIDTH * scale) / 2, (height - ART_HEIGHT * scale) / 2);
    ctx.scale(scale, scale);
    picture.paint(ctx, isChanged);
  });
  return scene.add.image(x, y, key).setDisplaySize(width, height);
}

/** まちがいを囲む丸。真ん中と、横と縦の半径（絵の中の長さ）。絵からはみ出さない。 */
function ringOf(spot: Spot) {
  const center = centerOf(spot);
  const rx = Math.max(50, spot.area.width * 0.6 + 8);
  const ry = Math.max(50, spot.area.height * 0.6 + 8);
  const [left, right] = [Math.max(7, center.x - rx), Math.min(ART_WIDTH - 7, center.x + rx)];
  const [top, bottom] = [Math.max(7, center.y - ry), Math.min(ART_HEIGHT - 7, center.y + ry)];
  return { x: (left + right) / 2, y: (top + bottom) / 2, rx: (right - left) / 2, ry: (bottom - top) / 2 };
}

/** 絵の中の場所を、画面の場所にする。 */
export function toStage(place: Place, x: number, y: number) {
  const scale = place.width / ART_WIDTH;
  return { x: place.x - place.width / 2 + x * scale, y: place.y - place.height / 2 + y * scale };
}

/** まちがいを囲む丸を置く。真ん中が (0, 0)。返ってきた draw に 0〜1 を渡すと、そこまで描いたところになる。 */
export function addRing(scene: Phaser.Scene, place: Place, spot: Spot, color: number) {
  const ring = ringOf(spot);
  const scale = place.width / ART_WIDTH;
  const { x, y } = toStage(place, ring.x, ring.y);
  const g = scene.add.graphics({ x, y });
  const drawTo = (ratio: number) => {
    // 手で描いたように、少しだけ行き過ぎて重なる。
    const count = Math.max(2, Math.round(66 * ratio));
    const points = Array.from({ length: count }, (_, i) => {
      const angle = -1.9 + (i / 60) * Math.PI * 2;
      return new Phaser.Math.Vector2(ring.rx * scale * Math.cos(angle), ring.ry * scale * Math.sin(angle));
    });
    g.clear();
    g.lineStyle(13, 0xffffff).strokePoints(points);
    g.lineStyle(7, color).strokePoints(points);
  };
  drawTo(1);
  return { g, drawTo };
}

/** だいたいの場所を示す光。hasEdge なら、点線の丸も付ける。絵の外には出さない。 */
export function addGlow(scene: Phaser.Scene, place: Place, near: { x: number; y: number }, hasEdge: boolean) {
  const side = HINT_RADIUS * 2 + 20;
  const key = drawnTexture(scene, hasEdge ? 'machigai-near' : 'machigai-glow', side, side, 1, (ctx) => paintGlow(ctx, side / 2, hasEdge));
  const size = (side * place.width) / ART_WIDTH;
  const { x, y } = toStage(place, near.x, near.y);
  const image = scene.add.image(x, y, key).setDisplaySize(size, size);
  const cut = (value: number) => Phaser.Math.Clamp(value / size, 0, 1) * image.width;
  const left = cut(place.x - place.width / 2 - (x - size / 2));
  const top = cut(place.y - place.height / 2 - (y - size / 2));
  const right = cut(place.x + place.width / 2 - (x - size / 2));
  const bottom = cut(place.y + place.height / 2 - (y - size / 2));
  return image.setCrop(left, top, right - left, bottom - top);
}

function paintGlow(ctx: Ctx, center: number, hasEdge: boolean) {
  at(ctx, center, center, () => {
    const light = ctx.createRadialGradient(0, 0, 0, 0, 0, HINT_RADIUS);
    light.addColorStop(0, 'rgba(255, 246, 150, 0.85)');
    light.addColorStop(0.65, 'rgba(255, 238, 120, 0.5)');
    light.addColorStop(1, 'rgba(255, 236, 110, 0)');
    draw(ctx, oval(0, 0, HINT_RADIUS), light);
    if (!hasEdge) return;
    const edge = oval(0, 0, HINT_RADIUS - 8);
    ctx.setLineDash([30, 24]);
    line(ctx, edge, '#8a4b00', 15);
    line(ctx, edge, '#ffd43b', 8);
  });
}

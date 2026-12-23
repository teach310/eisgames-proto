import { type Area, ART_HEIGHT, ART_WIDTH, type Spot } from './pictures/picture';

/**
 * 押したことを受け付ける範囲の、一番小さい一辺（絵の中の長さ）。
 * 小さいスマホで絵が一番小さく出ても、画面の上で 48px を下回らない（layout.test.ts で確認している）。
 */
export const HIT_SIZE = 140;
/** 物のまわりにとる余裕 */
const HIT_MARGIN = 10;

/** まちがいの、押したことを受け付ける範囲。物より広く、絵からははみ出さない。 */
export function hitAreaOf({ area }: Spot): Area {
  const width = Math.max(HIT_SIZE, area.width + HIT_MARGIN * 2);
  const height = Math.max(HIT_SIZE, area.height + HIT_MARGIN * 2);
  return {
    x: clamp(area.x + (area.width - width) / 2, ART_WIDTH - width),
    y: clamp(area.y + (area.height - height) / 2, ART_HEIGHT - height),
    width,
    height,
  };
}

export function centerOf({ area }: Spot) {
  return { x: area.x + area.width / 2, y: area.y + area.height / 2 };
}

export function contains({ x, y, width, height }: Area, px: number, py: number) {
  return px >= x && px < x + width && py >= y && py < y + height;
}

export function overlaps(a: Area, b: Area) {
  return a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;
}

function clamp(value: number, max: number) {
  return Math.min(Math.max(value, 0), max);
}

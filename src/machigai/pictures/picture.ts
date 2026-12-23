import type { Ctx } from '../brush';

/** 絵の大きさ。まちがいの場所も、この中の長さで決める。 */
export const ART_WIDTH = 800;
export const ART_HEIGHT = 600;

export interface Area {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** 違いの種類。同じ種類ばかりが選ばれないようにするために使う。 */
export type SpotKind = 'exists' | 'color' | 'size' | 'direction' | 'shape' | 'count' | 'expression' | 'position';

/** まちがいの候補 1 つ */
export interface Spot {
  id: string;
  kind: SpotKind;
  /** 2 枚の絵で、見た目が変わる範囲。絵を直したら、ここも合わせる。 */
  area: Area;
}

export type PictureId = 'umi' | 'doubutsuen' | 'uchuu';

export interface Picture {
  id: PictureId;
  name: string;
  /** 1 回で出すまちがいの数 */
  count: number;
  spots: readonly Spot[];
  /** 絵を描く。isChanged(候補の id) が true のところは、もう 1 枚とは違うほうの姿で描く。 */
  paint: (ctx: Ctx, isChanged: (id: string) => boolean) => void;
}

export function spot(id: string, kind: SpotKind, x: number, y: number, width: number, height: number): Spot {
  return { id, kind, area: { x, y, width, height } };
}

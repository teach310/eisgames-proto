import Phaser from 'phaser';
import type { Place } from './layout';
import { type Group, IDENTITY, invert, type Layer, type Matrix, measureLayers, multiply, packSlots, paintIntoSlots, type Slot } from './layering';
import type { Move, Now, Point } from './motion';
import { ART_HEIGHT, ART_WIDTH, type Picture } from './pictures/picture';

// 動く 2 枚の絵。部品を 1 枚の画像にまとめて描いておき、毎コマは、それを貼る網の目の点だけを動かす。絵は描き直さない。
// 2 枚で見た目が同じ部品は、1 つの画像を使い回す。

/** 画像の 1 辺の上限。古い端末でも使える大きさにする。 */
const MAX_TEXTURE_SIZE = 4096;

/** 動く絵を出せるかどうか。WebGL が使えない端末では、止まった絵にする。 */
export function canLive(scene: Phaser.Scene) {
  return scene.renderer.type === Phaser.WEBGL;
}

/** 点に、内側の動きから順にかける。各段の座標で動かしてから、matrix で 1 つ外の座標に移す。 */
interface Step {
  group: Group;
  matrix: Matrix;
}

interface Part {
  steps: Step[];
  /** 動かす前の点。steps の最初の座標で、x と y を交互に並べる。 */
  rest: Float32Array;
  /** 網の目全体の中で、最初の点の番号 */
  first: number;
  /** もう 1 枚の絵と見た目も動きも同じかどうかを見る印 */
  look: string;
  /** もう 1 枚の絵にある、同じ部品。あれば、計算せずに写す。 */
  twin?: Part;
}

interface Side {
  mesh: Phaser.GameObjects.Mesh2D;
  parts: Part[];
  groups: Group[];
}

/**
 * places の 2 か所に、動く絵を置く。resolution は、画面の長さ 1 を何画素で描くか。
 * 返ってきた関数に時刻を渡すと、2 枚とも、その時刻の形になる。
 */
export function addLivingPair(
  scene: Phaser.Scene,
  places: readonly Place[],
  { picture, key, resolution, isChanged }: { picture: Picture; key: string; resolution: number; isChanged: (id: string, side: number) => boolean },
): (now: Now) => void {
  const layers = places.map((_, side) => measureLayers(picture, (id) => isChanged(id, side)));
  const atlas = paintAtlas(scene, key, layers, picture, isChanged, (places[0].width / ART_WIDTH) * resolution);
  const sides = places.map((place, side) => addSide(scene, place, resolution, layers[side], atlas));
  const [first, second] = sides;
  for (const part of second.parts) part.twin = first.parts.find(({ look }) => look === part.look);
  return (now) => {
    pose(first, now);
    pose(second, now, first.mesh.vertices);
  };
}

interface Atlas {
  key: string;
  width: number;
  height: number;
  scale: number;
  slots: ReadonlyMap<string, Slot>;
}

function paintAtlas(
  scene: Phaser.Scene,
  key: string,
  layers: readonly Layer[][],
  picture: Picture,
  isChanged: (id: string, side: number) => boolean,
  wantedScale: number,
): Atlas {
  const unique = new Map<string, Layer>();
  for (const layer of layers.flat()) if (!unique.has(layer.look)) unique.set(layer.look, layer);
  const looks = [...unique.keys()];
  const plan = (scale: number) => {
    const rects = [...unique.values()].map(({ bounds }) => {
      const [left, top] = [Math.floor(bounds.x * scale), Math.floor(bounds.y * scale)];
      return { left, top, width: Math.ceil((bounds.x + bounds.width) * scale) - left, height: Math.ceil((bounds.y + bounds.height) * scale) - top };
    });
    const area = rects.reduce((sum, { width, height }) => sum + width * height, 0);
    const width = Math.min(MAX_TEXTURE_SIZE, Math.max(...rects.map((rect) => rect.width), Math.ceil(Math.sqrt(area) * 1.1)));
    const { places, height } = packSlots(rects, width);
    return { scale, width, height, slots: new Map(looks.map((look, i) => [look, { ...rects[i], ...places[i] }])) };
  };
  let result = plan(wantedScale);
  while (result.height > MAX_TEXTURE_SIZE) result = plan(result.scale * 0.9);

  const { scale, width, height, slots } = result;
  const texture = scene.textures.createCanvas(key, width, height)!;
  const painted = new Set<string>();
  layers.forEach((sideLayers, side) => {
    const targets = new Map<number, Slot>();
    for (const { look, index } of sideLayers) {
      if (painted.has(look)) continue;
      painted.add(look);
      targets.set(index, slots.get(look)!);
    }
    if (targets.size > 0) paintIntoSlots(texture.context, picture, (id) => isChanged(id, side), scale, targets);
  });
  texture.refresh();
  return { key, width, height, scale, slots };
}

/** 網の目の線の場所。範囲が少し違う部品でも同じ曲がり方になるように、絵全体で決まった場所に引く。 */
function gridLines(from: number, to: number, cell: number) {
  const lines = [from];
  if (cell < Infinity) for (let line = (Math.floor(from / cell) + 1) * cell; line < to; line += cell) lines.push(line);
  return [...lines, to];
}

function addSide(scene: Phaser.Scene, place: Place, resolution: number, layers: readonly Layer[], atlas: Atlas): Side {
  const vertices: number[] = [];
  const quads: number[] = [];
  const groups = new Set<Group>();
  const parts = layers.map((layer): Part => {
    const steps: Step[] = [];
    let cell = Infinity;
    let inner = IDENTITY;
    for (let group: Group | null = layer.group; group; group = group.parent) {
      if (group.motions.length === 0) continue;
      const previous = steps.at(-1);
      if (previous) previous.matrix = multiply(invert(group.matrix), previous.group.matrix);
      else inner = invert(group.matrix);
      steps.push({ group, matrix: group.matrix });
      groups.add(group);
      cell = Math.min(cell, ...group.motions.map((motion) => motion.cell));
    }

    const slot = atlas.slots.get(layer.look)!;
    const [left, top, width, height] = [slot.left, slot.top, slot.width, slot.height].map((value) => value / atlas.scale);
    const columns = gridLines(left, left + width, cell);
    const rows = gridLines(top, top + height, cell);
    const first = vertices.length / 4;
    const rest: number[] = [];
    const indexes = new Map<number, number>();
    const addVertex = (column: number, row: number) => {
      const id = row * columns.length + column;
      const known = indexes.get(id);
      if (known !== undefined) return known;
      const [x, y] = [columns[column], rows[row]];
      const index = vertices.length / 4;
      vertices.push(x, y, (slot.x - slot.left + x * atlas.scale) / atlas.width, 1 - (slot.y - slot.top + y * atlas.scale) / atlas.height);
      rest.push(inner[0] * x + inner[2] * y + inner[4], inner[1] * x + inner[3] * y + inner[5]);
      indexes.set(id, index);
      return index;
    };
    for (let row = 0; row + 1 < rows.length; row++) {
      for (let column = 0; column + 1 < columns.length; column++) {
        // 何も描いていない目は、貼らない。
        const [x, y] = [columns[column], rows[row]];
        if (!layer.hasInk({ x, y, width: columns[column + 1] - x, height: rows[row + 1] - y })) continue;
        const [a, b, c, d] = [addVertex(column, row), addVertex(column, row + 1), addVertex(column + 1, row), addVertex(column + 1, row + 1)];
        quads.push(a, b, c, 0, b, c, d, 0);
      }
    }
    // 見た目が同じでも、外側の動きの座標が違えば（左右が逆など）、別の部品とみなす。
    const look = [layer.look, ...steps.map(({ matrix }) => matrix.map((value) => value.toFixed(3)).join())].join('/');
    return { steps, rest: new Float32Array(rest), first, look };
  });

  const [left, top] = [place.x - place.width / 2, place.y - place.height / 2];
  const mesh = scene.add.mesh2d(left, top, atlas.key, vertices, quads).setScale(place.width / ART_WIDTH, place.height / ART_HEIGHT);
  mesh.indicesOrdered = quads;
  mesh.setUseOrderedIndices(true);
  // 絵の枠からはみ出したところを切る。
  scene.add.customcontext(0, 0, [mesh], (context) => {
    const [x, y] = [Math.round(left * resolution), Math.round(top * resolution)];
    context.setScissorBox(x, y, Math.round((left + place.width) * resolution) - x, Math.round((top + place.height) * resolution) - y);
  });
  return { mesh, parts: parts.filter(({ steps }) => steps.length > 0), groups: [...groups] };
}

/** 網の目の点を、now の形にする。twinVertices は、もう 1 枚の絵の、形にし終わった点 */
function pose({ mesh, parts, groups }: Side, now: Now, twinVertices?: number[]) {
  const { vertices } = mesh;
  const moves = new Map<Group, Move[]>(groups.map((group) => [group, group.motions.map((motion) => motion.at(now))]));
  const point: Point = { x: 0, y: 0 };
  for (const { steps, rest, first, twin } of parts) {
    if (twin && twinVertices) {
      for (let i = 0; i < rest.length / 2; i++) {
        vertices[(first + i) * 4] = twinVertices[(twin.first + i) * 4];
        vertices[(first + i) * 4 + 1] = twinVertices[(twin.first + i) * 4 + 1];
      }
      continue;
    }
    const chain = steps.map(({ group, matrix }) => ({ list: moves.get(group)!, matrix }));
    for (let i = 0; i < rest.length; i += 2) {
      point.x = rest[i];
      point.y = rest[i + 1];
      for (const { list, matrix } of chain) {
        for (const move of list) move(point);
        const { x, y } = point;
        point.x = matrix[0] * x + matrix[2] * y + matrix[4];
        point.y = matrix[1] * x + matrix[3] * y + matrix[5];
      }
      const at = (first + i / 2) * 4;
      vertices[at] = point.x;
      vertices[at + 1] = point.y;
    }
  }
}

import Phaser from 'phaser';
import { addText } from '../common';

// リバーシの画面の、和の色と部品。

/** 文字の色。明るい和紙の上で読めるように、白く縁取って使う。 */
export const INK = '#3d2616';
export const VERMILION = '#c93a22';
export const INDIGO = '#22497a';

export const WOOD_EDGE = 0x8a5a2b;
export const PAPER = 0xfff8e6;
export const ACTIVE_EDGE = 0xd8432b;

interface PlateColors {
  face: number;
  side: number;
  /** 内側の細い線 */
  line: number;
  text: string;
}

/** 木札の色。朱、藍、抹茶、山吹、藤、木のまま */
export const PLATES = {
  red: { face: 0xd24a30, side: 0x8f2a17, line: 0xf6cf7a, text: '#ffffff' },
  blue: { face: 0x2f659c, side: 0x1b3f66, line: 0xf6cf7a, text: '#ffffff' },
  green: { face: 0x5c8a35, side: 0x3a5c1e, line: 0xf6e3a0, text: '#ffffff' },
  yellow: { face: 0xf2b632, side: 0xa97410, line: 0xfff0b8, text: INK },
  purple: { face: 0x8560ad, side: 0x523873, line: 0xf6cf7a, text: '#ffffff' },
  wood: { face: 0xe9bd7c, side: 0xa8743a, line: 0xc58f4c, text: INK },
} satisfies Record<string, PlateColors>;

/** 木札の厚み。押すと、この分だけ沈む。 */
export const PLATE_DEPTH = 12;

/** 白く縁取った文字を、真ん中をそろえて置く。 */
export function addOutlinedText(scene: Phaser.Scene, x: number, y: number, text: string, fontSize: number, color: string) {
  return addText(scene, x, y, text, fontSize, {
    fontStyle: 'bold',
    color,
    stroke: '#fffaf0',
    strokeThickness: Math.round(fontSize * 0.2),
    padding: { x: 8, y: 12 },
  }).setOrigin(0.5);
}

/**
 * 角を落とした木札の形のボタン。押している間は沈む。x と y は、札の面の真ん中。
 * content は、文字か、真ん中を (0, 0) として置いた絵の並び。絵のときは、札に貼った和紙の上にのせる。
 */
export function addPlateButton(
  scene: Phaser.Scene,
  { x, y, width, height, colors, content, onClick }: {
    x: number;
    y: number;
    width: number;
    height: number;
    colors: PlateColors;
    content: { text: string; fontSize: number } | Phaser.GameObjects.GameObject[];
    onClick: () => void;
  },
): Phaser.GameObjects.Container {
  const base = scene.add.graphics();
  base.fillStyle(0x5a3a1a, 0.22).fillPoints(platePoints(width + 6, height, 20, PLATE_DEPTH + 7), true);
  base.fillStyle(colors.side).fillPoints(platePoints(width, height, 18, PLATE_DEPTH), true);
  base.fillStyle(colors.side).fillRect(-width / 2, -height / 2 + 18, width, height - 36 + PLATE_DEPTH);

  const plate = scene.add.graphics();
  plate.fillStyle(colors.face).fillPoints(platePoints(width, height, 18), true);
  // 木目。面の上に、少し明るい線をゆるく曲げて引く。
  plate.lineStyle(3, 0xffffff, 0.13);
  for (let grain = -height / 2 + 20; grain < height / 2 - 12; grain += 17) {
    const points = Array.from({ length: 13 }, (_, i) => {
      const along = (i / 12 - 0.5) * (width - 36);
      return new Phaser.Math.Vector2(along, grain + Math.sin(i * 0.7 + grain) * 3);
    });
    plate.strokePoints(points);
  }
  plate.lineStyle(3, colors.line, 0.95).strokePoints(platePoints(width - 16, height - 16, 13), true, true);

  const isPicture = Array.isArray(content);
  if (isPicture) plate.fillStyle(PAPER).fillPoints(platePoints(width - 40, height - 40, 13), true);
  const contents = isPicture
    ? content
    : [addText(scene, 0, 0, content.text, content.fontSize, { fontStyle: 'bold', color: colors.text }).setOrigin(0.5)];
  const face = scene.add.container(0, 0, [plate, ...contents]);

  const hitArea = scene.add
    .zone(0, PLATE_DEPTH / 2, width, height + PLATE_DEPTH)
    .setInteractive({ useHandCursor: true });
  let pressed = false;
  const release = () => {
    pressed = false;
    face.y = 0;
  };
  hitArea.on(Phaser.Input.Events.GAMEOBJECT_POINTER_DOWN, () => {
    pressed = true;
    face.y = PLATE_DEPTH - 3;
  });
  hitArea.on(Phaser.Input.Events.GAMEOBJECT_POINTER_OUT, release);
  hitArea.on(Phaser.Input.Events.GAMEOBJECT_POINTER_UP, () => {
    if (!pressed) return;
    release();
    onClick();
  });
  return scene.add.container(x, y, [base, face, hitArea]);
}

/** 四つの角を cut だけ落とした四角形 */
export function platePoints(width: number, height: number, cut: number, offsetY = 0) {
  const x = width / 2;
  const y = height / 2;
  return [
    [-x + cut, -y], [x - cut, -y], [x, -y + cut], [x, y - cut],
    [x - cut, y], [-x + cut, y], [-x, y - cut], [-x, -y + cut],
  ].map(([px, py]) => new Phaser.Math.Vector2(px, py + offsetY));
}

import type Phaser from 'phaser';
import { addCardButton, CARD_DEPTH, CARD_EDGE, type CardColors } from '../cardButton';
import { addText } from '../common';
import { drawnTexture } from '../drawnTexture';
import type { Ctx } from '../machigai/brush';
import type { Place } from '../machigai/layout';
import { DOT_SIZE, dotPlaces } from './dots';
import { paintNumeral } from './icons';
import { ART_BOX, MONSTERS, paintDot, paintMonster, paintShadow } from './monsterArt';
import type { Mood } from './monsterFaces';

// がったいモンスターの画面の部品。

/** このゲームの絵の名前の頭。抜けるときに、まとめて片付ける。 */
const PREFIX = 'gattai-';
export const INK = '#43305c';
const BUTTON_SCALE = 0.5;

export const COLORS = {
  orange: { edge: 0xff922b, side: 0xc2570a },
  pink: { edge: 0xf06595, side: 0xa61e4d },
  blue: { edge: 0x3b9ee8, side: 0x1b5fa0 },
  green: { edge: 0x51b84a, side: 0x2a7a2c },
  purple: { edge: 0x9a6bf0, side: 0x5f35b5 },
} satisfies Record<string, CardColors>;

export type Lock = { isPressed: boolean };
export type Icon = [name: string, paint: (ctx: Ctx) => void];

export function clearTextures(scene: Phaser.Scene) {
  for (const key of scene.textures.getTextureKeys()) if (key.startsWith(PREFIX)) scene.textures.remove(key);
}

/** 組になった 2 匹の、点と数字の色。同じ数どうしのときは、2 匹目を濃くして見分ける。 */
export function pairColors(first: number, second: number): [string, string] {
  const color = MONSTERS[first].ink;
  return [color, first === second ? darken(color) : MONSTERS[second].ink];
}

function darken(color: string) {
  const value = parseInt(color.slice(1), 16);
  return `#${[16, 8, 0].map((shift) => Math.round(((value >> shift) & 255) * 0.55).toString(16).padStart(2, '0')).join('')}`;
}

export function dotColors(first: number, second: number) {
  const [a, b] = pairColors(first, second);
  return [...Array<string>(first).fill(a), ...Array<string>(second).fill(b)];
}

export class Ui {
  constructor(
    readonly scene: Phaser.Scene,
    /** 画面の長さ 1 を何画素で描くか */
    readonly zoom: number,
  ) {}

  /** 画面を片付けたら true にする。 */
  isClosed = false;

  /**
   * delay ミリ秒あとに run を呼ぶ。待っている間に画面を片付けたら、呼ばない。
   * time.removeAllEvents は、登録したばかりのものを消し残すことがあるので、自分でも確かめる。
   */
  later(delay: number, run: () => void) {
    this.scene.time.delayedCall(delay, () => this.isClosed || run());
  }

  /** 長方形の絵。(originX, originY) が、絵の中の (0, 0) の場所（0〜1）。 */
  image(name: string, width: number, height: number, originX: number, originY: number, scale: number, paint: (ctx: Ctx) => void) {
    const key = drawnTexture(this.scene, PREFIX + name, width, height, Math.min(2.5, scale * this.zoom), (ctx) => {
      ctx.translate(width * originX, height * originY);
      paint(ctx);
    });
    return this.scene.add.image(0, 0, key).setOrigin(originX, originY).setDisplaySize(width * scale, height * scale);
  }

  /** 白く縁取った、大きな文字 */
  title(x: number, y: number, text: string, fontSize: number, color = '#c2328a') {
    return addText(this.scene, x, y, text, fontSize, {
      fontStyle: 'bold',
      color,
      stroke: '#ffffff',
      strokeThickness: Math.round(fontSize * 0.24),
      padding: { x: 8, y: 12 },
      resolution: this.zoom,
    }).setOrigin(0.5);
  }

  words(x: number, y: number, text: string, fontSize: number, scale = 1) {
    return addText(this.scene, x, y, text, fontSize, { fontStyle: 'bold', color: INK, resolution: this.zoom * scale }).setOrigin(0.5);
  }

  icon([name, paint]: Icon, x: number, y: number, size: number, scale = 1) {
    const image = this.image(name, 100, 100, 0.5, 0.5, (size * scale) / 100, paint);
    return image.setPosition(x, y).setDisplaySize(size, size);
  }

  /** 数字や記号。size は、文字の高さのめやす。 */
  numeral(text: string | number, color: string, size: number, scale = 1) {
    const width = 76 + String(text).length * 54;
    const image = this.image(`numeral-${text}-${color}`, width, 124, 0.5, 0.5, (size * scale) / 100, (ctx) => paintNumeral(ctx, String(text), color));
    return image.setDisplaySize((width * size) / 100, 1.24 * size);
  }

  dot(color: string, size: number, scale = 1) {
    const box = DOT_SIZE + 4;
    const image = this.image(`dot-${color}`, box, box, 0.5, 0.5, (size * scale) / DOT_SIZE, (ctx) => paintDot(ctx, color));
    return image.setDisplaySize((box * size) / DOT_SIZE, (box * size) / DOT_SIZE);
  }

  /** 5 つで 1 段の点の並び。真ん中が (x, y) */
  dots(colors: readonly string[], x: number, y: number, scale: number, drawScale = 1) {
    return dotPlaces(colors.length).map((place, i) => this.dot(colors[i], DOT_SIZE * scale, drawScale).setPosition(x + place.x * scale, y + place.y * scale));
  }

  /** 止まったモンスター。足もとの真ん中が (x, y) */
  portrait(number: number, x: number, y: number, scale: number, { mood, dots, name = '', drawScale = 1 }: { mood?: Mood; dots?: readonly string[]; name?: string; drawScale?: number } = {}) {
    const width = ART_BOX.side * 2;
    const height = ART_BOX.top + ART_BOX.bottom;
    const image = this.image(`portrait-${number}-${mood ?? 'calm'}${name}`, width, height, 0.5, ART_BOX.top / height, scale * drawScale, (ctx) => paintMonster(ctx, number, { mood, dots }));
    return image.setPosition(x, y).setDisplaySize(width * scale, height * scale);
  }

  /** 影絵。足もとの真ん中が (x, y) */
  shadow(number: number, x: number, y: number, scale: number, color = '#b7a5d3', drawScale = 1) {
    const width = ART_BOX.side * 2;
    const height = ART_BOX.top + ART_BOX.bottom;
    const image = this.image(`shadow-${number}-${color}`, width, height, 0.5, ART_BOX.top / height, scale * drawScale, (ctx) => paintShadow(ctx, number, color));
    return image.setPosition(x, y).setDisplaySize(width * scale, height * scale);
  }

  /** 縁と厚みのあるボタン。厚みまで入れて、place に収まる。 */
  button(
    place: Place,
    { text, fontSize = 40, colors, lock, icon, iconSize = place.height * 0.62, isStacked = false }: {
      text: string;
      fontSize?: number;
      colors: CardColors;
      lock: Lock;
      icon?: Icon;
      iconSize?: number;
      /** 絵を文字の上に置く。付けなければ、左に置く。 */
      isStacked?: boolean;
    },
    onPress: () => void,
  ) {
    const width = place.width / BUTTON_SCALE;
    const height = place.height / BUTTON_SCALE - CARD_DEPTH;
    const content: Phaser.GameObjects.GameObject[] = [];
    const room = width - CARD_EDGE * 2 - 24;
    const size = icon ? iconSize / BUTTON_SCALE : 0;
    const picture = icon && this.icon(icon, 0, 0, size, BUTTON_SCALE);
    if (picture) content.push(picture);
    if (text !== '') {
      const words = this.words(0, 0, text, fontSize / BUTTON_SCALE, BUTTON_SCALE);
      content.push(words);
      if (picture && isStacked) {
        picture.setY(-height / 2 + CARD_EDGE + size / 2 + 12);
        words.setY(height / 2 - CARD_EDGE - words.height / 2 - 4);
      } else {
        words.setScale(Math.min(1, (room - size) / words.width));
        const total = size + words.displayWidth;
        picture?.setX(-total / 2 + size / 2);
        words.setX(total / 2 - words.displayWidth / 2);
      }
    }
    return addCardButton(this.scene, { width, height, colors, content, lock, onPress })
      .setPosition(place.x, place.y - (CARD_DEPTH / 2) * BUTTON_SCALE)
      .setScale(BUTTON_SCALE);
  }
}

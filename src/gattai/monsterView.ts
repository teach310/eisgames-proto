import type Phaser from 'phaser';
import { oval, draw } from '../machigai/brush';
import { type Limb, MONSTERS, type MonsterStyle, paintBelly, tintOf } from './monsterArt';
import { type Face, FACES, type Mood, paintFace } from './monsterFaces';
import type { Ui } from './ui';

// 広場で動くモンスター。体、腕や耳、点、顔、数字を別々の画像で重ねて、毎コマ、少しずつ動かす。絵は描き直さない。

/** 広場で使う表情。squish は、合体の途中の絵だけで使う。 */
const MOODS = ['calm', 'blink', 'joy', 'oh'] as const satisfies readonly Mood[];
type PlazaMood = (typeof MOODS)[number];
const BLINK_TIME = 0.13;
/** ばねの強さと、ゆれが収まる速さ */
const STIFFNESS = 210;
const DAMPING = 9;
const GRAVITY = 2600;

interface MovingLimb {
  image: Phaser.GameObjects.Image;
  limb: Limb;
  /** 左右の向き */
  side: 1 | -1;
}

export class MonsterView {
  readonly root: Phaser.GameObjects.Container;
  readonly style: MonsterStyle;
  readonly dots: Phaser.GameObjects.Image[];
  /** 見ている向き（-1〜1） */
  readonly look = { x: 0, y: 0 };
  /** 傾き（度）。引っぱっているときに付ける。 */
  lean = 0;
  private readonly body: Phaser.GameObjects.Container;
  private readonly shadow: Phaser.GameObjects.Image;
  private readonly faceStyle: Face;
  private readonly face: Phaser.GameObjects.Image;
  private readonly limbs: MovingLimb[] = [];
  private readonly faceKeys: Record<PlazaMood, string>;
  private mood: PlazaMood = 'calm';
  private moodTime = 0;
  private joyLevel = 0;
  private time = Math.random() * 20;
  private blinkAt = this.time + 1 + Math.random() * 3;
  private stretch = 0;
  private stretchSpeed = 0;
  private lift = 0;
  private liftSpeed = 0;

  constructor(
    ui: Ui,
    readonly number: number,
    readonly scale: number,
    /** 点の色 */
    colors: readonly string[] | null,
    private readonly isReduced: boolean,
  ) {
    const { scene } = ui;
    this.style = MONSTERS[number];
    this.faceStyle = FACES[number];
    const { width, height, bellyY, ink, tag } = this.style;
    this.shadow = ui.image('ground', 100, 30, 0.5, 0.5, 1, (ctx) => draw(ctx, oval(0, 0, 48, 13), 'rgba(50, 60, 40, 0.24)')).setDisplaySize(width * 1.1, width * 0.24);
    const { back, front, body, faces } = createParts(ui, number, scale);
    this.limbs = [...back, ...front];
    this.faceKeys = faces;
    this.face = scene.add.image(0, this.faceStyle.y, faces.calm).setDisplaySize(FACE_WIDTH, FACE_HEIGHT);
    this.dots = ui.dots(colors ?? Array<string>(number).fill(ink), 0, bellyY, 1, scale);
    const numeral = ui.numeral(number, ink, 78, scale).setPosition(tag.x, tag.y);
    this.body = scene.add.container(0, 0, [...back.map(({ image }) => image), body, ...this.dots, ...front.map(({ image }) => image), this.face, numeral]);
    this.root = scene.add.container(0, 0, [this.shadow, this.body]).setScale(scale);
    this.width = width * scale;
    this.height = height * scale;
    this.update(0);
  }

  readonly width: number;
  readonly height: number;

  /** 表情を、しばらくの間だけ変える。 */
  feel(mood: PlazaMood, seconds: number) {
    this.setMood(mood);
    this.moodTime = seconds;
  }

  get isFeeling() {
    return this.moodTime > 0;
  }

  /** ぷるんとゆらす。正なら縦にのび、負ならつぶれる。 */
  jiggle(strength: number) {
    this.stretchSpeed += strength * (this.isReduced ? 0.15 : 1);
  }

  hop(speed = 420) {
    if (this.isReduced) {
      this.jiggle(3);
      return;
    }
    if (this.lift > 0) return;
    this.liftSpeed = speed;
    this.stretchSpeed += speed / 90;
  }

  /** seconds だけ時間を進める。 */
  update(seconds: number) {
    this.time += seconds;
    this.moodTime -= seconds;
    if (this.moodTime <= 0 && this.mood !== 'calm' && this.mood !== 'blink') this.setMood('calm');
    if (this.mood === 'calm' && this.time > this.blinkAt) this.setMood('blink');
    if (this.mood === 'blink' && this.time > this.blinkAt + BLINK_TIME) {
      this.setMood('calm');
      // ときどき、続けて 2 回まばたきする。
      this.blinkAt = this.time + (Math.random() < 0.2 ? 0.15 : 1.6 + Math.random() * 3.4);
    }

    // のびちぢみ。細かく分けて進めて、コマが抜けても暴れないようにする。
    for (let rest = Math.min(seconds, 0.1); rest > 0; rest -= 1 / 120) {
      const step = Math.min(rest, 1 / 120);
      this.stretchSpeed += (-STIFFNESS * this.stretch - DAMPING * this.stretchSpeed) * step;
      this.stretch += this.stretchSpeed * step;
      if (this.lift > 0 || this.liftSpeed > 0) {
        this.lift += this.liftSpeed * step;
        this.liftSpeed -= GRAVITY * step;
        if (this.lift <= 0) {
          // 着地すると、つぶれて、またのびる。
          this.stretchSpeed -= Math.min(4.5, -this.liftSpeed / 130);
          this.lift = 0;
          this.liftSpeed = 0;
        }
      }
    }
    const isJoyful = this.mood === 'joy';
    this.joyLevel += ((isJoyful ? 1 : 0) - this.joyLevel) * Math.min(1, seconds * 12);
    const breath = this.isReduced ? 0 : Math.sin(this.time * 2.4) * 0.018;
    const amount = Math.max(-0.34, Math.min(0.34, this.stretch)) + breath;
    this.body.setScale(1 - amount * 0.75, 1 + amount).setY(-this.lift / this.scale).setAngle(this.lean);
    this.shadow.setAlpha(1 - Math.min(0.5, this.lift / 200));
    for (const { image, limb, side } of this.limbs) {
      const wave = this.isReduced ? 0 : Math.sin(this.time * limb.speed * Math.PI * 2 * (1 + this.joyLevel * 1.5) + (side === 1 ? 0 : 0.6));
      image.setAngle(side * (limb.joy * this.joyLevel + limb.sway * wave + this.stretch * 40));
    }
    const { y, glide = 1 } = this.faceStyle;
    this.face.setPosition(this.look.x * 7 * glide, y + this.look.y * 5 * glide);
  }

  private setMood(mood: PlazaMood) {
    if (this.mood === mood) return;
    this.mood = mood;
    this.face.setTexture(this.faceKeys[mood]);
  }
}

const FACE_WIDTH = 190;
const FACE_HEIGHT = 150;

/** 1 匹ぶんの画像を作る。先に呼んでおくと、出てくるときに引っかからない。 */
export function createParts(ui: Ui, number: number, scale: number) {
  const style = MONSTERS[number];
  const makeLimbs = (isFront: boolean): MovingLimb[] =>
    style.limbs.filter((limb) => Boolean(limb.isFront) === isFront).flatMap((limb) => {
      const side = limb.reach * 2;
      const make = (direction: 1 | -1): MovingLimb => {
        const image = ui.image(`limb-${number}-${limb.name}`, side, side, 0.5, 0.5, scale, limb.paint);
        return { image: image.setPosition(direction * limb.x, limb.y).setDisplaySize(side, side).setFlipX(direction === -1), limb, side: direction };
      };
      return limb.isPair ? [make(-1), make(1)] : [make(1)];
    });
  const width = style.width + 60;
  const height = style.height + 60;
  const body = ui
    .image(`body-${number}`, width, height, 0.5, (height - 26) / height, scale, (ctx) => {
      style.paintBody(ctx);
      paintBelly(ctx, number, style.bellyY, tintOf(style));
    })
    .setDisplaySize(width, height);
  const faces = {} as Record<PlazaMood, string>;
  for (const mood of MOODS) {
    const image = ui.image(`face-${number}-${mood}`, FACE_WIDTH, FACE_HEIGHT, 0.5, 0.5, scale, (ctx) => paintFace(ctx, number, mood));
    faces[mood] = image.texture.key;
    image.destroy();
  }
  return { back: makeLimbs(false), front: makeLimbs(true), body, faces };
}


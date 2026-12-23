import { at, box, type Ctx, draw, fade, glow, line, oval, round, star, trace } from '../machigai/brush';
import { DOT_SIZE, DOT_STEP, dotPlaces, ROW } from './dots';

// 1〜10 のモンスターの絵。足もとの真ん中が (0, 0) で、上が負。体、腕や耳などの動く部品、顔を、別々に描けるようにしてある。

const FACE_INK = '#33263a';
const CREAM = '#fffaf0';

/** 表情。calm はふだん、blink はまばたき、joy は大喜び、oh は相手に気づいたところ */
export type Mood = 'calm' | 'blink' | 'joy' | 'oh';

/** 体とは別に動く部品。付け根が (0, 0)。 */
export interface Limb {
  name: string;
  /** 付け根の場所 */
  x: number;
  y: number;
  /** 付け根から、絵の端までの長さ */
  reach: number;
  /** 反対側にも、左右を逆にして付ける */
  isPair?: boolean;
  /** 体の手前に出す */
  isFront?: boolean;
  /** ゆれる角度（度）と、1 秒にゆれる回数 */
  sway: number;
  speed: number;
  /** 喜んだときに上がる角度（度） */
  joy: number;
  paint: (ctx: Ctx) => void;
}

interface FaceStyle {
  y: number;
  gap: number;
  size: number;
  eyes: 'round' | 'lash' | 'sleepy' | 'cool' | 'star' | 'small';
  mouth: 'laugh' | 'shy' | 'yawn' | 'tongue' | 'fang' | 'grin' | 'cat' | 'smile';
  drop: number;
  cheek: string;
  brows?: boolean;
}

export interface MonsterStyle {
  width: number;
  height: number;
  /** 体の色、縁の色、点と数字の色 */
  color: string;
  edge: string;
  ink: string;
  /** 点の並びの真ん中の高さ */
  bellyY: number;
  /** 数字の場所 */
  tag: { x: number; y: number };
  face: FaceStyle;
  limbs: Limb[];
  paintBody: (ctx: Ctx) => void;
}

/** 下がふくらんだ、やわらかい体の形。top は頭の丸みの広さ（0〜1）。 */
function blob(width: number, height: number, top: number) {
  const w = width / 2;
  const f = (value: number) => value.toFixed(1);
  const right = `C${f(w * top)} ${f(-height)} ${f(w)} ${f(-height * 0.74)} ${f(w)} ${f(-height * 0.36)}C${f(w)} ${f(-height * 0.08)} ${f(w * 0.7)} 0 0 0`;
  const left = `C${f(-w * 0.7)} 0 ${f(-w)} ${f(-height * 0.08)} ${f(-w)} ${f(-height * 0.36)}C${f(-w)} ${f(-height * 0.74)} ${f(-w * top)} ${f(-height)} 0 ${f(-height)}Z`;
  return `M0 ${f(-height)}${right}${left}`;
}

/** もこもこの毛や雲の形。count は、もこもこの数。 */
function fluff(width: number, height: number, count: number, depth: number) {
  return trace(`fluff ${width} ${height} ${count} ${depth}`, (path) => {
    for (let i = 0; i <= 240; i++) {
      const turn = (i / 240) * Math.PI * 2;
      const bump = 1 - depth + depth * Math.abs(Math.sin((turn * count) / 2));
      // 四隅を少しふくらませて、点の並ぶおなかを広く取る。
      const square = 1 / (Math.abs(Math.cos(turn)) ** 2.6 + Math.abs(Math.sin(turn)) ** 2.6) ** (1 / 2.6);
      path.lineTo((width / 2) * bump * square * Math.cos(turn), -height / 2 + (height / 2) * bump * square * Math.sin(turn));
    }
    path.closePath();
  });
}

/** 点の並ぶ、明るいおなか。5 つそろった段には帯を敷いて、5 のまとまりを見せる。 */
export function paintBelly(ctx: Ctx, number: number, y: number, tint: string) {
  const rows = Math.ceil(number / ROW);
  const width = Math.min(number, ROW) * DOT_STEP + 22;
  const height = rows * (DOT_STEP + 3) + 16;
  draw(ctx, box(-width / 2, y - height / 2, width, height, Math.min(30, height / 2)), CREAM, tint, 3);
  for (let row = 0; row < Math.floor(number / ROW); row++) {
    const bandY = y + (row - (rows - 1) / 2) * (DOT_STEP + 3);
    draw(ctx, box(-(ROW * DOT_STEP) / 2 - 3, bandY - 18, ROW * DOT_STEP + 6, 36, 18), `${tint}66`);
  }
}

/** 点 1 つ。真ん中が (0, 0) */
export function paintDot(ctx: Ctx, color: string, x = 0, y = 0, size = DOT_SIZE) {
  draw(ctx, oval(x, y, size / 2), color);
  draw(ctx, oval(x - size * 0.15, y - size * 0.18, size * 0.14, size * 0.1, -0.6), 'rgba(255, 255, 255, 0.75)');
}

export function paintDots(ctx: Ctx, colors: readonly string[], x = 0, y = 0) {
  dotPlaces(colors.length).forEach((place, i) => paintDot(ctx, colors[i], x + place.x, y + place.y));
}

/** 体と、丸みを出す影とつや */
function body(ctx: Ctx, shape: string, { width, height, color, edge }: { width: number; height: number; color: string; edge: string }, light: string, inside?: () => void) {
  draw(ctx, shape, fade(ctx, -height, 0, light, color), edge, 5, () => {
    inside?.();
    round(ctx, 0, -height / 2, width / 2, height / 2);
  });
}

function feet(ctx: Ctx, gap: number, size: number, color: string, edge: string) {
  for (const side of [-1, 1]) draw(ctx, oval(side * gap, -2, size, size * 0.62), color, edge, 4.5);
}

/** 短い腕。右側の形で、左は裏返して使う。 */
function arm(x: number, y: number, length: number, color: string, edge: string, speed: number, isFront = true): Limb {
  return {
    name: 'arm',
    x,
    y,
    reach: length + 22,
    isPair: true,
    isFront,
    sway: 7,
    speed,
    joy: -95,
    paint: (ctx) => {
      const f = length / 30;
      draw(ctx, `M${-12 * f} ${-4 * f}C${-12 * f} ${-18 * f} ${10 * f} ${-18 * f} ${22 * f} ${-8 * f}C${40 * f} ${4 * f} ${44 * f} ${22 * f} ${32 * f} ${28 * f}C${20 * f} ${34 * f} ${-12 * f} ${16 * f} ${-12 * f} ${-4 * f}Z`, color, edge, 4.5);
    },
  };
}

const horn = (ctx: Ctx, path: string, stripes: string[]) => draw(ctx, path, '#ffd65c', '#a86400', 4.5, () => stripes.forEach((stripe) => line(ctx, stripe, '#f0a522', 5)));

export const MONSTERS: Record<number, MonsterStyle> = {
  // いちばん小さくて元気。頭に、ふたばが生えている。
  1: {
    width: 128,
    height: 136,
    color: '#ffc91f',
    edge: '#a86400',
    ink: '#ee9b00',
    bellyY: -34,
    tag: { x: -62, y: -98 },
    face: { y: -86, gap: 24, size: 11, eyes: 'round', mouth: 'laugh', drop: 15, cheek: '#ff8a5c' },
    limbs: [
      {
        name: 'sprout',
        x: 4,
        y: -130,
        reach: 56,
        sway: 10,
        speed: 0.9,
        joy: 0,
        paint: (ctx) => {
          line(ctx, 'M0 6Q4 -10 0 -22', '#2f7d32', 7);
          draw(ctx, 'M0 -20C-8 -46 -34 -48 -44 -38C-38 -18 -18 -10 0 -20Z', '#7ddb5a', '#2f7d32', 4);
          draw(ctx, 'M0 -20C4 -50 30 -56 42 -46C40 -24 20 -12 0 -20Z', '#9aea74', '#2f7d32', 4);
        },
      },
      arm(56, -56, 24, '#ffc91f', '#a86400', 1.3),
    ],
    paintBody: (ctx) => {
      feet(ctx, 26, 19, '#ff9d2e', '#a86400');
      body(ctx, blob(128, 136, 0.72), MONSTERS[1], '#fff08a');
    },
  },
  // はずかしがり。長い耳がたれている。
  2: {
    width: 148,
    height: 150,
    color: '#ff93bb',
    edge: '#a32b5e',
    ink: '#e0357a',
    bellyY: -36,
    tag: { x: -76, y: -84 },
    face: { y: -94, gap: 27, size: 10, eyes: 'lash', mouth: 'shy', drop: 16, cheek: '#ff4f86' },
    limbs: [
      {
        name: 'ear',
        x: 34,
        y: -138,
        reach: 92,
        isPair: true,
        sway: 6,
        speed: 0.6,
        joy: -34,
        paint: (ctx) => {
          draw(ctx, 'M-16 6C-20 -38 14 -72 44 -56C78 -38 72 6 58 22C46 34 32 24 34 6C35 -8 24 -14 14 6Z', '#ff93bb', '#a32b5e', 4.5, () => {
            draw(ctx, 'M12 -14C20 -36 40 -40 50 -26C58 -12 56 4 48 12C44 -8 34 -22 12 -14Z', '#ffd0e0');
          });
        },
      },
      arm(66, -58, 22, '#ff93bb', '#a32b5e', 0.7),
    ],
    paintBody: (ctx) => {
      feet(ctx, 32, 22, '#ff78a8', '#a32b5e');
      body(ctx, blob(148, 150, 0.8), MONSTERS[2], '#ffc9dd');
    },
  },
  // ねむたがり。寝ぐせが 3 本立っている。
  3: {
    width: 166,
    height: 170,
    color: '#62bdf7',
    edge: '#17568f',
    ink: '#1677d2',
    bellyY: -40,
    tag: { x: -84, y: -100 },
    face: { y: -106, gap: 31, size: 13, eyes: 'sleepy', mouth: 'yawn', drop: 21, cheek: '#ff9ab0' },
    limbs: [
      {
        name: 'hair',
        x: 0,
        y: -160,
        reach: 58,
        sway: 7,
        speed: 0.45,
        joy: 0,
        paint: (ctx) => {
          draw(ctx, 'M-32 12C-48 -8 -50 -26 -38 -34C-26 -34 -24 -18 -18 -10C-20 -32 -10 -50 4 -50C16 -44 8 -26 8 -10C18 -26 32 -34 44 -26C46 -12 32 0 26 12Z', '#3f97de', '#17568f', 4.5);
        },
      },
      {
        name: 'ear',
        x: 72,
        y: -118,
        reach: 40,
        isPair: true,
        sway: 5,
        speed: 0.45,
        joy: -10,
        paint: (ctx) => {
          draw(ctx, oval(9, -4, 21), '#62bdf7', '#17568f', 4.5);
          draw(ctx, oval(11, -4, 11), '#c4e8ff');
        },
      },
      arm(76, -66, 30, '#62bdf7', '#17568f', 0.45),
    ],
    paintBody: (ctx) => {
      feet(ctx, 36, 24, '#3f97de', '#17568f');
      body(ctx, blob(166, 170, 0.94), MONSTERS[3], '#a9dfff');
    },
  },
  // いたずら好き。目が頭の上に飛び出していて、舌を出す。
  4: {
    width: 204,
    height: 158,
    color: '#7fd34e',
    edge: '#2c6b1f',
    ink: '#2f9430',
    bellyY: -40,
    tag: { x: -104, y: -88 },
    face: { y: -142, gap: 46, size: 15, eyes: 'round', mouth: 'tongue', drop: 46, cheek: '#ffa05c' },
    limbs: [
      {
        name: 'tail',
        x: 88,
        y: -26,
        reach: 66,
        sway: 12,
        speed: 1.1,
        joy: -20,
        paint: (ctx) => draw(ctx, 'M-14 -14C16 -8 24 -26 18 -42C38 -48 58 -30 50 -6C42 18 10 26 -14 16Z', '#7fd34e', '#2c6b1f', 4.5),
      },
      arm(92, -58, 24, '#7fd34e', '#2c6b1f', 1.1),
    ],
    paintBody: (ctx) => {
      feet(ctx, 54, 27, '#5cb83a', '#2c6b1f');
      // 目の出っ張りは、体と 1 つの形にする。
      const shape = 'M0 -136C10 -136 14 -140 20 -150C30 -182 66 -182 74 -152C76 -140 78 -134 84 -122C98 -104 102 -78 102 -56C102 -14 70 0 0 0C-70 0 -102 -14 -102 -56C-102 -78 -98 -104 -84 -122C-78 -134 -76 -140 -74 -152C-66 -182 -30 -182 -20 -150C-14 -140 -10 -136 0 -136Z';
      body(ctx, shape, MONSTERS[4], '#c3f08c', () => {
        for (const [x, y, size] of [[-82, -92, 9], [84, -86, 10], [70, -106, 6]]) draw(ctx, oval(x, y, size), 'rgba(44, 107, 31, 0.25)');
      });
      for (const side of [-1, 1]) draw(ctx, oval(side * 46, -144, 24, 25), '#ffffff', '#2c6b1f', 3.5);
    },
  },
  // 熱血。お日さまのような、ふさふさのたてがみ。
  5: {
    width: 224,
    height: 190,
    color: '#ff8a4c',
    edge: '#9c2f0b',
    ink: '#e2380d',
    bellyY: -44,
    tag: { x: -112, y: -96 },
    face: { y: -124, gap: 34, size: 13, eyes: 'round', mouth: 'laugh', drop: 20, cheek: '#ff4a3d', brows: true },
    limbs: [
      {
        name: 'mane',
        x: 0,
        y: -114,
        reach: 124,
        sway: 5,
        speed: 0.8,
        joy: 0,
        paint: (ctx) => {
          const petals = trace('たてがみ', (path) => {
            for (let i = 0; i <= 220; i++) {
              const turn = (i / 220) * Math.PI * 2;
              const radius = 92 + 22 * Math.abs(Math.sin(turn * 5.5));
              path.lineTo(radius * Math.cos(turn), radius * Math.sin(turn));
            }
            path.closePath();
          });
          draw(ctx, petals, '#ffc53d', '#9c2f0b', 5, () => draw(ctx, oval(0, 4, 92), '#ff9f1c'));
        },
      },
      arm(104, -66, 28, '#ff8a4c', '#9c2f0b', 1.2),
    ],
    paintBody: (ctx) => {
      feet(ctx, 52, 28, '#e8602c', '#9c2f0b');
      body(ctx, blob(224, 184, 0.8), MONSTERS[5], '#ffb98a');
    },
  },
  // すまし屋。とがった耳と、小さな羽。
  6: {
    width: 222,
    height: 214,
    color: '#b184f2',
    edge: '#4f2390',
    ink: '#8436d6',
    bellyY: -62,
    tag: { x: -112, y: -116 },
    face: { y: -152, gap: 36, size: 14, eyes: 'cool', mouth: 'fang', drop: 22, cheek: '#ff86c0' },
    limbs: [
      {
        name: 'wing',
        x: 96,
        y: -110,
        reach: 84,
        isPair: true,
        sway: 14,
        speed: 1,
        joy: -26,
        paint: (ctx) => {
          draw(ctx, 'M-10 8C6 -36 32 -58 66 -56C58 -44 62 -34 72 -24C58 -22 54 -12 58 2C44 -4 36 2 34 16C22 6 8 10 -10 20Z', '#7a45cc', '#4f2390', 4.5);
        },
      },
      {
        name: 'ear',
        x: 66,
        y: -184,
        reach: 62,
        isPair: true,
        sway: 4,
        speed: 0.7,
        joy: 8,
        paint: (ctx) => {
          draw(ctx, 'M-34 14C-26 -14 -6 -44 14 -52C30 -36 36 -4 32 26Z', '#b184f2', '#4f2390', 4.5);
          draw(ctx, 'M-14 6C-8 -12 2 -28 12 -34C20 -22 22 -4 20 12Z', '#ff9fd0');
        },
      },
    ],
    paintBody: (ctx) => {
      feet(ctx, 54, 28, '#8f5bdc', '#4f2390');
      body(ctx, blob(222, 214, 0.86), MONSTERS[6], '#d9c0ff', () => {
        draw(ctx, 'M-20 -220C-14 -196 -8 -190 0 -178C8 -190 14 -196 20 -220Z', '#7a45cc');
      });
    },
  },
  // 食いしんぼう。背びれとしっぽがあって、大きな口で笑う。
  7: {
    width: 230,
    height: 222,
    color: '#38c7b4',
    edge: '#0b5a57',
    ink: '#078a83',
    bellyY: -62,
    tag: { x: -116, y: -118 },
    face: { y: -164, gap: 42, size: 13, eyes: 'round', mouth: 'grin', drop: 20, cheek: '#ff9d7a' },
    limbs: [
      {
        name: 'tail',
        x: 96,
        y: -34,
        reach: 96,
        sway: 10,
        speed: 0.9,
        joy: -14,
        paint: (ctx) => {
          draw(ctx, 'M34 -30L48 -52L58 -28Z', '#ffd24a', '#a86400', 4);
          draw(ctx, 'M-22 -36C16 -34 44 -30 82 -50C84 -14 48 26 -22 26Z', '#38c7b4', '#0b5a57', 4.5);
        },
      },
      {
        name: 'crest',
        x: 0,
        y: -206,
        reach: 74,
        sway: 3,
        speed: 0.8,
        joy: 0,
        paint: (ctx) => {
          for (const [x, y, angle, size] of [[-46, 8, -0.42, 0.86], [46, 8, 0.42, 0.86], [0, -4, 0, 1.12]]) {
            at(ctx, x, y, () => draw(ctx, 'M-24 14C-20 -14 -8 -36 0 -42C8 -36 20 -14 24 14Z', '#ffd24a', '#a86400', 4.5), { angle, scale: size });
          }
        },
      },
      arm(106, -92, 30, '#38c7b4', '#0b5a57', 0.9),
    ],
    paintBody: (ctx) => {
      feet(ctx, 58, 30, '#1fa594', '#0b5a57');
      body(ctx, blob(230, 222, 0.92), MONSTERS[7], '#8bebd5', () => {
        for (const [x, y, size] of [[-92, -150, 10], [-104, -122, 7], [94, -146, 11], [104, -116, 7]]) draw(ctx, oval(x, y, size), 'rgba(11, 90, 87, 0.22)');
      });
    },
  },
  // のんびり屋。もこもこの毛で、やさしい目。
  8: {
    width: 246,
    height: 234,
    color: '#c08a5a',
    edge: '#5a3214',
    ink: '#8a4a17',
    bellyY: -68,
    tag: { x: -120, y: -128 },
    face: { y: -166, gap: 44, size: 8.5, eyes: 'small', mouth: 'cat', drop: 16, cheek: '#ff8f7a' },
    limbs: [
      {
        name: 'ear',
        x: 80,
        y: -204,
        reach: 48,
        isPair: true,
        sway: 4,
        speed: 0.4,
        joy: 6,
        paint: (ctx) => {
          draw(ctx, oval(6, -8, 30), '#c08a5a', '#5a3214', 4.5);
          draw(ctx, oval(7, -7, 16), '#f3cda2');
        },
      },
      arm(110, -100, 38, '#c08a5a', '#5a3214', 0.4),
    ],
    paintBody: (ctx) => {
      feet(ctx, 62, 34, '#a06c3f', '#5a3214');
      body(ctx, fluff(250, 234, 17, 0.07), MONSTERS[8], '#e2b98c', () => {
        draw(ctx, oval(0, -156, 78, 44), 'rgba(255, 236, 210, 0.55)');
      });
      // 前髪
      draw(ctx, 'M-34 -218C-30 -196 -16 -194 -10 -204C-6 -190 8 -188 12 -202C20 -190 32 -196 34 -216C18 -240 -18 -240 -34 -218Z', '#a06c3f', '#5a3214', 4);
    },
  },
  // 夢みがち。三日月の角と、星もよう。
  9: {
    width: 250,
    height: 236,
    color: '#5468d4',
    edge: '#1c2766',
    ink: '#3445b8',
    bellyY: -64,
    tag: { x: -124, y: -120 },
    face: { y: -164, gap: 42, size: 16, eyes: 'star', mouth: 'smile', drop: 24, cheek: '#ff8fc4' },
    limbs: [
      {
        name: 'horn',
        x: 66,
        y: -212,
        reach: 80,
        isPair: true,
        sway: 3,
        speed: 0.5,
        joy: -8,
        paint: (ctx) => horn(ctx, 'M-24 16C-16 -8 8 -14 14 -34C17 -46 12 -56 6 -64C40 -58 56 -30 46 -4C40 14 28 22 12 28Z', ['M-8 -10L24 14', 'M12 -28L44 -10']),
      },
      arm(116, -92, 32, '#5468d4', '#1c2766', 0.5),
    ],
    paintBody: (ctx) => {
      feet(ctx, 62, 32, '#3b4db5', '#1c2766');
      body(ctx, blob(250, 236, 0.9), MONSTERS[9], '#8fa2ff', () => {
        glow(ctx, 0, -60, 150, 'rgba(255, 160, 220, 0.35)', 'rgba(255, 160, 220, 0)');
        for (const [x, y, size, angle] of [[-96, -146, 11, 0.2], [-104, -88, 7, 0.6], [98, -152, 9, 0], [108, -112, 12, 0.4], [0, -212, 11, 0.1]]) draw(ctx, star(x, y, size, size * 0.5, 5, angle), '#ffe680');
      });
    },
  },
  // みんなのまとめ役。雲のような体に、うずまきの角と、3 色の髪。
  10: {
    width: 276,
    height: 250,
    color: '#eadcff',
    edge: '#5b4a86',
    ink: '#55508a',
    bellyY: -68,
    tag: { x: -134, y: -128 },
    face: { y: -172, gap: 44, size: 14, eyes: 'lash', mouth: 'laugh', drop: 22, cheek: '#ff9ec4' },
    limbs: [
      {
        name: 'horn',
        x: 100,
        y: -204,
        reach: 80,
        isPair: true,
        sway: 3,
        speed: 0.6,
        joy: -6,
        paint: (ctx) => horn(ctx, 'M-22 -14C2 -46 52 -44 58 -6C62 26 30 42 14 26C2 12 16 -4 28 4C32 -10 8 -10 -10 16Z', ['M4 -36L12 -12', 'M34 -38L30 -12', 'M58 -12L36 2']),
      },
      {
        name: 'tuft',
        x: 0,
        y: -238,
        reach: 74,
        sway: 6,
        speed: 0.8,
        joy: 0,
        paint: (ctx) => {
          draw(ctx, 'M-36 18C-62 4 -58 -30 -34 -34C-16 -34 -12 -10 -10 14Z', '#ff8fb1', '#5b4a86', 4.5);
          draw(ctx, 'M36 18C62 4 58 -30 34 -34C16 -34 12 -10 10 14Z', '#6cc8ff', '#5b4a86', 4.5);
          draw(ctx, 'M-22 20C-34 -18 -22 -56 0 -60C22 -56 34 -18 22 20Z', '#ffd65c', '#5b4a86', 4.5);
        },
      },
      arm(124, -98, 36, '#eadcff', '#5b4a86', 0.8),
    ],
    paintBody: (ctx) => {
      feet(ctx, 70, 34, '#cdb8f2', '#5b4a86');
      body(ctx, fluff(280, 250, 13, 0.075), MONSTERS[10], '#ffffff');
    },
  },
};

/** 顔。体とは別の絵にして、表情を入れ替える。 */
export function paintFace(ctx: Ctx, number: number, mood: Mood) {
  const { face } = MONSTERS[number];
  const { gap, size, drop } = face;
  for (const side of [-1, 1]) draw(ctx, oval(side * (gap + size * 1.25), drop * 0.72, size * 1.05, size * 0.66), `${face.cheek}99`);
  if (face.brows) for (const side of [-1, 1]) line(ctx, `M${side * (gap - size)} ${-size * 1.95}Q${side * (gap + size * 0.1)} ${-size * 2.5} ${side * (gap + size)} ${-size * 2}`, FACE_INK, 5.5);
  for (const side of [-1, 1]) paintEye(ctx, side * gap, side, face, mood);
  paintMouth(ctx, face, mood);
}

function paintEye(ctx: Ctx, x: number, side: number, { size, eyes }: FaceStyle, mood: Mood) {
  const width = Math.max(4, size * 0.38);
  if (mood === 'joy') {
    line(ctx, `M${x - size * 1.1} ${size * 0.4}Q${x} ${-size * 1.5} ${x + size * 1.1} ${size * 0.4}`, FACE_INK, width + 0.6);
    return;
  }
  if (mood === 'blink') {
    line(ctx, `M${x - size * 1.05} 0Q${x} ${size * 0.8} ${x + size * 1.05} 0`, FACE_INK, width);
    if (eyes === 'lash') line(ctx, `M${x + side * size} 1L${x + side * size * 1.5} ${size * 0.35}`, FACE_INK, width * 0.8);
    return;
  }
  const isWide = mood === 'oh';
  const grow = isWide ? 1.16 : 1;
  const pupil = oval(x, 0, size * grow, size * 1.18 * grow);
  const shine = () => {
    draw(ctx, oval(x - size * 0.3, -size * 0.45, size * 0.4 * grow), '#ffffff');
    draw(ctx, oval(x + size * 0.36, size * 0.48, size * 0.2 * grow), '#ffffff');
  };
  if (eyes === 'star') {
    draw(ctx, pupil, '#17205c');
    draw(ctx, star(x, 0, size * 0.82 * grow, size * 0.4 * grow), '#ffe680');
    draw(ctx, oval(x - size * 0.42, -size * 0.6, size * 0.22), '#ffffff');
    return;
  }
  if ((eyes === 'sleepy' || eyes === 'cool') && !isWide) {
    // 半分閉じたまぶた。cool は外が少し上がり、sleepy は外が下がる。
    const tilt = eyes === 'cool' ? -side * size * 0.12 : side * size * 0.14;
    const lid = -size * (eyes === 'cool' ? 0.5 : 0.1);
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(x - size * 2, lid - tilt);
    ctx.lineTo(x + size * 2, lid + tilt);
    ctx.lineTo(x + size * 2, size * 3);
    ctx.lineTo(x - size * 2, size * 3);
    ctx.clip();
    draw(ctx, pupil, FACE_INK);
    draw(ctx, oval(x - size * 0.3, lid + size * 0.5, size * 0.34), '#ffffff');
    draw(ctx, oval(x + size * 0.36, size * 0.62, size * 0.18), '#ffffff');
    ctx.restore();
    // まぶたの丸みを大きくして、怒って見えないようにする。
    const round = size * (eyes === 'cool' ? 0.22 : 0.62);
    line(ctx, `M${x - size * 1.05} ${lid - tilt * 0.6}Q${x} ${lid - round} ${x + size * 1.05} ${lid + tilt * 0.6}`, FACE_INK, eyes === 'cool' ? width : width * 0.8);
    if (eyes === 'cool') line(ctx, `M${x + side * size * 1.1} ${lid + size * 0.05}L${x + side * size * 1.6} ${lid - size * 0.4}`, FACE_INK, width * 0.85);
    return;
  }
  draw(ctx, pupil, FACE_INK);
  shine();
  if (eyes === 'lash') {
    line(ctx, `M${x + side * size * 0.8} ${-size * 0.75}L${x + side * size * 1.5} ${-size * 1.3}`, FACE_INK, width * 0.85);
    line(ctx, `M${x + side * size} ${-size * 0.25}L${x + side * size * 1.75} ${-size * 0.5}`, FACE_INK, width * 0.85);
  }
}

function openMouth(ctx: Ctx, y: number, half: number, height: number, inside?: () => void) {
  draw(ctx, `M${-half} ${y}Q0 ${y + half * 0.28} ${half} ${y}C${half * 0.95} ${y + height * 1.25} ${-half * 0.95} ${y + height * 1.25} ${-half} ${y}Z`, '#8e2440', FACE_INK, 4, () => {
    draw(ctx, oval(0, y + height * 0.95, half * 0.62, height * 0.42), '#ff7d8e');
    inside?.();
  });
}

function paintMouth(ctx: Ctx, { size, drop, mouth }: FaceStyle, mood: Mood) {
  const y = drop;
  const half = Math.max(12, size * 1.05);
  const teeth = () => {
    for (const side of [-1, 1]) draw(ctx, `M${side * half * 0.75 - 6} ${y - 3}h12l-6 13Z`, '#ffffff');
  };
  if (mood === 'joy') {
    openMouth(ctx, y - 3, half * 1.25, half * 1.25, mouth === 'fang' || mouth === 'grin' ? teeth : undefined);
    return;
  }
  if (mood === 'oh') {
    openMouth(ctx, y - 1, half * 0.72, half * 0.8);
    return;
  }
  const smile = (width: number, depth: number) => line(ctx, `M${-width} ${y}Q0 ${y + depth} ${width} ${y}`, FACE_INK, 4.5);
  if (mouth === 'laugh') openMouth(ctx, y - 3, half * 1.05, half);
  else if (mouth === 'shy') smile(8, 9);
  else if (mouth === 'smile') smile(half * 0.75, 15);
  else if (mouth === 'yawn') draw(ctx, oval(0, y + 5, 8, 10), '#8e2440', FACE_INK, 4, () => draw(ctx, oval(0, y + 13, 7, 6), '#ff7d8e'));
  else if (mouth === 'tongue') {
    draw(ctx, `M1 ${y + 5}C0 ${y + 28} 27 ${y + 28} 25 ${y + 2}Z`, '#ff7d8e', FACE_INK, 4);
    smile(32, 15);
  } else if (mouth === 'fang') {
    draw(ctx, `M7 ${y + 5}L20 ${y + 2}L15 ${y + 17}Z`, '#ffffff', FACE_INK, 3);
    line(ctx, `M-18 ${y + 3}Q4 ${y + 12} 24 ${y - 3}`, FACE_INK, 4.5);
  } else if (mouth === 'grin') openMouth(ctx, y - 5, 34, 26, teeth);
  else line(ctx, `M-20 ${y}Q-10 ${y + 13} 0 ${y}Q10 ${y + 13} 20 ${y}`, FACE_INK, 4.5);
}

/** 止まった姿を、部品も合わせて 1 枚に描く。dots は、点の色を変えるときだけ渡す。 */
export function paintMonster(ctx: Ctx, number: number, { mood = 'calm', dots }: { mood?: Mood; dots?: readonly string[] } = {}) {
  const style = MONSTERS[number];
  const paintLimbs = (isFront: boolean) => {
    for (const limb of style.limbs) {
      if (Boolean(limb.isFront) !== isFront) continue;
      const angle = mood === 'joy' ? (limb.joy * Math.PI) / 180 : 0;
      at(ctx, limb.x, limb.y, () => at(ctx, 0, 0, () => limb.paint(ctx), { angle }));
      if (limb.isPair) at(ctx, -limb.x, limb.y, () => at(ctx, 0, 0, () => limb.paint(ctx), { angle }), { flip: true });
    }
  };
  paintLimbs(false);
  style.paintBody(ctx);
  paintBelly(ctx, number, style.bellyY, tintOf(style));
  paintDots(ctx, dots ?? Array<string>(number).fill(style.ink), 0, style.bellyY);
  paintLimbs(true);
  at(ctx, 0, style.face.y, () => paintFace(ctx, number, mood));
}

/** おなかの縁と、5 つの帯の色 */
export function tintOf({ color }: MonsterStyle) {
  // 白い子だけは、帯が見えるように濃くする。
  return color === MONSTERS[10].color ? '#b79bec' : color;
}

/** 影絵。形だけが分かる。 */
export function paintShadow(ctx: Ctx, number: number, color: string) {
  paintMonster(ctx, number);
  ctx.globalCompositeOperation = 'source-in';
  ctx.fillStyle = color;
  ctx.fillRect(-300, -400, 600, 500);
  ctx.globalCompositeOperation = 'source-over';
}

/** 絵が収まる範囲。足もとの真ん中から、左右と、上と、下 */
export const ART_BOX = { side: 200, top: 330, bottom: 24 };

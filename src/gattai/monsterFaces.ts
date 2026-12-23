import { at, box, type Ctx, draw, fade, line, oval, star } from '../machigai/brush';

// 10 匹の顔。目は、形・大きさ・数・間隔・色・ひとみ・まぶたを、1 匹ずつまったく変えてある。
// 表情も、その子の目のまま作る。喜んだときに、全員が同じ形の目にならないようにする。

const INK = '#33263a';
const WHITE = '#ffffff';

/**
 * 表情。calm はふだん、blink はまばたき、joy は大喜び、oh は相手に気づいたところ、
 * squish は合体の途中で、となりの子とくっついているところ（目は開けたまま、となりを見る）
 */
export type Mood = 'calm' | 'blink' | 'joy' | 'oh' | 'squish';

interface Look {
  mood: Mood;
  /** ひとみを寄せる向き。左が -1、まっすぐが 0、右が 1 */
  aim: number;
}

export interface Face {
  /** 体の中での高さ。顔の絵は、ここを (0, 0) にして描く。 */
  y: number;
  /** 顔が収まる範囲。真ん中から左右と、上と、下。ほおは入れない。 */
  frame: { side: number; top: number; bottom: number };
  /** 見ている向きに顔がずれる大きさ。付けなければ 1 */
  glide?: number;
  paint: (ctx: Ctx, look: Look) => void;
}

const both = (paint: (side: -1 | 1) => void) => {
  paint(-1);
  paint(1);
};

function cheeks(ctx: Ctx, x: number, y: number, size: number, color: string) {
  both((side) => draw(ctx, oval(side * x, y, size, size * 0.62), `${color}99`));
}

/** 光。目を生き生きと見せる。 */
const shine = (ctx: Ctx, x: number, y: number, rx: number, ry = rx) => draw(ctx, oval(x, y, rx, ry), WHITE);

/**
 * 目にかぶさるまぶた。draw の inside で使う。y はふちの高さ、bend はふちの丸み（正なら真ん中が下がる）、tilt は右の下がり方。
 * isLower なら、下から上がってくるまぶた。
 */
function lid(ctx: Ctx, x: number, y: number, half: number, color: string, edge: string, { bend = 0, tilt = 0, width = 4, isLower = false } = {}) {
  const rim = `M${x - half} ${y - tilt}Q${x} ${y + bend * 2} ${x + half} ${y + tilt}`;
  const far = isLower ? 90 : -90;
  draw(ctx, `${rim}V${far}H${x - half}Z`, color);
  line(ctx, rim, edge, width);
}

/** 閉じたまぶたの線。draw の inside で、まぶたの色で塗った目の上に描く。 */
const closed = (ctx: Ctx, x: number, y: number, half: number, edge: string) => line(ctx, `M${x - half} ${y}Q${x} ${y + half * 0.62} ${x + half} ${y}`, edge, 5);

/** 大きく開けた口 */
function openMouth(ctx: Ctx, y: number, half: number, height: number, inside?: () => void) {
  draw(ctx, `M${-half} ${y}Q0 ${y + half * 0.28} ${half} ${y}C${half * 0.95} ${y + height * 1.25} ${-half * 0.95} ${y + height * 1.25} ${-half} ${y}Z`, '#8e2440', INK, 4, () => {
    draw(ctx, oval(0, y + height * 0.95, half * 0.62, height * 0.42), '#ff7d8e');
    inside?.();
  });
}

const smile = (ctx: Ctx, y: number, half: number, depth: number, x = 0) => line(ctx, `M${x - half} ${y}Q${x} ${y + depth} ${x + half} ${y}`, INK, 4.5);

/** 開けた口の中の、とがった歯 */
const teeth = (ctx: Ctx, y: number, half: number) => both((side) => draw(ctx, `M${side * half * 0.68 - 6} ${y - 3}h12l-6 14Z`, WHITE));

// ---- 1: 小さな黒いつぶの目 ----

const seed: Face = {
  y: -88,
  frame: { side: 40, top: -14, bottom: 36 },
  paint: (ctx, { mood, aim }) => {
    cheeks(ctx, 40, 15, 10, '#ff8a5c');
    both((side) => {
      const x = side * 29 + aim * 3;
      if (mood === 'blink') line(ctx, `M${x - 6} 0H${x + 6}`, INK, 5);
      // 喜ぶと、「> <」の形に、ぎゅっとつぶる。
      else if (mood === 'joy') line(ctx, `M${x + side * 7} -8L${x - side * 6} 0L${x + side * 7} 8`, INK, 5);
      else {
        const size = mood === 'oh' ? 9 : 7;
        draw(ctx, oval(x, 0, size), INK);
        shine(ctx, x - size * 0.3, -size * 0.36, size * 0.34);
      }
    });
    if (mood === 'joy' || mood === 'squish') openMouth(ctx, 7, 17, 17);
    else if (mood === 'oh') draw(ctx, oval(0, 15, 6, 7), '#8e2440', INK, 4);
    else openMouth(ctx, 7, 13, 12);
  },
};

// ---- 2: たてに長い、うるうるの目 ----

const bunny: Face = {
  y: -103,
  frame: { side: 42, top: -26, bottom: 38 },
  paint: (ctx, { mood, aim }) => {
    cheeks(ctx, 50, 20, 11, '#ff4f86');
    both((side) => {
      const x = side * 25;
      if (mood === 'blink') {
        line(ctx, `M${x - 14} 6Q${x} 20 ${x + 14} 6`, INK, 5);
        return;
      }
      const grow = mood === 'oh' ? 1.08 : 1;
      const top = -23 * grow;
      draw(ctx, oval(x, 0, 14.5 * grow, 23 * grow), fade(ctx, top, 23, '#5e0f3c', '#d02a78', '#ff9ccb'), INK, 4, () => {
        const near = x + aim * 3;
        if (mood === 'joy') {
          // 喜ぶと、ひとみの中がハートになる。
          at(ctx, x, -1, () => draw(ctx, 'M0 11C-18 -1 -13 -13 -6 -12C-2 -12 0 -8 0 -6C0 -8 2 -12 6 -12C13 -13 18 -1 0 11Z', WHITE), { scale: 0.92 });
          shine(ctx, x + 5, 14, 2.6);
          return;
        }
        if (mood === 'oh') draw(ctx, oval(near, 0, 5, 8), '#4a0b30');
        shine(ctx, near - 3.6, -10, 6.4, 7.6);
        shine(ctx, near + 4.4, 8, 4.2, 4.8);
      });
    });
    if (mood === 'joy' || mood === 'squish') openMouth(ctx, 24, 9, 9);
    else if (mood === 'oh') draw(ctx, oval(0, 27, 4.5, 5.5), '#8e2440', INK, 3.5);
    else line(ctx, 'M-8 24Q-4 31 0 25Q4 31 8 24', INK, 4);
  },
};

// ---- 3: 半分閉じた、ねむい目 ----

const LID_BLUE = '#93d3ff';

const sleepy: Face = {
  y: -111,
  frame: { side: 54, top: -23, bottom: 44 },
  paint: (ctx, { mood, aim }) => {
    cheeks(ctx, 58, 21, 12, '#ff9ab0');
    const isAwake = mood === 'joy' || mood === 'squish';
    both((side) => {
      const x = side * 31;
      const isClosed = mood === 'blink';
      draw(ctx, oval(x, 0, 22, 21), isClosed ? LID_BLUE : WHITE, '#17568f', 4, () => {
        if (isClosed) {
          closed(ctx, x, 4, 21, '#17568f');
          return;
        }
        // ふだんは、重いまぶたの下から、ひとみが下をのぞく。うれしいと目がさめて、びっくりすると全部開く。
        const y = mood === 'calm' ? 7 : 2;
        const near = x + aim * 5;
        const size = { calm: 14, oh: 9, joy: 15, squish: 13 }[mood];
        draw(ctx, oval(near, y, size), '#173a63');
        shine(ctx, near - size * 0.36, mood === 'calm' ? 7 : -3, size * 0.32);
        if (mood !== 'oh') shine(ctx, near + size * 0.4, mood === 'calm' ? 13 : 8, size * 0.17);
        if (mood !== 'oh') lid(ctx, x, isAwake ? -7 : 0, 25, LID_BLUE, '#17568f', { bend: isAwake ? -7 : -3, tilt: side * (isAwake ? 0.5 : 1.5), width: 4.5 });
      });
    });
    if (mood === 'joy' || mood === 'squish') openMouth(ctx, 23, 13, 13);
    else if (mood === 'oh') draw(ctx, oval(0, 28, 6, 7), '#8e2440', INK, 4);
    else smile(ctx, 26, 11, 12);
  },
};

// ---- 4: 頭の上に飛び出した、横長のひとみの目 ----

const frog: Face = {
  y: -146,
  frame: { side: 72, top: -26, bottom: 74 },
  glide: 0.35,
  paint: (ctx, { mood, aim }) => {
    cheeks(ctx, 66, 42, 15, '#ffa05c');
    both((side) => {
      const x = side * 46;
      draw(ctx, oval(x, 0, 25), mood === 'blink' ? '#9be069' : '#fffbe0', '#2c6b1f', 4, () => {
        if (mood === 'blink') {
          closed(ctx, x, 5, 24, '#2c6b1f');
          return;
        }
        const near = x + aim * 6;
        const [rx, ry] = { calm: [17, 11.5], joy: [17, 12.5], squish: [16, 11.5], oh: [11, 11] }[mood];
        const y = mood === 'joy' ? -4 : 1;
        draw(ctx, box(near - rx, y - ry, rx * 2, ry * 2, ry), INK);
        shine(ctx, near - rx * 0.5, y - ry * 0.35, 4.4, 4);
        shine(ctx, near + rx * 0.5, y + ry * 0.35, 2.4);
        // 喜ぶと、下のまぶたが上がって、目が笑う。
        if (mood === 'joy') lid(ctx, x, 19, 28, '#9be069', '#2c6b1f', { bend: -8, width: 4.5, isLower: true });
      });
    });
    if (mood === 'joy' || mood === 'squish') openMouth(ctx, 38, 30, 21);
    else if (mood === 'oh') openMouth(ctx, 42, 13, 14);
    else {
      draw(ctx, 'M3 49C2 73 30 73 28 45Z', '#ff7d8e', INK, 4);
      smile(ctx, 42, 36, 17);
    }
  },
};

// ---- 5: 2 つがくっついた、まんまるの白い目 ----

const lion: Face = {
  y: -130,
  frame: { side: 56, top: -44, bottom: 52 },
  paint: (ctx, { mood, aim }) => {
    cheeks(ctx, 68, 24, 15, '#ff4a3d');
    const size = mood === 'oh' ? 29 : 27;
    both((side) => {
      const x = side * 27;
      draw(ctx, oval(x, 0, size), mood === 'blink' ? '#ffa671' : WHITE, '#7a2408', 4.5, () => {
        if (mood === 'blink') {
          closed(ctx, x, 6, 26, '#7a2408');
          return;
        }
        const near = x - side * 4 + aim * 9;
        if (mood === 'joy') {
          // 喜ぶと、小さなひとみが、もえる星になる。
          draw(ctx, star(x, 1, 20, 10.5), '#ff5a1f', '#b52a00', 3);
          shine(ctx, x - 4, -3, 3.6);
        } else {
          draw(ctx, oval(near, 1, mood === 'oh' ? 6.5 : 11), INK);
          shine(ctx, near - 3.6, -3, mood === 'oh' ? 2.4 : 4);
          if (mood !== 'oh') shine(ctx, near + 4, 5, 2);
        }
      });
    });
    // やる気いっぱいの、太くて短い眉
    const brow = mood === 'calm' || mood === 'blink' ? -34 : -38;
    both((side) => line(ctx, `M${side * 18} ${brow}Q${side * 30} ${brow - 8} ${side * 42} ${brow + 1}`, '#7a2408', 6.5));
    if (mood === 'joy' || mood === 'squish') openMouth(ctx, 32, 19, 15);
    else if (mood === 'oh') openMouth(ctx, 34, 11, 11);
    else openMouth(ctx, 33, 16, 11);
  },
};

// ---- 6: つり上がった、ネコの目 ----

const cat: Face = {
  y: -158,
  frame: { side: 66, top: -28, bottom: 42 },
  paint: (ctx, { mood, aim }) => {
    cheeks(ctx, 74, 23, 14, '#ff86c0');
    both((side) => {
      if (mood === 'blink') {
        line(ctx, `M${side * 16} 9Q${side * 40} 15 ${side * 64} -9`, INK, 5.5);
        return;
      }
      const x = side * 40;
      // 目がしらが下、目じりが上にとがった形。こわくならないように、下を丸くふくらませる。
      const almond = `M${side * 11} 9C${side * 14} -20 ${side * 44} -34 ${side * 72} -23C${side * 68} -2 ${side * 60} 24 ${side * 37} 24C${side * 25} 24 ${side * 14} 20 ${side * 11} 9Z`;
      draw(ctx, almond, fade(ctx, -22, 24, '#ffbe0b', '#fff689'), INK, 4.5, () => {
        const near = x + aim * 8;
        // 本物のネコのように、うれしいと、ひとみがまんまるに広がる。
        const [rx, ry] = { calm: [8.5, 19], joy: [17, 19], squish: [11, 19], oh: [12, 14] }[mood];
        draw(ctx, oval(near, 0, rx, ry), INK);
        shine(ctx, near - rx * 0.3, -7, mood === 'joy' ? 5.6 : 3.4, mood === 'joy' ? 5.6 : 4.6);
        shine(ctx, near + rx * 0.35, 7, mood === 'joy' ? 3 : 1.8);
      });
    });
    if (mood === 'joy' || mood === 'squish') openMouth(ctx, 26, 15, 13, () => teeth(ctx, 26, 15));
    else if (mood === 'oh') openMouth(ctx, 25, 9, 9);
    else {
      draw(ctx, 'M6 32L18 30L13 42Z', WHITE, INK, 3);
      smile(ctx, 27, 20, 13);
    }
  },
};

// ---- 7: 左右の大きさが違う、いたずらな目 ----

const dragon: Face = {
  y: -170,
  frame: { side: 66, top: -34, bottom: 52 },
  paint: (ctx, { mood, aim }) => {
    cheeks(ctx, 72, 29, 14, '#ff9d7a');
    const eye = (x: number, y: number, size: number) => {
      draw(ctx, oval(x, y, size), WHITE, INK, 4.5, () => {
        const near = x + aim * size * 0.25;
        const big = size * (mood === 'oh' ? 0.5 : 0.76);
        draw(ctx, oval(near, y + 1, big), '#ff8a1f');
        draw(ctx, oval(near, y + 1, big * 0.7), INK);
        shine(ctx, near - big * 0.3, y - big * 0.3, big * 0.3);
        shine(ctx, near + big * 0.32, y + big * 0.38, big * 0.15);
      });
    };
    const small = { x: 42, y: 4 };
    if (mood === 'blink') {
      line(ctx, 'M-60 2Q-34 22 -8 2', INK, 5.5);
      line(ctx, `M${small.x - 14} ${small.y + 1}Q${small.x} ${small.y + 11} ${small.x + 14} ${small.y + 1}`, INK, 5);
    } else {
      eye(-34, 0, mood === 'joy' ? 31 : 29);
      // 喜ぶと、小さいほうの目で、ウインクする。
      if (mood === 'joy') line(ctx, `M${small.x - 16} ${small.y + 6}Q${small.x} ${small.y - 18} ${small.x + 16} ${small.y + 6}`, INK, 5.5);
      else eye(small.x, small.y, mood === 'oh' ? 19 : 16);
    }
    // 小さい目の上だけ、眉が上がっている。
    line(ctx, mood === 'joy' ? 'M30 -24Q44 -32 58 -22' : 'M28 -20Q43 -32 59 -24', INK, 5.5);
    const width = mood === 'joy' || mood === 'squish' ? 37 : 32;
    if (mood === 'oh') openMouth(ctx, 35, 13, 11);
    else openMouth(ctx, 31, width, mood === 'joy' || mood === 'squish' ? 22 : 18, () => teeth(ctx, 31, width));
  },
};

// ---- 8: いつも笑っている、弓なりの目 ----

const bear: Face = {
  y: -164,
  frame: { side: 66, top: -20, bottom: 44 },
  paint: (ctx, { mood, aim }) => {
    cheeks(ctx, 60, 20, 16, '#ff8f7a');
    const color = '#4a2610';
    both((side) => {
      const x = side * 41 + aim * 3;
      if (mood === 'blink') line(ctx, `M${x - 19} 3Q${x} -5 ${x + 19} 3`, color, 7);
      // びっくりしたときだけ、つぶらな目が見える。
      else if (mood === 'oh') {
        draw(ctx, oval(x, 0, 9.5, 11), color);
        shine(ctx, x - 3, -4, 3.4);
        line(ctx, `M${x - 13} -20Q${x} -28 ${x + 13} -20`, color, 5);
      } else if (mood === 'joy') {
        // 喜ぶと、弓が太った三日月になって、中がきらっと光る。
        draw(ctx, `M${x - 21} 8C${x - 19} -24 ${x + 19} -24 ${x + 21} 8Q${x} -7 ${x - 21} 8Z`, color, color, 5);
        shine(ctx, x - 7, -9, 4.4, 3);
      } else line(ctx, `M${x - 20} 7Q${x} -21 ${x + 20} 7`, color, 7.5);
    });
    draw(ctx, oval(0, 12, 9, 6.5), color);
    if (mood === 'joy' || mood === 'squish') openMouth(ctx, 23, 16, 14);
    else if (mood === 'oh') openMouth(ctx, 24, 9, 9);
    else line(ctx, 'M-19 22Q-10 35 0 23Q10 35 19 22', color, 4.5);
  },
};

// ---- 9: 夜空がうつる、大きな 1 つ目 ----

/** 三日月。真ん中が (0, 0) */
const MOON = 'M4 -11A11 11 0 1 0 10 7A9 9 0 0 1 4 -11Z';

const night: Face = {
  y: -167,
  frame: { side: 42, top: -36, bottom: 54 },
  paint: (ctx, { mood, aim }) => {
    cheeks(ctx, 62, 28, 16, '#ff8fc4');
    const size = mood === 'oh' ? 36 : 34;
    draw(ctx, oval(0, 0, size + 5, size), mood === 'blink' ? '#7f92f5' : WHITE, '#1c2766', 5, () => {
      if (mood === 'blink') {
        closed(ctx, 0, 6, 38, '#1c2766');
        return;
      }
      const x = aim * 8;
      draw(ctx, oval(x, 0, 28), fade(ctx, -28, 28, '#141a52', '#4a3aa8', '#e27fd0'));
      const isBig = mood === 'joy';
      at(ctx, x - 5, -5, () => draw(ctx, MOON, '#ffe680'), { scale: isBig ? 1.25 : 1.05 });
      for (const [dx, dy, r] of isBig ? [[13, -10, 7], [11, 10, 5], [-13, 14, 4]] : [[12, -9, 5.5], [9, 11, 4], [-11, 15, 3]]) draw(ctx, star(x + dx, dy, r, r * 0.45), WHITE);
      if (mood === 'joy') lid(ctx, 0, 24, 44, '#7f92f5', '#1c2766', { bend: -7, width: 5, isLower: true });
    });
    if (mood === 'joy' || mood === 'squish') openMouth(ctx, 39, 14, 11);
    else if (mood === 'oh') openMouth(ctx, 41, 8, 7);
    else smile(ctx, 42, 12, 12);
  },
};

// ---- 10: 虹の輪の、ふしぎな目 ----

const RAINBOW = ['#ff8fb1', '#ffe066', '#8ce39a', '#6cc8ff'];

const rainbow: Face = {
  y: -174,
  frame: { side: 72, top: -28, bottom: 46 },
  paint: (ctx, { mood, aim }) => {
    cheeks(ctx, 74, 27, 15, '#ff9ec4');
    both((side) => {
      const x = side * 42;
      if (mood === 'joy') {
        // 喜ぶと、目が虹になる。
        const half = `M${x - 29} 15A29 29 0 0 1 ${x + 29} 15H${x + 7}A7 7 0 0 0 ${x - 7} 15Z`;
        draw(ctx, half, RAINBOW[0], '#5b4a86', 4, () => RAINBOW.slice(1).forEach((color, i) => draw(ctx, oval(x, 15, 23.5 - i * 5.5), color)));
        return;
      }
      if (mood === 'blink') {
        draw(ctx, oval(x, 0, 26), '#e6d8fb', '#5b4a86', 4, () => closed(ctx, x, 5, 25, '#5b4a86'));
        return;
      }
      const size = mood === 'oh' ? 28 : 26;
      draw(ctx, oval(x, 0, size), RAINBOW[0], '#5b4a86', 4, () => {
        const near = x + aim * 4;
        RAINBOW.slice(1).forEach((color, i) => draw(ctx, oval(x + ((near - x) * (i + 1)) / 3, 0, size - 5 - i * 4), color));
        draw(ctx, oval(near, 0, mood === 'oh' ? 8 : 11.5), '#43305c');
        shine(ctx, near - 3.8, -4, mood === 'oh' ? 2.6 : 4.2);
        if (mood !== 'oh') shine(ctx, near + 4, 4.6, 2);
      });
    });
    if (mood === 'joy' || mood === 'squish') openMouth(ctx, 24, 18, 16);
    else if (mood === 'oh') openMouth(ctx, 26, 10, 10);
    else openMouth(ctx, 25, 14, 11);
  },
};

export const FACES: Record<number, Face> = { 1: seed, 2: bunny, 3: sleepy, 4: frog, 5: lion, 6: cat, 7: dragon, 8: bear, 9: night, 10: rainbow };

/** 顔。体とは別の絵にして、表情を入れ替える。 */
export function paintFace(ctx: Ctx, number: number, mood: Mood, aim = 0) {
  FACES[number].paint(ctx, { mood, aim });
}

/** 大きさの違う顔を、width x height の枠に、ちょうど収まるように描く。枠の真ん中が (0, 0) */
export function paintFittedFace(ctx: Ctx, number: number, mood: Mood, aim: number, width: number, height: number) {
  const { side, top, bottom } = FACES[number].frame;
  const scale = Math.min(width / (side * 2), height / (bottom - top));
  at(ctx, 0, (-(top + bottom) / 2) * scale, () => paintFace(ctx, number, mood, aim), { scale });
}

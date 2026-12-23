import { at, type Ctx, draw, line, oval } from '../machigai/brush';

// 10 匹の顔。目は、まぶたの線と面、白目、黒目という単純な形だけで、1 匹ずつ描き分ける。
// ひとみの中の絵、色の変化、2 つ以上の光は使わない。表情も、まぶたと黒目と眉と口だけで、その子らしく変える。

const WHITE = '#ffffff';

/**
 * 表情。calm はふだん、blink はまばたき、joy は大喜び、oh は相手に気づいたところ、
 * squish は合体の途中で、となりの子とくっついているところ（目は開けたまま、となりを見る）
 */
export type Mood = 'calm' | 'blink' | 'joy' | 'oh' | 'squish';

interface Look {
  mood: Mood;
  /** 黒目を寄せる向き。左が -1、まっすぐが 0、右が 1 */
  aim: number;
}

export interface Face {
  /** 体の中での高さ。顔の絵は、ここを (0, 0) にして描く。 */
  y: number;
  /** 顔が収まる範囲。真ん中から左右と、上と、下。ほおは入れない。 */
  frame: { side: number; top: number; bottom: number };
  /** 見ている向きに顔がずれる大きさ。付けなければ 1 */
  glide?: number;
  /** 目と眉 */
  paintEyes: (ctx: Ctx, look: Look) => void;
  /** 鼻と口 */
  paintMouth: (ctx: Ctx, mood: Mood) => void;
  cheeks: { x: number; y: number; size: number; color: string };
}

type Side = -1 | 1;

/** 左右の目。右目の形で描き、左は裏返す。paint の中では、x の正が外側（目じりの側）。aim も外側が正。 */
function pair(ctx: Ctx, gap: number, aim: number, paint: (aim: number, side: Side) => void) {
  for (const side of [-1, 1] as const) at(ctx, side * gap, 0, () => paint(aim * side, side), { flip: side === -1 });
}

/** 大きく開けた口 */
function openMouth(ctx: Ctx, y: number, half: number, height: number, edge: string, inside?: () => void) {
  draw(ctx, `M${-half} ${y}Q0 ${y + half * 0.28} ${half} ${y}C${half * 0.95} ${y + height * 1.25} ${-half * 0.95} ${y + height * 1.25} ${-half} ${y}Z`, '#8e2440', edge, 4, () => {
    draw(ctx, oval(0, y + height * 0.95, half * 0.62, height * 0.42), '#ff7d8e');
    inside?.();
  });
}

const roundMouth = (ctx: Ctx, y: number, size: number, edge: string) => draw(ctx, oval(0, y, size, size * 1.15), '#8e2440', edge, 4);

const smile = (ctx: Ctx, y: number, half: number, depth: number, color: string) => line(ctx, `M${-half} ${y}Q0 ${y + depth} ${half} ${y}`, color, 4.5);

/** 開けた口の中の、とがった歯 */
function teeth(ctx: Ctx, y: number, half: number) {
  for (const side of [-1, 1]) draw(ctx, `M${side * half * 0.68 - 6} ${y - 3}h12l-6 14Z`, WHITE);
}

const isGlad = (mood: Mood) => mood === 'joy' || mood === 'squish';

// ---- 1: 点目。小さな点だけを、離して付ける ----

const SEED = '#4a2a10';

const seed: Face = {
  y: -88,
  frame: { side: 40, top: -14, bottom: 36 },
  cheeks: { x: 40, y: 15, size: 10, color: '#ff8a5c' },
  paintEyes: (ctx, { mood, aim }) =>
    pair(ctx, 30, aim, (near) => {
      if (mood === 'blink') line(ctx, 'M-5 1H5', SEED, 4.5);
      // 喜ぶと、「> <」の形に、ぎゅっとつぶる。
      else if (mood === 'joy') line(ctx, 'M7 -8L-6 0L7 8', SEED, 5);
      else if (mood === 'oh') draw(ctx, oval(near * 3, -3, 5, 7.5), SEED);
      else draw(ctx, oval(near * 3, 0, 5.5), SEED);
    }),
  paintMouth: (ctx, mood) => {
    if (mood === 'oh') roundMouth(ctx, 15, 6, SEED);
    else if (isGlad(mood)) openMouth(ctx, 7, 17, 17, SEED);
    else openMouth(ctx, 7, 12, 11, SEED);
  },
};

// ---- 2: たれ目。目じりの下がった太い線と、大きな黒目 ----

const BUNNY = '#5e1638';

const bunny: Face = {
  y: -103,
  frame: { side: 50, top: -28, bottom: 36 },
  cheeks: { x: 52, y: 22, size: 11, color: '#ff4f86' },
  paintEyes: (ctx, { mood, aim }) =>
    pair(ctx, 26, aim, (near, side) => {
      if (mood === 'blink') {
        line(ctx, 'M-13 3Q4 9 19 11', BUNNY, 6);
        return;
      }
      const lift = { calm: 0, joy: -1, oh: -4, squish: -1 }[mood];
      const lid = `M-15 ${-6 + lift}C-11 ${-22 + lift} 12 ${-23 + lift} 20 ${6 + lift}`;
      // 喜ぶと、下まぶたが上がって、黒目の下が丸く隠れる。
      const opening = mood === 'joy' ? `${lid}Q2 -2 -15 8Z` : `${lid}V40H-15Z`;
      draw(ctx, opening, 'rgba(0, 0, 0, 0)', undefined, 0, () => {
        draw(ctx, oval(1 + near * 3, 1 + lift * 0.5, 14, 18), BUNNY);
        draw(ctx, oval(1 + near * 3 - side * 4.5, mood === 'joy' ? -9 : -3.5 + lift * 0.5, 4), WHITE);
      });
      line(ctx, lid, BUNNY, 6.5);
    }),
  paintMouth: (ctx, mood) => {
    if (mood === 'oh') roundMouth(ctx, 26, 4.5, BUNNY);
    else if (isGlad(mood)) openMouth(ctx, 21, 10, 10, BUNNY);
    else line(ctx, 'M-8 22Q-4 29 0 23Q4 29 8 22', BUNNY, 4);
  },
};

// ---- 3: ジト目。まっすぐなまぶたが、黒目を上半分隠す ----

const SLEEPY = '#12375f';

const sleepy: Face = {
  y: -111,
  frame: { side: 56, top: -25, bottom: 42 },
  cheeks: { x: 58, y: 21, size: 12, color: '#ff9ab0' },
  paintEyes: (ctx, { mood, aim }) =>
    pair(ctx, 32, aim, (near) => {
      if (mood === 'blink') {
        line(ctx, 'M-19 6H19', SLEEPY, 6);
        return;
      }
      if (mood === 'calm' || mood === 'squish') {
        const top = mood === 'calm' ? -3 : -8;
        draw(ctx, `M-18 ${top}H18C20 24 -20 24 -18 ${top}Z`, WHITE, SLEEPY, 3.5, () => draw(ctx, oval(near * 6, top + 1, 13), SLEEPY));
        line(ctx, `M-20 ${top}H20`, SLEEPY, 6.5);
        return;
      }
      // 喜ぶと、ぱっちり開く。下まぶたは少し上がる。
      const isJoy = mood === 'joy';
      const lid = 'M-20 1C-20 -29 20 -29 20 1';
      draw(ctx, `${lid}${isJoy ? 'C20 14 -20 14' : 'C20 25 -20 25'} -20 1Z`, WHITE, SLEEPY, 3.5, () => draw(ctx, oval(near * 5, isJoy ? -3 : -1, isJoy ? 12.5 : 7.5), SLEEPY));
      line(ctx, lid, SLEEPY, 6);
    }),
  paintMouth: (ctx, mood) => {
    if (mood === 'oh') roundMouth(ctx, 31, 5.5, SLEEPY);
    else if (isGlad(mood)) openMouth(ctx, 25, 17, 14, SLEEPY);
    else line(ctx, 'M-10 28Q-1 33 11 25', SLEEPY, 4.5);
  },
};

// ---- 4: 飛び出した目。大きな丸い黒目に、まぶたが少しかぶさる ----

const FROG = '#234a1a';
const FROG_LID = '#8fd85f';

const frog: Face = {
  y: -146,
  frame: { side: 72, top: -26, bottom: 74 },
  glide: 0.35,
  cheeks: { x: 66, y: 42, size: 15, color: '#ffa05c' },
  paintEyes: (ctx, { mood, aim }) =>
    pair(ctx, 46, aim, (near) => {
      const isShut = mood === 'blink';
      draw(ctx, oval(0, 0, 25), isShut ? FROG_LID : WHITE, FROG, 4, () => {
        if (isShut) {
          line(ctx, 'M-25 6Q0 17 25 6', FROG, 5);
          return;
        }
        // 喜ぶと、まぶたが全部開いて、黒目がまん中に寄る。
        if (mood === 'joy') draw(ctx, oval(-7, -2, 16.5), FROG);
        else draw(ctx, oval(near * 6, 4, mood === 'oh' ? 9 : 15.5), FROG);
        if (mood === 'joy' || mood === 'oh') return;
        const rim = 'M-26 -8Q2 -19 26 -1';
        draw(ctx, `${rim}V-40H-26Z`, FROG_LID);
        line(ctx, rim, FROG, 5);
      });
    }),
  paintMouth: (ctx, mood) => {
    if (mood === 'oh') openMouth(ctx, 42, 13, 14, FROG);
    else if (isGlad(mood)) openMouth(ctx, 38, 30, 21, FROG);
    else {
      draw(ctx, 'M3 49C2 73 30 73 28 45Z', '#ff7d8e', FROG, 4);
      smile(ctx, 42, 36, 17, FROG);
    }
  },
};

// ---- 5: まんまるの白目に、とても小さな黒目 ----

const LION = '#5c210c';

const lion: Face = {
  y: -130,
  frame: { side: 56, top: -44, bottom: 52 },
  cheeks: { x: 68, y: 26, size: 15, color: '#ff4a3d' },
  paintEyes: (ctx, { mood, aim }) =>
    pair(ctx, 27, aim, (near) => {
      const isShut = mood === 'blink';
      // やる気いっぱいの、太くて短い眉
      const brow = mood === 'calm' || isShut ? -35 : -39;
      line(ctx, `M-8 ${brow}Q3 ${brow - 7} 14 ${brow + 1}`, LION, 6.5);
      draw(ctx, oval(0, 0, 27), isShut ? '#ffa671' : WHITE, LION, 4.5, () => {
        if (isShut) line(ctx, 'M-27 5Q0 20 27 5', LION, 5);
        // 喜ぶと、小さな黒目が、ぐんと大きくなる。
        else if (mood === 'joy') draw(ctx, oval(-4, -1, 13), LION);
        else draw(ctx, oval(-4 + near * 11, 1, mood === 'oh' ? 4 : 6.5), LION);
      });
    }),
  paintMouth: (ctx, mood) => {
    if (mood === 'oh') openMouth(ctx, 35, 11, 11, LION);
    else if (isGlad(mood)) openMouth(ctx, 32, 25, 18, LION);
    else openMouth(ctx, 33, 16, 11, LION);
  },
};

// ---- 6: つり目。目じりに向かって上がる、太いまっすぐなまぶた ----

const CAT = '#3b1a69';

const cat: Face = {
  y: -158,
  frame: { side: 71, top: -45, bottom: 42 },
  cheeks: { x: 74, y: 23, size: 14, color: '#ff86c0' },
  paintEyes: (ctx, { mood, aim }) =>
    pair(ctx, 40, aim, (near) => {
      if (mood === 'blink') {
        line(ctx, 'M-22 8L24 -2', CAT, 6);
        return;
      }
      // 眉を高く上げて、怒って見えないようにする。
      line(ctx, mood === 'calm' ? 'M-9 -33Q4 -41 17 -36' : 'M-9 -37Q4 -46 17 -40', CAT, 5);
      // 喜ぶと、まっすぐだったまぶたが丸くゆるむ。
      const [inner, rest] = { calm: ['-22 -10', 'L27 -20'], joy: ['-25 1', 'C-17 -23 13 -26 26 -9'], oh: ['-23 -5', 'C-18 -25 10 -28 26 -17'], squish: ['-23 -9', 'C-8 -17 12 -22 27 -20'] }[mood];
      const lid = `M${inner}${rest}`;
      draw(ctx, `${lid}C28 27 -18 30 ${inner}Z`, WHITE, CAT, 3.5, () => {
        const size = { calm: 16, joy: 16, oh: 8, squish: 16 }[mood];
        draw(ctx, oval(1 + near * 6, mood === 'joy' ? -2 : 0, size), CAT);
      });
      line(ctx, lid, CAT, 7);
    }),
  paintMouth: (ctx, mood) => {
    if (mood === 'oh') openMouth(ctx, 26, 9, 9, CAT);
    else if (isGlad(mood)) openMouth(ctx, 26, 19, 14, CAT, () => teeth(ctx, 26, 19));
    else openMouth(ctx, 26, 15, 11, CAT, () => draw(ctx, 'M3 24H15L9 38Z', WHITE));
  },
};

// ---- 7: 片方はぱっちり、片方は半分閉じた、いたずらな目 ----

const DRAGON = '#0e4140';
const DRAGON_LID = '#63d9c6';

const dragon: Face = {
  y: -170,
  frame: { side: 66, top: -43, bottom: 52 },
  cheeks: { x: 72, y: 29, size: 14, color: '#ff9d7a' },
  paintEyes: (ctx, { mood, aim }) => {
    const [wide, narrow] = [-36, 38];
    const ball = (x: number, size: number, pupil: number, lidY?: number) => {
      draw(ctx, oval(x, 0, size), WHITE, DRAGON, 4.5, () => {
        draw(ctx, oval(x + aim * 6, 1, pupil), DRAGON);
        if (lidY === undefined) {
          draw(ctx, oval(x + aim * 6 - pupil * 0.35, -pupil * 0.35, 3.6), WHITE);
          return;
        }
        const rim = `M${x - 30} ${lidY + 3}L${x + 30} ${lidY - 3}`;
        draw(ctx, `${rim}V-40H${x - 30}Z`, DRAGON_LID);
        line(ctx, rim, DRAGON, 6);
      });
    };
    if (mood === 'blink') {
      line(ctx, `M${wide - 23} 4Q${wide} 18 ${wide + 23} 4M${narrow - 22} 6Q${narrow} 14 ${narrow + 22} 6`, DRAGON, 5.5);
    } else {
      ball(wide, 25, mood === 'oh' ? 10 : 15);
      // 喜ぶと、半分閉じていたほうで、ウインクする。
      if (mood === 'joy') line(ctx, `M${narrow - 21} 8Q${narrow - 2} -18 ${narrow + 21} 4`, DRAGON, 6.5);
      else ball(narrow, 23, mood === 'oh' ? 10 : 14, mood === 'oh' ? -9 : 0);
    }
    line(ctx, mood === 'calm' || mood === 'blink' ? 'M24 -31Q42 -42 59 -29' : 'M24 -34Q42 -46 59 -32', DRAGON, 6);
  },
  paintMouth: (ctx, mood) => {
    if (mood === 'oh') openMouth(ctx, 35, 13, 11, DRAGON);
    else if (isGlad(mood)) openMouth(ctx, 31, 37, 22, DRAGON, () => teeth(ctx, 31, 37));
    else openMouth(ctx, 32, 30, 17, DRAGON, () => teeth(ctx, 32, 30));
  },
};

// ---- 8: 糸目。ほぼまっすぐな、細い 1 本線 ----

const BEAR = '#4a2610';

const bear: Face = {
  y: -164,
  frame: { side: 66, top: -20, bottom: 44 },
  cheeks: { x: 60, y: 20, size: 16, color: '#ff8f7a' },
  paintEyes: (ctx, { mood, aim }) =>
    pair(ctx, 40, aim, (near) => {
      const x = near * 3;
      if (mood === 'blink') line(ctx, `M${x - 15} 3H${x + 15}`, BEAR, 5);
      // 喜ぶと、線が弓なりに曲がる。
      else if (mood === 'joy') line(ctx, `M${x - 20} 7Q${x} -20 ${x + 20} 7`, BEAR, 6);
      // びっくりしたときだけ、細く開く。
      else if (mood === 'oh') draw(ctx, oval(x, 0, 6, 9), BEAR);
      else line(ctx, `M${x - 20} 0Q${x} -4 ${x + 20} 1`, BEAR, 5.5);
    }),
  paintMouth: (ctx, mood) => {
    draw(ctx, oval(0, 12, 9, 6.5), BEAR);
    if (mood === 'oh') openMouth(ctx, 24, 9, 9, BEAR);
    else if (isGlad(mood)) openMouth(ctx, 23, 16, 14, BEAR);
    else line(ctx, 'M-19 22Q-10 35 0 23Q10 35 19 22', BEAR, 4.5);
  },
};

// ---- 9: 大きな 1 つ目。厚いまぶたと、二重の線 ----

const NIGHT = '#1a2360';
const NIGHT_LID = '#7f92f5';

const night: Face = {
  y: -167,
  frame: { side: 46, top: -36, bottom: 54 },
  cheeks: { x: 64, y: 28, size: 16, color: '#ff8fc4' },
  paintEyes: (ctx, { mood, aim }) =>
    draw(ctx, oval(0, 0, 43, 34), mood === 'blink' ? NIGHT_LID : WHITE, NIGHT, 5, () => {
      if (mood === 'blink') {
        line(ctx, 'M-46 6Q0 28 46 6', NIGHT, 6);
        return;
      }
      draw(ctx, oval(aim * 10, mood === 'joy' ? 0 : 5, mood === 'oh' ? 13 : 22), NIGHT);
      const lid = { calm: -6, joy: -17, oh: -20, squish: -12 }[mood];
      const rim = `M-48 ${lid + 10}Q0 ${lid - 14} 48 ${lid + 10}`;
      draw(ctx, `${rim}V-50H-48Z`, NIGHT_LID);
      line(ctx, rim, NIGHT, 6.5);
      line(ctx, `M-38 ${lid - 4}Q0 ${lid - 24} 38 ${lid - 4}`, NIGHT, 3);
      if (mood !== 'joy') return;
      // 喜ぶと、下まぶたがふっくら上がる。
      draw(ctx, 'M-48 31Q0 4 48 31V50H-48Z', NIGHT_LID);
      line(ctx, 'M-48 31Q0 4 48 31', NIGHT, 5);
    }),
  paintMouth: (ctx, mood) => {
    if (mood === 'oh') openMouth(ctx, 41, 8, 7, NIGHT);
    else if (isGlad(mood)) openMouth(ctx, 40, 14, 11, NIGHT);
    else smile(ctx, 42, 13, 12, NIGHT);
  },
};

// ---- 10: ふせ目。大きくかぶさるまぶたと、短いまつげ ----

const CLOUD = '#46396e';
const CLOUD_LID = '#ece0fd';

const cloud: Face = {
  y: -174,
  frame: { side: 77, top: -28, bottom: 46 },
  cheeks: { x: 74, y: 29, size: 15, color: '#ff9ec4' },
  paintEyes: (ctx, { mood, aim }) =>
    pair(ctx, 41, aim, (near) => {
      // 喜ぶと、ふせていた目を上げて、こちらを見る。
      if (mood === 'joy' || mood === 'oh') {
        const lid = 'M-23 1C-18 -25 14 -26 24 -3';
        draw(ctx, `${lid}C20 26 -18 26 -23 1Z`, WHITE, CLOUD, 3, () => draw(ctx, oval(near * 5, 0, mood === 'joy' ? 15 : 8), CLOUD));
        line(ctx, `${lid}L33 -7M20 -12L28 -18`, CLOUD, 5.5);
        return;
      }
      const isShut = mood === 'blink';
      const y = { calm: 3, blink: 9, squish: -3 }[mood];
      const rim = `M-26 ${y - 1}Q0 ${y + 13} 24 ${y}`;
      draw(ctx, oval(0, 0, 24, 21), isShut ? CLOUD_LID : WHITE, CLOUD, 3, () => {
        if (!isShut) draw(ctx, oval(near * 6, 7, 13), CLOUD);
        draw(ctx, `${rim}V-40H-26Z`, CLOUD_LID);
      });
      line(ctx, `M-23 ${y}Q0 ${y + 13} 23 ${y}L33 ${y + 1}M20 ${y + 3}L29 ${y + 10}`, CLOUD, 5.5);
    }),
  paintMouth: (ctx, mood) => {
    if (mood === 'oh') openMouth(ctx, 28, 9, 9, CLOUD);
    else if (isGlad(mood)) openMouth(ctx, 27, 17, 15, CLOUD);
    else smile(ctx, 32, 11, 11, CLOUD);
  },
};

export const FACES: Record<number, Face> = { 1: seed, 2: bunny, 3: sleepy, 4: frog, 5: lion, 6: cat, 7: dragon, 8: bear, 9: night, 10: cloud };

/** 顔。体とは別の絵にして、表情を入れ替える。 */
export function paintFace(ctx: Ctx, number: number, mood: Mood, aim = 0) {
  const { cheeks, paintEyes, paintMouth } = FACES[number];
  for (const side of [-1, 1]) draw(ctx, oval(side * cheeks.x, cheeks.y, cheeks.size, cheeks.size * 0.62), `${cheeks.color}99`);
  paintEyes(ctx, { mood, aim });
  paintMouth(ctx, mood);
}

/** 大きさの違う顔を、width x height の枠に、ちょうど収まるように描く。枠の真ん中が (0, 0) */
export function paintFittedFace(ctx: Ctx, number: number, mood: Mood, aim: number, width: number, height: number) {
  const { side, top, bottom } = FACES[number].frame;
  const scale = Math.min(width / (side * 2), height / (bottom - top));
  at(ctx, 0, (-(top + bottom) / 2) * scale, () => paintFace(ctx, number, mood, aim), { scale });
}

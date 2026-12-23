import { at, blinking, box, type Ctx, draw, face, fade, glow, groundShadow, INK, line, moving, oval, round, star } from '../brush';
import { bend, drift, joy, ramp, stretch, swing, turn } from '../motion';
import { ART_HEIGHT, ART_WIDTH, type Picture, spot } from './picture';

// 「うみ」。上は波の上、下は海の中。生きものを大きく描いて、違いが見つけやすい絵にする。

export const umi: Picture = {
  id: 'umi',
  name: 'うみ',
  count: 3,
  spots: [
    spot('sunglasses', 'exists', 32, 45, 84, 31),
    spot('spout', 'exists', 148, 26, 132, 94),
    spot('sail', 'color', 437, 21, 112, 88),
    spot('gull', 'count', 691, 12, 104, 58),
    spot('turtle', 'direction', 567, 160, 186, 117),
    spot('school', 'count', 403, 223, 118, 78),
    spot('puffer', 'size', 33, 305, 134, 130),
    spot('octopus-hat', 'exists', 274, 292, 71, 70),
    spot('clownfish', 'color', 444, 334, 138, 93),
    spot('jellyfish', 'position', 672, 275, 96, 198),
    spot('coral', 'color', 18, 459, 112, 117),
    spot('crab', 'shape', 161, 461, 164, 122),
    spot('chest', 'shape', 377, 442, 128, 82),
    spot('starfish', 'shape', 542, 499, 87, 86),
    spot('weed', 'size', 643, 435, 42, 142),
  ],
  paint(ctx, isChanged) {
    paintBackground(ctx);
    at(ctx, 74, 68, () => paintSun(ctx, isChanged('sunglasses')));
    paintCloud(ctx, 344, 50, 0.9);
    paintCloud(ctx, 604, 30, 0.55);
    paintGull(ctx, 654, 88, 0.95, 0);
    if (!isChanged('gull')) paintGull(ctx, 744, 48, 0.95, 0.3);
    at(ctx, 490, 112, () => paintBoat(ctx, isChanged('sail')));
    at(ctx, 200, 200, () => paintWhale(ctx, !isChanged('spout')));
    paintSea(ctx);
    paintSchool(ctx, isChanged('school') ? 2 : 5);
    at(ctx, 660, 216, () => paintTurtle(ctx), { flip: isChanged('turtle') });
    at(ctx, 97, 370, () => paintPuffer(ctx), { scale: isChanged('puffer') ? 0.56 : 1 });
    paintSand(ctx);
    paintWeeds(ctx, isChanged('weed'));
    at(ctx, 80, 566, () => paintCoral(ctx, isChanged('coral')));
    at(ctx, 306, 402, () => paintOctopus(ctx, isChanged('octopus-hat')));
    at(ctx, 512, 382, () => paintClownfish(ctx, isChanged('clownfish')));
    at(ctx, 720, isChanged('jellyfish') ? 402 : 336, () => paintJellyfish(ctx));
    at(ctx, 243, 530, () => paintCrab(ctx, isChanged('crab')));
    at(ctx, 441, 520, () => paintChest(ctx, !isChanged('chest')));
    paintStarfishOrShell(ctx, isChanged('starfish'));
    at(ctx, 738, 548, () => paintClam(ctx));
    paintBubbles(ctx);
  },
};

const WATER_Y = 142;

function paintBackground(ctx: Ctx) {
  draw(ctx, box(0, 0, ART_WIDTH, 160), fade(ctx, 0, 150, '#8fdcff', '#e6f9ff'));
  draw(ctx, box(0, WATER_Y, ART_WIDTH, ART_HEIGHT), fade(ctx, WATER_Y, ART_HEIGHT, '#5fd6e6', '#29a9d8', '#1c78bd'));
  // 水の中に差しこむ光
  for (const [x, width] of [[60, 60], [250, 90], [470, 60], [640, 110]]) {
    draw(ctx, `M${x} 142h${width}l-90 380h-${width * 1.5}z`, fade(ctx, WATER_Y, 520, 'rgba(255,255,255,0.28)', 'rgba(255,255,255,0)'));
  }
  // 遠くの岩かげ
  draw(ctx, 'M0 420C50 360 100 400 130 440C180 400 230 410 260 460L270 600H0Z', 'rgba(20, 92, 160, 0.45)');
  draw(ctx, 'M800 400C750 350 700 380 680 430C640 400 590 420 570 480L560 600H800Z', 'rgba(20, 92, 160, 0.4)');
  draw(ctx, 'M300 600C330 480 390 470 430 520C470 460 530 470 560 600Z', 'rgba(20, 92, 160, 0.25)');
}

/** 波の手前の水。くじらと船の下を、少しだけ隠す。左右に動いてもふちが見えないように、絵の外まで描く。 */
function paintSea(ctx: Ctx) {
  const wave = `M-100 146Q-75 130 -50 146${'t50 0'.repeat(18)}`;
  moving([drift(3, 12, 0), drift(2, 0, 2)], () => {
    draw(ctx, `${wave}V176q-25 14 -50 0${'t-50 0'.repeat(18)}Z`, 'rgba(120, 226, 240, 0.75)');
    line(ctx, wave, '#ffffff', 6);
  });
}

function paintSun(ctx: Ctx, hasSunglasses: boolean) {
  glow(ctx, 0, 0, 100, 'rgba(255, 236, 130, 0.8)', 'rgba(255, 236, 130, 0)');
  moving([swing(3, 0, 0, 5), joy('sunglasses', 0, 40, 0.13)], () => {
    moving(swing(1, 0, 0, 24), () => draw(ctx, star(0, 0, 58, 44, 14), '#ffb327', '#f08a00', 3));
    draw(ctx, oval(0, 0, 40), '#ffd94a', '#f08a00', 4, () => round(ctx, 0, 0, 40));
    face(ctx, 0, -5, 15, { size: 6, mouth: 'laugh', drop: 15 });
    if (!hasSunglasses) return;
    line(ctx, 'M-38 -10H38', INK, 6);
    for (const side of [-1, 1]) {
      draw(ctx, box(side * 18 - 16, -20, 32, 25, [6, 6, 13, 13]), '#2b2440', INK, 4);
      line(ctx, `M${side * 18 - 7} -12l6 9`, 'rgba(255,255,255,0.75)', 4);
    }
  });
}

export function paintCloud(ctx: Ctx, x: number, y: number, scale: number) {
  at(ctx, x, y, () => moving(drift(1, 9, 0, x / 800), () => {
    draw(ctx, 'M-52 26C-78 26 -78 -8 -50 -8C-48 -36 -8 -42 4 -20C22 -34 50 -22 46 -2C74 -4 76 26 50 26Z', '#ffffff', undefined, 0, () => {
      draw(ctx, oval(0, 36, 80, 18), 'rgba(120, 180, 220, 0.35)');
    });
  }), { scale });
}

function paintGull(ctx: Ctx, x: number, y: number, scale: number, phase: number) {
  // 羽の先ほど、大きく上げ下げする。
  const flap = bend((p, wave) => void (p.y += 7 * wave(6, phase) * ramp(Math.abs(p.x - 2), 12, 50) * ramp(-p.y, -6, 12)), 22);
  at(ctx, x, y, () => moving([flap, drift(3, 3, 4, phase), joy('gull', 0, 20, 0.15)], () => {
    draw(ctx, 'M-6 -2C-20 -34 -44 -34 -52 -22C-34 -24 -22 -8 -14 6ZM8 -4C14 -34 38 -40 50 -28C32 -28 24 -10 18 6Z', '#ffffff', '#3f566e', 5);
    draw(ctx, 'M-22 6C-16 -10 16 -12 26 -2L36 2L26 8C20 22 -8 22 -14 12L-34 14Z', '#ffffff', '#3f566e', 5);
    draw(ctx, 'M25 -2L40 3L25 8Z', '#ffa21f', '#b86a00', 2);
    draw(ctx, oval(17, 1, 3.4), INK);
  }), { scale });
}

function paintBoat(ctx: Ctx, isRed: boolean) {
  moving([swing(3, 0, 40, 2.5), drift(4, 0, 2.5), joy('sail', 0, 50, 0.07)], () => {
    line(ctx, 'M0 10V-94', '#8a5227', 7);
    const [cloth, edge] = isRed ? ['#e8353f', '#9c1722'] : ['#fffdf2', '#b59a6a'];
    draw(ctx, 'M7 -88C42 -62 56 -30 56 -6H7Z', cloth, edge, 4, () => draw(ctx, 'M7 -6L60 -6L60 -100Z', 'rgba(40, 20, 70, 0.08)'));
    draw(ctx, 'M-7 -74C-38 -52 -50 -28 -50 -6H-7Z', cloth, edge, 4);
    draw(ctx, 'M-66 6H66C62 30 46 48 30 52H-32C-48 46 -62 28 -66 6Z', '#f59b3f', '#a3540f', 4, () => {
      draw(ctx, box(-80, 16, 160, 10), '#ffffff');
      draw(ctx, box(-80, 34, 160, 30), 'rgba(120, 50, 10, 0.22)');
    });
  });
}

function paintWhale(ctx: Ctx, hasSpout: boolean) {
  // しっぽは、付け根から先へ向かって大きくふる。
  const tail = bend((p, wave) => turn(p, -84, 0, 13 * wave(3, 0.2) * ramp(-p.x, 74, 140)));
  moving([tail, swing(2, 0, 0, 1.6), drift(3, 0, 4), joy('spout', 0, 70, 0.07)], () => {
    if (hasSpout) {
      at(ctx, 14, -84, () => {
        // 潮は、ふき上がる高さと、先の開き方が変わる。
        const spray = bend((p, wave) => {
          p.y = 6 + (p.y - 6) * (1 + 0.07 * wave(4));
          p.x *= 1 + 0.08 * wave(4, 0.15) * ramp(-p.y, 30, 80);
        });
        moving(spray, () => {
          draw(ctx, 'M-8 6C-6 -26 -12 -46 -30 -52C-50 -58 -58 -40 -52 -28C-66 -34 -66 -62 -44 -74C-22 -84 -4 -72 0 -56C4 -72 24 -84 44 -74C66 -62 66 -34 52 -28C58 -40 50 -58 30 -52C12 -46 6 -26 8 6Z', '#ffffff', '#1f78ad', 5);
          for (const [x, y] of [[-24, -34], [25, -32], [0, -80]]) draw(ctx, oval(x, y, 5, 7), '#ffffff', '#1f78ad', 3);
        });
      });
    }
    // しっぽ
    draw(ctx, 'M-104 4C-134 -10 -146 -36 -142 -58C-128 -60 -116 -50 -112 -38C-104 -52 -88 -58 -76 -52C-76 -32 -84 -16 -70 0Z', '#3d7fd1', '#1f4b8e', 5);
    const body = 'M-108 6C-92 -44 -40 -82 26 -80C92 -78 122 -40 120 4C118 52 70 76 6 74C-56 72 -100 46 -108 6Z';
    draw(ctx, body, fade(ctx, -80, 76, '#5fa4ee', '#3a78cc'), '#1f4b8e', 5, () => {
      draw(ctx, 'M-60 60C-10 40 60 44 130 14V100H-60Z', '#eaf6ff');
      for (const x of [-20, 4, 28, 52, 76]) line(ctx, `M${x} ${50 - (x + 20) * 0.1}q-8 16 -6 34`, '#a9cdea', 4);
      draw(ctx, oval(-10, -58, 34, 9, -0.35), 'rgba(255,255,255,0.35)');
    });
    line(ctx, 'M66 22C84 34 102 28 114 14', INK, 5);
    blinking(ctx, 0, 0.1, [[74, 10]], () => {
      draw(ctx, oval(74, 0, 9, 11), INK);
      draw(ctx, oval(71, -4, 3.6), '#ffffff');
    });
    draw(ctx, oval(56, 18, 11, 7), 'rgba(255, 110, 130, 0.55)');
    moving(swing(3, 0, 28, 9), () => draw(ctx, 'M10 30C4 58 -18 74 -40 70C-36 52 -26 36 -14 26Z', '#4f91de', '#1f4b8e', 4));
  });
}

function paintSchool(ctx: Ctx, count: number) {
  // 数が減るときは、右の 3 匹がいなくなる。
  const places = [[356, 256], [392, 292], [426, 240], [456, 284], [490, 248]];
  places.slice(0, count).forEach(([x, y], i) => {
    // しっぽをふりながら、そろって進んだり下がったりする。
    const wag = bend((p, wave) => void (p.x = 12 + (p.x - 12) * (1 + 0.28 * wave(9, i * 0.23) * ramp(p.x, 11, 20))), 18);
    at(ctx, x, y, () => moving([wag, drift(3, 7, 0), drift(4, 0, 3, i * 0.17), joy('school', 0, 14)], () => {
      draw(ctx, 'M12 0L28 -14V14Z', '#d42a3c', '#6e0f1c', 3);
      draw(ctx, oval(0, 0, 20, 14), '#ee3f4d', '#6e0f1c', 3, () => draw(ctx, box(2, -20, 7, 40), '#ffd3c9'));
      draw(ctx, oval(-9, -2, 4.5), '#ffffff');
      draw(ctx, oval(-10, -2, 2.6), INK);
    }));
  });
}

function paintTurtle(ctx: Ctx) {
  // 前足と後ろ足は互い違いに水をかき、首は少し上下する。
  const paddle = bend((p, wave) => {
    p.x += 9 * wave(4, p.x < -30 ? 0.5 : 0) * ramp(p.y, 26, 58);
    turn(p, 40, 14, 5 * wave(2, 0.1) * ramp(p.x, 38, 62));
  });
  moving([paddle, swing(2, 0, 0, 2.5), drift(4, 0, 3), joy('turtle', 0, 56, 0.12)], () => {
    // 右の前足と後ろ足、しっぽ
    draw(ctx, 'M-60 16L-86 26L-62 28Z', '#7cc452', '#3b7a25', 4);
    draw(ctx, 'M26 26C38 46 34 58 18 58C6 54 0 40 4 28Z', '#8fd461', '#3b7a25', 4);
    draw(ctx, 'M-34 24C-36 46 -50 54 -64 48C-64 36 -56 24 -46 18Z', '#8fd461', '#3b7a25', 4);
    // 頭
    draw(ctx, 'M40 14C40 -16 58 -28 74 -26C92 -24 94 0 82 12C70 24 52 28 40 24Z', '#a3e070', '#3b7a25', 4);
    blinking(ctx, -8, 0.55, [[74, 7]], () => {
      draw(ctx, oval(74, -8, 6, 7.5), INK);
      draw(ctx, oval(72, -11, 2.5), '#ffffff');
    });
    draw(ctx, oval(66, 6, 6, 4), 'rgba(255, 110, 110, 0.55)');
    line(ctx, 'M74 8Q82 9 86 2', INK, 3.5);
    // こうら
    draw(ctx, 'M-66 24C-62 -32 -28 -54 4 -52C34 -50 52 -20 52 24Q-8 36 -66 24Z', '#c97b3a', '#7a3f12', 5, () => {
      for (const d of ['M-18 -26H18L30 -2L16 20H-20L-32 -2Z', 'M-70 -34L-36 -30L-46 -4L-70 6Z', 'M34 -34L62 -30V8L42 0Z', 'M-46 6L-34 26H-66Z', 'M44 8L30 26H60Z']) draw(ctx, d, '#eeb06a', '#7a3f12', 3);
      draw(ctx, 'M-80 8C-30 30 30 28 70 6V50H-80Z', 'rgba(90, 30, 30, 0.2)');
    });
    draw(ctx, 'M-6 22C10 34 12 50 2 58C-14 56 -26 44 -26 26Z', '#8fd461', '#3b7a25', 4);
  });
}

function paintPuffer(ctx: Ctx) {
  const wag = bend((p, wave) => void (p.x = 48 + (p.x - 48) * (1 + 0.25 * wave(8) * ramp(p.x, 48, 62))));
  moving([wag, stretch(3, 0, 0, 0.045, 0.045), drift(4, 0, 4, 0.3), joy('puffer', 0, 46, 0.15)], () => {
    // とげ
    draw(ctx, star(0, 0, 62, 48, 18), '#f3b32c', '#a86400', 3);
    draw(ctx, 'M48 -8C62 -24 70 -18 66 0C70 18 62 24 48 8Z', '#ffd968', '#a86400', 3);
    draw(ctx, oval(0, 0, 50, 48), '#ffd34d', '#a86400', 4, () => {
      draw(ctx, oval(0, 36, 48, 28), '#fff6db');
      for (const [x, y] of [[-24, -34], [4, -40], [28, -28]]) draw(ctx, oval(x, y, 6, 4), '#e39a1b');
    });
    blinking(ctx, -7, 0.35, [[-24, 12], [24, 12]], () => {
      draw(ctx, oval(-24, -8, 13, 14), '#ffffff', INK, 3);
      draw(ctx, oval(24, -8, 13, 14), '#ffffff', INK, 3);
      draw(ctx, oval(-22, -6, 7, 8), INK);
      draw(ctx, oval(22, -6, 7, 8), INK);
    });
    draw(ctx, oval(0, 18, 8, 7), '#c2394f', INK, 3);
    draw(ctx, oval(-32, 14, 8, 5), 'rgba(255, 90, 90, 0.5)');
    draw(ctx, oval(32, 14, 8, 5), 'rgba(255, 90, 90, 0.5)');
  });
}

function paintSand(ctx: Ctx) {
  draw(ctx, 'M0 520C90 480 170 500 260 506C360 512 420 486 520 500C620 514 700 486 800 508V600H0Z', fade(ctx, 490, 600, '#ffe9b0', '#f0c67c'));
  line(ctx, 'M0 520C90 480 170 500 260 506C360 512 420 486 520 500C620 514 700 486 800 508', '#fff6d6', 6);
  for (const [x, y] of [[150, 590], [330, 582], [530, 590], [690, 590]]) line(ctx, `M${x - 26} ${y}q13 -9 26 0t26 0`, 'rgba(190, 130, 60, 0.4)', 4);
  for (const [x, y, r] of [[338, 552, 5], [352, 560, 4], [520, 560, 4], [646, 562, 5]]) draw(ctx, oval(x, y, r, r * 0.7), '#d9a55c');
}

function paintWeeds(ctx: Ctx, isShort: boolean) {
  const weed = (x: number, height: number, color: string, edge: string) => {
    const y = (ratio: number) => 574 - height * ratio;
    // 根もとから先へ、ゆれが伝わっていく。
    const wavy = bend((p, wave) => {
      const ratio = Math.max((574 - p.y) / height, 0);
      p.x += (4 + height * 0.05) * ratio * wave(3, x / 300 - ratio * 0.35);
    }, 20);
    moving([wavy, joy('weed', x, 574, 0.12)], () => draw(
      ctx,
      `M${x - 12} ${y(0)}C${x - 28} ${y(0.25)} ${x} ${y(0.45)} ${x - 14} ${y(0.7)}C${x - 16} ${y(0.85)} ${x - 6} ${y(0.95)} ${x + 2} ${y(1)}` +
        `C${x + 8} ${y(0.9)} ${x + 18} ${y(0.85)} ${x + 14} ${y(0.7)}C${x + 28} ${y(0.45)} ${x} ${y(0.25)} ${x + 12} ${y(0)}Z`,
      color,
      edge,
      4,
    ));
  };
  weed(664, isShort ? 62 : 136, '#3fbf6a', '#1a7440');
  weed(152, 74, '#2fa86a', '#17683e');
}

function paintCoral(ctx: Ctx, isPale: boolean) {
  const sway = bend((p, wave) => void (p.x += 4 * wave(2, p.y / 300) * ramp(-p.y, 0, 100)));
  const [color, edge, dot] = isPale ? ['#fff0a3', '#b88a1a', '#e0bb4a'] : ['#e8447c', '#96164a', '#ff9dbd'];
  moving([sway, joy('coral', 0, 6, 0.12)], () => {
    draw(ctx, 'M-16 6C-14 -14 -18 -26 -34 -30C-58 -34 -62 -54 -56 -72C-52 -82 -40 -80 -39 -69C-38 -56 -34 -50 -24 -50C-20 -66 -20 -84 -12 -98C-6 -106 8 -104 9 -92C8 -78 4 -66 6 -52C18 -52 24 -60 25 -74C26 -86 42 -88 45 -76C48 -58 44 -38 28 -30C16 -24 14 -12 18 6Z', color, edge, 5, () => {
      draw(ctx, 'M10 -110C2 -60 0 -30 4 10H60V-110Z', 'rgba(40, 20, 70, 0.12)');
    });
    for (const [x, y] of [[-46, -62], [-32, -40], [-2, -88], [-8, -60], [-4, -30], [2, -10], [34, -66], [24, -42]]) draw(ctx, oval(x, y, 4), dot);
  });
}

function paintOctopus(ctx: Ctx, hasHat: boolean) {
  const color = '#a566e0';
  const edge = '#5c2a94';
  // 足は、先ほど大きく、1 本ずつずれてくねる。
  const wriggle = bend((p, wave) => {
    const far = ramp(Math.hypot(p.x, p.y - 24), 34, 80) * ramp(p.y, 0, 16);
    p.y += 7 * far * wave(4, p.x / 160) * ramp(Math.abs(p.x), 30, 60);
    p.x += 6 * far * wave(4, p.x / 90 + 0.2);
  }, 22);
  moving([wriggle, stretch(2, 0, 46, 0.02, 0.035), drift(3, 0, 3, 0.6), joy('octopus-hat', 0, 60, 0.12)], () => {
    for (const d of [
      'M-34 20C-52 34 -76 30 -76 14C-76 4 -88 6 -88 18C-86 44 -52 54 -26 40Z',
      'M34 20C52 34 76 30 76 14C76 4 88 6 88 18C86 44 52 54 26 40Z',
      'M-28 30C-34 52 -56 50 -58 62C-52 72 -22 66 -10 38Z',
      'M28 30C34 52 56 50 58 62C52 72 22 66 10 38Z',
      'M-14 34C-16 56 -20 62 -16 72C-6 76 2 62 2 36Z',
      'M14 34C14 56 22 60 20 70C10 78 -2 62 -2 36Z',
    ]) draw(ctx, d, color, edge, 4);
    draw(ctx, 'M-46 6C-56 -44 -30 -66 0 -66C30 -66 56 -44 46 6C42 36 22 46 0 46C-22 46 -42 36 -46 6Z', '#b87aee', edge, 5, () => round(ctx, 0, -10, 52, 56));
    face(ctx, 0, -6, 20, { size: 8.5, mouth: 'laugh', drop: 18, blinkAt: 0.75 });
    if (!hasHat) return;
    at(ctx, 2, -56, () => {
      draw(ctx, 'M-26 4L0 -42L28 4Z', '#ffd43b', '#b06a00', 4, () => {
        draw(ctx, 'M-30 -4L20 -30L24 -18L-26 14Z', '#ef4458');
      });
      draw(ctx, oval(0, -42, 9), '#ffffff', '#b06a00', 3);
      draw(ctx, oval(1, 5, 32, 7), '#ef4458', '#9c1722', 4);
    }, { angle: -0.08 });
  });
}

function paintClownfish(ctx: Ctx, isBlue: boolean) {
  const [color, fin, edge] = isBlue ? ['#2c50c8', '#4b7cf0', '#14265f'] : ['#ff8b2b', '#ffa94d', '#9c3f06'];
  const wag = bend((p, wave) => void (p.x = 42 + (p.x - 42) * (1 + 0.25 * wave(8) * ramp(p.x, 42, 58))));
  moving([wag, drift(2, 5, 0, 0.4), drift(3, 0, 4, 0.2), joy('clownfish', 0, 40, 0.15)], () => {
    draw(ctx, 'M42 0C54 -30 70 -28 66 -4C70 26 56 30 42 6Z', fin, edge, 4);
    draw(ctx, 'M-14 -30C0 -54 30 -46 34 -22Z', fin, edge, 4);
    draw(ctx, 'M-8 28C0 48 22 44 24 24Z', fin, edge, 4);
    draw(ctx, 'M-64 0C-52 -34 -10 -42 20 -28C40 -18 48 -6 48 0C48 6 40 18 20 28C-10 42 -52 34 -64 0Z', color, edge, 5, () => {
      draw(ctx, 'M-26 -44C-14 -14 -14 14 -26 44H-6C6 14 6 -14 -6 -44Z', '#ffffff', edge, 3);
      draw(ctx, 'M28 -30Q36 0 28 30H42V-30Z', '#ffffff', edge, 3);
      draw(ctx, 'M-70 14C-20 34 20 30 60 4V50H-70Z', 'rgba(40, 20, 70, 0.14)');
    });
    blinking(ctx, -7, 0.2, [[-40, 9]], () => {
      draw(ctx, oval(-40, -7, 8.5, 10), INK);
      draw(ctx, oval(-43, -11, 3.5), '#ffffff');
    });
    line(ctx, 'M-56 10Q-48 18 -38 12', INK, 4);
    moving(swing(8, 6, 10, 12), () => draw(ctx, 'M4 6C18 4 24 14 18 24C6 24 0 16 4 6Z', fin, edge, 3));
  });
}

function paintJellyfish(ctx: Ctx) {
  // かさがすぼんだり開いたりして、足は後からついてくる。
  const pulse = bend((p, wave) => {
    p.x *= 1 + 0.07 * wave(4) * ramp(p.y, -50, 10);
    p.x += 6 * wave(4, -p.y / 90) * ramp(p.y, 14, 60);
  }, 20);
  moving([pulse, stretch(4, 0, 12, 0, 0.04, 0.5), drift(2, 0, 7), joy('jellyfish', 0, 40, 0.15)], () => {
    for (const [x, bend] of [[-26, -12], [-9, 10], [9, -10], [26, 12]]) line(ctx, `M${x} 12q${bend} 14 0 28t0 26`, '#ffd3ec', 7);
    draw(ctx, 'M-44 12C-46 -42 -20 -58 0 -58C20 -58 46 -42 44 12Q33 22 22 12Q11 22 0 12Q-11 22 -22 12Q-33 22 -44 12Z', '#ffb3dc', '#b8478c', 4, () => round(ctx, 0, -14, 46, 46));
    face(ctx, 0, -14, 16, { size: 6.5, drop: 13, blinkAt: 0.9 });
  });
}

function paintCrab(ctx: Ctx, isDown: boolean) {
  groundShadow(ctx, 0, 34, 56, 7);
  moving([swing(4, 0, 34, 2), drift(2, 5, 0), joy('crab', 0, 34, 0.14)], () => {
    for (const side of [-1, 1]) {
      at(ctx, 0, 0, () => {
        for (const y of [14, 24]) line(ctx, `M34 ${y}q18 0 20 14`, '#a8231a', 7);
        // はさみは、上に上げるか、下に下ろす。
        moving(swing(4, 38, 2, 7, side * 0.15), () => {
          if (isDown) {
            line(ctx, 'M38 4Q58 0 60 14', '#a8231a', 9);
            at(ctx, 58, 20, () => paintClaw(ctx), { angle: Math.PI });
          } else {
            line(ctx, 'M36 -2Q56 -8 54 -26', '#a8231a', 9);
            at(ctx, 52, -36, () => paintClaw(ctx));
          }
        });
      }, { flip: side < 0 });
      line(ctx, `M${side * 14} -20V-34`, '#a8231a', 6);
    }
    draw(ctx, oval(0, 8, 46, 30), '#f2553d', '#a8231a', 5, () => round(ctx, 0, 8, 46, 30));
    blinking(ctx, -36, 0.6, [[-14, 9], [14, 9]], () => {
      for (const side of [-1, 1]) {
        draw(ctx, oval(side * 14, -36, 10, 11), '#ffffff', '#a8231a', 3);
        draw(ctx, oval(side * 13, -35, 5, 6), INK);
      }
    });
    draw(ctx, 'M-14 8Q0 14 14 8Q10 24 0 24Q-10 24 -14 8Z', '#8e2440', INK, 3);
    for (const side of [-1, 1]) draw(ctx, oval(side * 28, 10, 7, 5), 'rgba(255, 220, 160, 0.7)');
  });
}

function paintClaw(ctx: Ctx) {
  draw(ctx, 'M-14 14C-26 -2 -20 -24 -6 -30L-2 -10L14 -28C26 -14 20 8 8 16Z', '#ff6f52', '#a8231a', 4);
}

function paintChest(ctx: Ctx, isOpen: boolean) {
  groundShadow(ctx, 0, 48, 68, 8);
  // ふたが、中から押されるように、少し上がったり下がったりする。
  const rattle = bend((p, wave) => void (p.y *= p.y < 0 ? 1 + 0.06 * wave(4) : 1));
  moving([rattle, joy('chest', 0, 46, 0.13)], () => {
    const wood = () => {
      for (const y of [16, 32]) line(ctx, `M-70 ${y}H70`, 'rgba(80, 36, 8, 0.35)', 3);
    };
    if (isOpen) {
      draw(ctx, 'M-58 -20L-50 -64C-30 -78 30 -78 50 -64L58 -20Z', '#8d5124', '#5b2f0e', 5, () => {
        draw(ctx, 'M-46 -20L-40 -52C-24 -62 24 -62 40 -52L46 -20Z', '#5d3012');
      });
      // 金貨と宝石
      glow(ctx, 0, -18, 60, 'rgba(255, 240, 140, 0.8)', 'rgba(255, 240, 140, 0)');
      for (const [x, y] of [[-40, -8], [-22, -18], [-2, -24], [18, -18], [38, -8], [-12, -6], [10, -6]]) {
        draw(ctx, oval(x, y, 13), '#ffd53d', '#b87700', 3, () => draw(ctx, oval(x - 3, y - 4, 5, 3), '#fff3a8'));
      }
      draw(ctx, 'M22 -40L36 -40L42 -30L29 -14L16 -30Z', '#4fd6f2', '#13718c', 3);
      draw(ctx, 'M-40 -36L-28 -36L-22 -26L-34 -12L-46 -26Z', '#ff5f86', '#961644', 3);
    } else {
      draw(ctx, 'M-60 0V-14C-58 -44 -36 -50 0 -50C36 -50 58 -44 60 -14V0Z', '#c47a3a', '#5b2f0e', 5, () => {
        line(ctx, 'M-60 -26H60', 'rgba(80, 36, 8, 0.35)', 3);
        draw(ctx, oval(-20, -40, 28, 5), 'rgba(255,255,255,0.3)');
      });
    }
    draw(ctx, box(-60, 0, 120, 46, 6), '#b56a2c', '#5b2f0e', 5, wood);
    for (const x of [-46, 32]) {
      draw(ctx, box(x, 0, 14, 46), '#ffcf3f', '#a86400', 3);
      if (!isOpen) draw(ctx, box(x, -45, 14, 45), '#ffcf3f', '#a86400', 3);
    }
    draw(ctx, box(-13, -6, 26, 28, 7), '#ffcf3f', '#a86400', 4);
    draw(ctx, oval(0, 5, 4), '#5b2f0e');
    line(ctx, 'M0 5V14', '#5b2f0e', 4);
  });
}

function paintStarfishOrShell(ctx: Ctx, isShell: boolean) {
  at(ctx, 584, 542, () => {
    if (isShell) groundShadow(ctx, 0, 32, 36, 5);
    moving([swing(3, 0, 34, 4), stretch(3, 0, 34, -0.02, 0.03, 0.25), joy('starfish', 0, 34)], () => (isShell ? paintShell(ctx) : paintStarfish(ctx)));
  });
}

function paintStarfish(ctx: Ctx) {
  ctx.save();
  ctx.lineJoin = 'round';
  const shape = star(0, 2, 38, 19, 5, 0.12);
  line(ctx, shape, '#b3410c', 12);
  draw(ctx, shape, '#ff8d3b', '#ff8d3b', 5);
  ctx.restore();
  face(ctx, 0, -1, 8.5, { size: 4, drop: 9 });
  for (const [x, y] of [[2, -26], [-25, -4], [28, -2], [-16, 26], [19, 26]]) draw(ctx, oval(x, y, 3.5), '#ffd0a0');
}

/** 巻き貝。ひとでの代わりに置く。 */
function paintShell(ctx: Ctx) {
  draw(ctx, 'M-38 22C-40 -4 -20 -22 4 -34C10 -38 14 -34 12 -28C22 -20 36 -6 38 14C38 28 26 34 10 34H-22C-32 34 -38 30 -38 22Z', '#fffdf5', '#8c6a9c', 5, () => {
    for (const d of ['M-30 -6Q0 6 34 -4', 'M-16 -20Q4 -10 24 -20']) line(ctx, d, '#c79be0', 7);
    draw(ctx, oval(18, 24, 24, 15, -0.3), '#f7a8c9', '#8c6a9c', 3);
  });
}

function paintClam(ctx: Ctx) {
  groundShadow(ctx, 0, 24, 46, 6);
  const shell = 'M-42 0C-44 -34 -18 -48 0 -48C18 -48 44 -34 42 0Z';
  moving(stretch(3, 0, 2, 0, 0.09), () => draw(ctx, shell, '#ffd6e7', '#b8567c', 4, () => {
    for (const x of [-26, -9, 9, 26]) line(ctx, `M${x * 0.4} 0L${x * 1.3} -52`, '#f09cbc', 4);
  }));
  draw(ctx, oval(0, 2, 42, 12), '#7d2f52', '#b8567c', 4);
  draw(ctx, oval(0, -4, 12), '#ffffff', '#a9a0c0', 3, () => round(ctx, 0, -4, 12));
  draw(ctx, 'M-42 4C-38 30 38 30 42 4Q0 20 -42 4Z', '#ffe4ee', '#b8567c', 4);
}

function paintBubbles(ctx: Ctx) {
  for (const [x, y, r] of [[560, 300, 9], [574, 276, 6], [200, 400, 8], [186, 376, 12], [204, 350, 6], [418, 424, 8], [406, 400, 5], [622, 400, 11], [612, 372, 6], [22, 250, 8], [780, 260, 7], [36, 222, 5]]) {
    moving(drift(3, 2, 8, x / 300), () => {
      draw(ctx, oval(x, y, r), 'rgba(255,255,255,0.25)', 'rgba(255,255,255,0.85)', 2.5);
      draw(ctx, oval(x - r * 0.35, y - r * 0.35, r * 0.25), '#ffffff');
    });
  }
}

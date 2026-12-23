import { at, blinking, box, type Ctx, draw, face, fade, glow, groundShadow, INK, line, moving, oval, round, star, trace } from '../brush';
import { bend, cheer, drift, joy, ramp, stretch, swing, turn, type Wave } from '../motion';
import { ART_HEIGHT, ART_WIDTH, type Picture, spot } from './picture';

// 「うちゅう」。上は星とロケット、下は月の上。ほかの 2 枚より物が多く、少し見つけにくい。

export const uchuu: Picture = {
  id: 'uchuu',
  name: 'うちゅう',
  count: 7,
  spots: [
    spot('earth', 'expression', 59, 88, 90, 49),
    spot('violet', 'exists', 223, 27, 78, 78),
    spot('stripes', 'shape', 351, 56, 94, 82),
    spot('meteor', 'direction', 471, 23, 126, 70),
    spot('saturn', 'exists', 590, 81, 176, 78),
    spot('satellite', 'direction', 8, 235, 132, 98),
    spot('nose', 'color', 236, 166, 70, 72),
    spot('pilot', 'exists', 222, 219, 61, 61),
    spot('flame', 'size', 165, 321, 65, 87),
    spot('bigstar', 'size', 358, 188, 92, 88),
    spot('alien', 'expression', 503, 192, 54, 52),
    spot('beam', 'exists', 475, 285, 110, 105),
    spot('arm', 'direction', 719, 245, 45, 114),
    spot('mallet', 'exists', 116, 406, 84, 122),
    spot('flag', 'direction', 225, 424, 126, 57),
    spot('crater', 'exists', 361, 480, 70, 94),
    spot('antenna', 'shape', 471, 380, 58, 61),
    spot('crystal', 'count', 558, 481, 92, 68),
    spot('rover', 'color', 650, 482, 132, 72),
  ],
  paint(ctx, isChanged) {
    paintSky(ctx);
    at(ctx, 104, 106, () => paintEarth(ctx, isChanged('earth')));
    if (!isChanged('violet')) at(ctx, 262, 66, () => paintVioletPlanet(ctx));
    at(ctx, 398, 92, () => paintStripedPlanet(ctx, isChanged('stripes')));
    at(ctx, 534, 58, () => paintMeteor(ctx), { flip: isChanged('meteor') });
    at(ctx, 678, 116, () => paintSaturn(ctx, !isChanged('saturn')));
    at(ctx, 74, 286, () => paintSatellite(ctx), { flip: isChanged('satellite') });
    at(ctx, 246, 262, () => paintRocket(ctx, isChanged), { angle: 0.5 });
    glow(ctx, 404, 236, 66, 'rgba(255, 236, 120, 0.55)', 'rgba(255, 236, 120, 0)');
    at(ctx, 404, 236, () => paintBigStar(ctx), { scale: isChanged('bigstar') ? 0.5 : 1 });
    at(ctx, 530, 254, () => paintUfo(ctx, isChanged('alien'), !isChanged('beam')));
    paintMoon(ctx);
    at(ctx, 694, 296, () => paintAstronaut(ctx, isChanged('arm')));
    at(ctx, 288, 524, () => paintFlag(ctx, isChanged('flag')));
    at(ctx, 96, 500, () => paintMochiRabbit(ctx, !isChanged('mallet')));
    at(ctx, 396, 556, () => paintCrater(ctx, !isChanged('crater')));
    at(ctx, 500, 494, () => paintRobot(ctx, isChanged('antenna')));
    paintCrystals(ctx, isChanged('crystal'));
    at(ctx, 716, 530, () => paintRover(ctx, isChanged('rover')));
  },
};

const SURFACE = 'M0 470C90 436 200 440 300 462C420 486 520 452 620 456C700 458 760 470 800 486';

function paintSky(ctx: Ctx) {
  draw(ctx, box(0, 0, ART_WIDTH, ART_HEIGHT), fade(ctx, 0, 520, '#1b1e5c', '#3a2f8a', '#6a49ad'));
  glow(ctx, 610, 260, 300, 'rgba(255, 110, 190, 0.32)', 'rgba(255, 110, 190, 0)');
  glow(ctx, 160, 200, 300, 'rgba(60, 160, 255, 0.3)', 'rgba(60, 160, 255, 0)');
  // 小さな星は、黄金比でずらして、かたよらないように散らす。
  for (let i = 0; i < 70; i++) {
    const x = ((i * 0.618034) % 1) * ART_WIDTH;
    const y = ((i + 0.5) / 70) * 470;
    draw(ctx, oval(x, y, i % 5 === 0 ? 2.6 : 1.5), i % 3 === 0 ? '#ffeaa0' : 'rgba(255,255,255,0.8)');
  }
  for (const [x, y] of [[196, 128], [322, 158], [462, 144], [622, 210], [20, 200], [452, 330], [772, 60], [346, 380]]) {
    // またたく星
    moving([stretch(4, x, y, 0.4, 0.4, x / 130), swing(1, x, y, 12)], () => draw(ctx, star(x, y, 9, 2.6, 4), '#ffffff'));
  }
}

function paintMoon(ctx: Ctx) {
  draw(ctx, `${SURFACE}V600H0Z`, fade(ctx, 440, 600, '#fff2c4', '#e2c485'));
  line(ctx, SURFACE, '#fffbe6', 6);
  for (const [x, y, rx] of [[196, 560, 30], [36, 578, 22], [590, 584, 26], [420, 494, 15], [208, 474, 14], [648, 480, 12]]) {
    draw(ctx, oval(x, y, rx, rx * 0.32), '#c9a765');
    draw(ctx, oval(x, y + 2.5, rx * 0.86, rx * 0.2), '#dcbd7e');
  }
}

function paintEarth(ctx: Ctx, isHappy: boolean) {
  glow(ctx, 0, 0, 100, 'rgba(120, 210, 255, 0.5)', 'rgba(120, 210, 255, 0)');
  moving([swing(2, 0, 0, 5), joy('earth', 0, 60, 0.1)], () => {
    draw(ctx, oval(0, 0, 66), '#3fa9f0', '#15497f', 5, () => {
      for (const d of ['M-70 -30C-50 -70 -20 -70 -14 -48C-10 -34 -34 -38 -38 -22C-44 -8 -60 -4 -70 -10Z', 'M20 -70C24 -52 38 -48 44 -36C52 -30 70 -34 74 -46V-70Z', 'M-34 70C-30 44 -6 40 12 46C32 40 60 40 66 20V70Z']) draw(ctx, d, '#5fd06a');
      round(ctx, 0, 0, 66);
    });
    if (isHappy) face(ctx, 0, -6, 25, { eyes: 'happy', mouth: 'laugh', size: 10.5, drop: 22 });
    else face(ctx, 0, -6, 25, { size: 9, drop: 22 });
  });
}

function paintVioletPlanet(ctx: Ctx) {
  moving([swing(2, 0, 0, 9, 0.3), drift(3, 0, 3), joy('violet', 0, 34)], () => {
    draw(ctx, oval(0, 0, 36), '#c77dff', '#5b1f94', 4, () => {
      for (const [x, y, r] of [[-14, 10, 9], [14, -12, 7], [16, 18, 6]]) draw(ctx, oval(x, y, r, r * 0.8), '#9a4fdb');
      round(ctx, 0, 0, 36);
    });
  });
}

function paintStripedPlanet(ctx: Ctx, hasDots: boolean) {
  moving([swing(2, 0, 0, 6, 0.6), drift(3, 0, 3, 0.4), joy('stripes', 0, 46, 0.13)], () => {
    draw(ctx, oval(0, 0, 48), '#ffc47a', '#8a4513', 5, () => {
      if (hasDots) for (const [x, y, r] of [[-22, -18, 12], [12, -26, 9], [24, 4, 13], [-8, 10, 9], [-28, 22, 9], [8, 34, 11]]) draw(ctx, oval(x, y, r), '#b8431f');
      else for (const [y, color] of [[-34, '#e0763a'], [-8, '#b8431f'], [18, '#e0763a']] as const) draw(ctx, `M-60 ${y}Q0 ${y + 14} 60 ${y - 4}V${y + 12}Q0 ${y + 30} -60 ${y + 16}Z`, color);
      round(ctx, 0, 0, 48);
    });
  });
}

function paintMeteor(ctx: Ctx) {
  // 尾は、後ろへ行くほど大きくなびく。
  const stream = bend((p, wave) => void (p.y += 4 * wave(6, -p.x / 90) * ramp(p.x, 6, 60)), 20);
  moving([stream, drift(2, -7, 4), joy('meteor', -18, 30)], () => {
    draw(ctx, 'M-14 -20L54 -34L26 -16L62 -12L24 0L46 12L-6 22Z', '#ff9d3b');
    draw(ctx, 'M-14 -14L34 -22L16 -10L38 -6L14 4L22 10L-6 18Z', '#ffe066');
    draw(ctx, star(-18, 6, 28, 15, 5, -0.2), '#fff3a0', '#b36b00', 4);
  });
}

function paintSaturn(ctx: Ctx, hasRing: boolean) {
  moving([swing(2, 0, 0, 4, 0.1), drift(3, 0, 3, 0.7), joy('saturn', 0, 46, 0.13)], () => {
    const ring = (from: number, to: number) => {
      const path = trace(`土星の輪 ${from}`, (ring) => ring.ellipse(0, 4, 78, 22, -0.22, from, to));
      line(ctx, path, '#8a5a1a', 20);
      line(ctx, path, '#ffe39a', 12);
      line(ctx, path, '#e0a94c', 3);
    };
    if (hasRing) ring(Math.PI, Math.PI * 2);
    draw(ctx, oval(0, 0, 46), '#f7a75c', '#8a4513', 5, () => {
      for (const y of [-26, 20]) draw(ctx, box(-60, y, 120, 11), '#ffc98a');
      round(ctx, 0, 0, 46);
    });
    if (hasRing) ring(0, Math.PI);
  });
}

function paintSatellite(ctx: Ctx) {
  moving([swing(2, 0, 0, 4, 0.5), drift(3, 2, 3, 0.2), joy('satellite', 0, 30, 0.15)], () => {
    at(ctx, 0, 0, () => {
      line(ctx, 'M-54 0H54', '#6d7a96', 6);
      for (const side of [-1, 1]) {
        draw(ctx, box(side * 42 - 21, -17, 42, 34, 3), '#3f83e8', '#17346e', 4, () => {
          line(ctx, `M${side * 42 - 7} -20V20M${side * 42 + 7} -20V20M${side * 42 - 22} 0h44`, '#a9d0ff', 2);
        });
      }
      draw(ctx, box(-16, -22, 32, 44, 7), '#e9edf5', '#4d5876', 4, () => draw(ctx, box(4, -30, 20, 60), 'rgba(40, 30, 90, 0.14)'));
      draw(ctx, oval(0, 2, 7), '#ffd43b', '#4d5876', 3);
      line(ctx, 'M0 -22V-34', '#4d5876', 4);
      draw(ctx, 'M-15 -46Q0 -26 15 -46Z', '#ffffff', '#4d5876', 4);
    }, { angle: -0.5 });
  });
}

function paintRocket(ctx: Ctx, isChanged: (id: string) => boolean) {
  moving([swing(2, 0, 0, 1.2), drift(3, 0, 5), joy('nose', 0, 60, 0.08), joy('pilot', 0, 60, 0.08), joy('flame', 0, 60, 0.08)], () => {
    // ほのおは、先ほど細かくゆらめく。
    const flicker = bend((p, wave) => {
      p.y *= 0.97 + 0.07 * wave(9) + 0.03 * wave(14, 0.3);
      p.x += 3.5 * wave(9, -p.y / 60) * ramp(p.y, 14, 70);
    }, 20);
    at(ctx, 0, 84, () => moving(flicker, () => {
      draw(ctx, 'M-24 0C-34 34 -14 44 0 78C14 44 34 34 24 0Z', '#ff7a2e', '#b23c0c', 4);
      draw(ctx, 'M-13 0C-18 22 -6 30 0 48C6 30 18 22 13 0Z', '#ffe566');
    }), { scale: isChanged('flame') ? 0.42 : 1 });
    for (const side of [-1, 1]) draw(ctx, `M${side * 30} 28C${side * 62} 42 ${side * 64} 74 ${side * 58} 94C${side * 46} 80 ${side * 36} 78 ${side * 24} 78Z`, '#ff5470', '#94193a', 5);
    draw(ctx, box(-20, 74, 40, 16, 4), '#8b95ad', '#3f4865', 4);
    const [nose, noseEdge] = isChanged('nose') ? ['#ffe04a', '#a87400'] : ['#e8304f', '#8a1230'];
    draw(ctx, 'M0 -112C32 -84 46 -44 44 0C43 34 36 60 26 78H-26C-36 60 -43 34 -44 0C-46 -44 -32 -84 0 -112Z', '#ffffff', '#3f4865', 5, () => {
      draw(ctx, 'M-60 -56Q0 -40 60 -56V-130H-60Z', nose, noseEdge, 5);
      draw(ctx, box(-60, 54, 120, 10), '#59b7f2');
      draw(ctx, box(16, -130, 60, 230), 'rgba(40, 30, 90, 0.12)');
    });
    line(ctx, 'M0 -112C32 -84 46 -44 44 0C43 34 36 60 26 78H-26C-36 60 -43 34 -44 0C-46 -44 -32 -84 0 -112Z', '#3f4865', 5);
    // 大きな窓から、ねこがのぞいている。だれもいないときは、中が暗い。
    const isEmpty = isChanged('pilot');
    draw(ctx, oval(0, -14, 32), isEmpty ? '#2b4fa8' : '#b5ebff', '#3f4865', 6, () => {
      if (isEmpty) {
        line(ctx, 'M-22 -8L-2 -34M-10 2L16 -30', 'rgba(255,255,255,0.35)', 6);
        return;
      }
      at(ctx, 0, 0, () => {
        draw(ctx, 'M-20 -10L-19 -34L-6 -26H6L19 -34L20 -10V20H-20Z', '#ffb14d', '#8a4a10', 3);
        draw(ctx, oval(0, -4, 21, 17), '#ffb14d', '#8a4a10', 3);
        draw(ctx, box(-19, -10, 38, 12), '#ffb14d');
        face(ctx, 0, -8, 9, { size: 4.2, drop: 9 });
      }, { scale: 1.12 });
    });
    draw(ctx, oval(0, 38, 11), '#4a6fd8', '#3f4865', 5, () => draw(ctx, oval(-4, 34, 4, 3), 'rgba(255,255,255,0.7)'));
  });
}

function paintBigStar(ctx: Ctx) {
  moving([stretch(4, 0, 0, 0.05, 0.05), swing(3, 0, 0, 5), joy('bigstar', 0, 34)], () => {
    const shape = star(0, 0, 40, 23);
    line(ctx, shape, '#b36b00', 13);
    draw(ctx, shape, '#ffe04a', '#ffe04a', 6);
    face(ctx, 0, -2, 11, { size: 5, mouth: 'laugh', drop: 11, blinkAt: 0.4 });
  });
}

function paintUfo(ctx: Ctx, hasOneEye: boolean, hasBeam: boolean) {
  moving([swing(3, 0, 0, 2.5), drift(4, 0, 4, 0.1), joy('alien', 0, 28, 0.1), joy('beam', 0, 28, 0.1)], () => {
    if (hasBeam) {
      moving(stretch(4, 0, 28, 0.07, 0.02), () => draw(ctx, 'M-26 28L-54 128Q0 142 54 128L26 28Z', fade(ctx, 28, 136, 'rgba(255, 246, 140, 0.95)', 'rgba(255, 246, 140, 0.45)')));
    }
    draw(ctx, 'M-40 0C-44 -66 -22 -84 0 -84C22 -84 44 -66 40 0Z', 'rgba(190, 240, 255, 0.55)', '#3a5a8c', 4);
    // 宇宙人
    moving([swing(4, 0, 4, 3), stretch(4, 0, 4, 0, 0.03, 0.25)], () => {
      line(ctx, 'M-10 -62L-15 -73M10 -62L15 -73', '#2f8a3a', 4);
      draw(ctx, 'M-28 4C-34 -40 -20 -64 0 -64C20 -64 34 -40 28 4Z', '#8be05c', '#2f7d2a', 4);
      if (hasOneEye) {
        // 目が 1 つの宇宙人
        draw(ctx, oval(0, -42, 16, 17), '#ffffff', INK, 3.5);
        draw(ctx, oval(1, -41, 8, 9), INK);
        draw(ctx, oval(-2, -45, 3), '#ffffff');
        line(ctx, 'M-9 -18Q0 -9 9 -18', INK, 4);
      } else face(ctx, 0, -38, 14, { size: 6.5, mouth: 'laugh', drop: 17 });
    });
    draw(ctx, 'M-32 -34C-32 -58 -22 -72 -10 -76C-16 -64 -22 -52 -22 -34Z', 'rgba(255,255,255,0.45)');
    draw(ctx, 'M-74 10C-60 -14 60 -14 74 10C60 38 -60 38 -74 10Z', '#c9d2e6', '#3f4865', 5, () => {
      draw(ctx, 'M-80 18Q0 40 80 18V50H-80Z', 'rgba(40, 30, 90, 0.2)');
    });
    // 明かりは、左から順に大きくなる。
    for (const [x, y, color] of [[-48, 9, '#ff5470'], [-17, 15, '#ffd43b'], [17, 15, '#59d3ff'], [48, 9, '#ff5470']] as const) {
      moving(stretch(6, x, y, 0.22, 0.22, -x / 128), () => draw(ctx, oval(x, y, 7.5), color, '#3f4865', 3));
    }
  });
}

/** 宇宙服のくま */
function paintAstronaut(ctx: Ctx, isArmDown: boolean) {
  moving([swing(2, 0, 0, 2.5), drift(3, 0, 5, 0.5), joy('arm', 0, 80, 0.1)], () => {
    const [suit, edge] = ['#ffffff', '#4d5876'];
    draw(ctx, box(-34, -6, 68, 56, 12), '#9aa6c0', edge, 4);
    for (const [d, x, y] of [['M-22 14Q-44 22 -50 40', -51, 44], [isArmDown ? 'M22 14Q46 24 52 44' : 'M22 12Q48 0 54 -30', isArmDown ? 53 : 55, isArmDown ? 48 : -36]] as const) {
      // 右手は、上げていても下ろしていても、同じだけふる。
      moving(x > 0 ? swing(6, 22, 13, 10) : swing(3, -22, 14, 4), () => {
        line(ctx, d, edge, 26);
        line(ctx, d, suit, 18);
        draw(ctx, oval(x, y, 12), '#ff8c42', edge, 4);
      });
    }
    for (const side of [-1, 1]) {
      moving(swing(3, side * 15, 48, 4, side * 0.2), () => {
        draw(ctx, box(side * 15 - 13, 42, 26, 36, 10), suit, edge, 4);
        draw(ctx, box(side * 17 - 16, 66, 32, 18, 8), '#ff8c42', edge, 4);
      });
    }
    draw(ctx, box(-29, 0, 58, 56, 18), suit, edge, 4, () => draw(ctx, box(12, 0, 40, 60), 'rgba(40, 30, 90, 0.1)'));
    draw(ctx, box(-15, 20, 30, 20, 5), '#59b7f2', edge, 3);
    draw(ctx, oval(-6, 30, 4), '#ffd43b');
    draw(ctx, oval(6, 30, 4), '#ff5470');
    draw(ctx, oval(0, -28, 42, 38), suit, edge, 5);
    draw(ctx, oval(0, -26, 33, 29), '#6cc7ee', edge, 4, () => {
      for (const side of [-1, 1]) draw(ctx, oval(side * 18, -44, 9), '#b9743a', '#5a2f10', 3);
      draw(ctx, oval(0, -22, 25, 22), '#c98848', '#5a2f10', 3);
      draw(ctx, oval(0, -14, 12, 9), '#f7dcb8');
    });
    face(ctx, 0, -27, 11, { size: 4.6, drop: 14, blinkAt: 0.25 });
    draw(ctx, oval(0, -19, 4.5, 3.2), INK);
    line(ctx, 'M-25 -38Q-18 -50 -6 -52', 'rgba(255,255,255,0.85)', 5);
  });
}

function paintMochiRabbit(ctx: Ctx, hasMallet: boolean) {
  const [fur, edge] = ['#fffaf2', '#8f7480'];
  groundShadow(ctx, 14, 52, 72, 8);
  // きねを、ゆっくり上げて、すとんと下ろす。もちは、打たれるたびに少しへこむ。
  const pound = (wave: Wave) => ramp(wave(4) + 0.35 * wave(8, 0.25), -0.6, 1.1);
  moving(joy('mallet', 10, 52, 0.1), () => {
    if (hasMallet) {
      moving(bend((p, wave) => (turn(p, 22, 14, 9 * pound(wave)), (p.x -= 10 * pound(wave)), (p.y += 16 * pound(wave))), Infinity), () => {
        line(ctx, 'M22 14L74 -54', '#7a4a20', 11);
        line(ctx, 'M22 14L74 -54', '#d79a55', 5);
        at(ctx, 70, -64, () => draw(ctx, box(-30, -15, 60, 30, 7), '#d79a55', '#7a4a20', 4, () => draw(ctx, box(-30, 4, 60, 14), 'rgba(90, 40, 10, 0.2)')), { angle: 0.62 });
      });
    }
    for (const side of [-1, 1]) {
      moving(swing(4, -14 + side * 10, -30, 5, side * 0.1), () => {
        draw(ctx, oval(-14 + side * 13, -52, 9, 27, side * 0.16), fur, edge, 4);
        draw(ctx, oval(-14 + side * 13, -50, 4, 18, side * 0.16), '#ffb3c4');
      });
    }
    draw(ctx, box(-36, 2, 46, 50, 18), '#ff8fb0', '#94305a', 4);
    draw(ctx, oval(-14, -16, 31, 26), fur, edge, 4);
    face(ctx, -14, -19, 13, { size: 5.5, mouth: 'laugh', drop: 13, blinkAt: 0.85 });
    // うすと、もち
    draw(ctx, 'M32 8H92L84 52H40Z', '#b0713a', '#5f3a18', 4, () => line(ctx, 'M30 24H94M34 38H90', 'rgba(70, 36, 10, 0.35)', 3));
    const squash = bend((p, wave) => void (p.y = 10 + (p.y - 10) * (1.06 - 0.3 * pound(wave))), Infinity);
    moving(squash, () => draw(ctx, 'M34 10C34 -6 50 -8 62 -6C78 -10 92 -4 90 10Z', '#ffffff', '#a9a0b8', 4));
    const arm = bend((p, wave) => void (p.y += 9 * pound(wave) * ramp(p.x, -4, 26)), 10);
    moving(arm, () => {
      line(ctx, 'M-2 18Q12 26 24 14', edge, 17);
      line(ctx, 'M-2 18Q12 26 24 14', fur, 10);
    });
  });
}

function paintFlag(ctx: Ctx, isLeft: boolean) {
  groundShadow(ctx, 0, 0, 20, 5);
  moving(joy('flag', 0, 0, 0.14), () => {
    line(ctx, 'M0 0V-96', '#4d5876', 9);
    line(ctx, 'M0 0V-94', '#ffffff', 4);
    // 旗は、さおから先へ、波が伝わるようにはためく。
    const flutter = bend((p, wave) => void (p.y += 5 * wave(6, -p.x / 80) * ramp(p.x, 2, 50)), 14);
    at(ctx, 0, 0, () => moving(flutter, () => {
      draw(ctx, 'M3 -94C20 -104 36 -84 60 -92L50 -70L60 -48C36 -40 20 -60 3 -50Z', '#ff5470', '#94193a', 4);
      draw(ctx, star(27, -72, 13), '#ffe566');
    }), { flip: isLeft });
  });
}

/** 大きな穴から、宇宙人の子どもが顔を出している。 */
function paintCrater(ctx: Ctx, hasAlien: boolean) {
  draw(ctx, oval(0, 0, 60, 22), '#f4dca0', '#a8843f', 4);
  draw(ctx, oval(0, 2, 48, 15), '#7d5a34');
  if (!hasAlien) return;
  // 穴のふちより下には、はみ出さない。
  const inside = new Path2D();
  inside.rect(-60, -90, 120, 92);
  inside.ellipse(0, 2, 48, 15, 0, 0, Math.PI);
  // 穴の中に隠れているところは動かさず、上へのびたり、かたむいたりする。
  const peek = bend((p, wave) => {
    if (p.y < 2) p.y = 2 + (p.y - 2) * (1 + 0.09 * wave(3));
    p.x += 4 * wave(2, 0.2) * ramp(-p.y, 0, 70);
  }, 16);
  const jump = cheer('crater', (p, strength) => {
    if (p.y < 2) p.y = 2 + (p.y - 2) * (1 + 0.35 * Math.abs(strength));
    p.x += 10 * strength * ramp(-p.y, 0, 70);
  }, 16);
  moving([peek, jump], () => {
    const body = 'M-30 8C-36 -36 -20 -56 0 -56C20 -56 36 -36 30 8Q0 30 -30 8Z';
    ctx.save();
    ctx.clip(inside);
    for (const side of [-1, 1]) {
      line(ctx, `M${side * 12} -50L${side * 18} -64`, '#0c6e74', 5);
      draw(ctx, oval(side * 19, -67, 6), '#ffe04a', '#0c6e74', 3);
    }
    draw(ctx, body, '#37cfc9', '#0c6e74', 4, () => round(ctx, 0, -20, 32, 38));
    ctx.restore();
    face(ctx, 0, -24, 14, { size: 6.5, mouth: 'laugh', drop: 15, blinkAt: 0.55 });
  });
}

function paintRobot(ctx: Ctx, hasHeart: boolean) {
  const edge = '#2b4a6b';
  groundShadow(ctx, 0, 70, 46, 7);
  moving([stretch(4, 0, 70, 0, 0.012), joy('antenna', 0, 68, 0.1)], () => {
    moving([swing(4, 0, -44, 7), stretch(4, 0, -44, 0.04, 0.04, 0.25)], () => {
      line(ctx, 'M0 -44V-64', edge, 5);
      // 頭の上の飾りは、丸か、大きなハート
      if (hasHeart) at(ctx, 0, -56, () => draw(ctx, 'M0 0C-26 -18 -22 -42 -8 -40C-2 -40 0 -34 0 -32C0 -34 2 -40 8 -40C22 -42 26 -18 0 0Z', '#e8304f', '#7a0e2a', 3), { scale: 1.35 });
      else draw(ctx, oval(0, -74, 14), '#ffe04a', '#a87400', 4);
    });
    for (const side of [-1, 1]) {
      moving(swing(4, side * 30, 22, 9, side * 0.25), () => {
        line(ctx, `M${side * 30} 22Q${side * 48} 26 ${side * 46} 42`, edge, 12);
        line(ctx, `M${side * 30} 22Q${side * 48} 26 ${side * 46} 42`, '#a9bfda', 5);
        draw(ctx, oval(side * 46, 46, 8), '#ff8c42', edge, 3);
      });
      draw(ctx, box(side * 15 - 9, 50, 18, 18, 4), '#a9bfda', edge, 4);
      draw(ctx, box(side * 40 - 6, -26, 12, 20, 4), '#ff8c42', edge, 4);
    }
    draw(ctx, box(-32, 6, 64, 48, 10), '#59b7f2', edge, 4, () => draw(ctx, box(12, 0, 40, 60), 'rgba(40, 30, 90, 0.14)'));
    draw(ctx, box(-16, 18, 32, 20, 5), '#ffffff', edge, 3);
    moving(stretch(6, 0, 28, 0, 0.45), () => line(ctx, 'M-10 29l6 -5l6 8l8 -8', '#ff5470', 3));
    draw(ctx, box(-38, -46, 76, 52, 14), '#d5e4f5', edge, 5);
    draw(ctx, box(-29, -37, 58, 35, 9), '#234a78');
    blinking(ctx, -24, 0.95, [[-14, 7.5], [14, 7.5]], () => [-1, 1].forEach((side) => draw(ctx, oval(side * 14, -24, 7, 8), '#8dfcd2')), '#8dfcd2');
    line(ctx, 'M-8 -12Q0 -5 8 -12', '#8dfcd2', 4);
  });
}

function paintCrystals(ctx: Ctx, isAlone: boolean) {
  groundShadow(ctx, 602, 548, 44, 7);
  const crystal = (x: number, y: number, height: number, color: string, light: string, edge: string) => {
    moving([stretch(3, x, y, 0, 0.04, x / 60), swing(2, x, y, 1.5, x / 90), joy('crystal', x, y, 0.13)], () => draw(ctx, `M${x} ${y - height}L${x + 17} ${y - height + 24}L${x + 13} ${y}H${x - 13}L${x - 17} ${y - height + 24}Z`, color, edge, 4, () => {
      draw(ctx, `M${x} ${y - height}L${x - 4} ${y}H${x - 24}V${y - height}Z`, light);
    }));
  };
  if (!isAlone) {
    crystal(578, 544, 56, '#37cfc9', '#9ff3ea', '#0c6e74');
    crystal(630, 546, 62, '#ff7fc0', '#ffc4e2', '#94305a');
  }
  crystal(604, 550, 92, '#8f7bff', '#cfc5ff', '#3d2b9e');
}

function paintRover(ctx: Ctx, isDark: boolean) {
  // 車輪は地面につけたまま、車体がはずみ、アンテナが首をふる。
  const bounce = bend((p, wave) => {
    turn(p, 42, -14, 9 * wave(3) * ramp(-p.y, 14, 40) * ramp(p.x, 14, 30));
    p.y += 2 * wave(6) * ramp(-p.y, -14, 0);
  }, 22);
  const [body, edge] = isDark ? ['#2f7d4f', '#123d26'] : ['#ffd43b', '#8f6500'];
  groundShadow(ctx, 0, 36, 70, 8);
  moving([bounce, joy('rover', 0, 38, 0.11)], () => {
    line(ctx, 'M42 -14V-44', '#4d5876', 5);
    draw(ctx, 'M24 -54Q42 -30 60 -54Z', '#ffffff', '#4d5876', 4);
    draw(ctx, 'M-46 -10L-34 -44H8L18 -10Z', '#bdeeff', edge, 5, () => draw(ctx, 'M-30 -50L-44 0H-30L-14 -50Z', 'rgba(255,255,255,0.7)'));
    draw(ctx, box(-62, -14, 124, 34, 12), body, edge, 5, () => draw(ctx, box(-70, 6, 140, 20), 'rgba(40, 20, 70, 0.16)'));
    draw(ctx, oval(54, 0, 6, 7), '#fff6c9', edge, 3);
    for (const x of [-42, 0, 42]) {
      draw(ctx, oval(x, 22, 17), '#4d5876', '#252b40', 4);
      draw(ctx, oval(x, 22, 7), '#c9d2e6');
    }
  });
}

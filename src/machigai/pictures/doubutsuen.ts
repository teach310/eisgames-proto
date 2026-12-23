import { at, blinking, box, type Ctx, draw, face, fade, groundShadow, INK, line, moving, oval, round, trace } from '../brush';
import { bend, cheer, drift, joy, ramp, stretch, swing, turn } from '../motion';
import { ART_HEIGHT, ART_WIDTH, type Picture, spot } from './picture';
import { paintCloud } from './umi';

// 「どうぶつえん」。緑の丘に、大きなどうぶつを並べる。

export const doubutsuen: Picture = {
  id: 'doubutsuen',
  name: 'どうぶつえん',
  count: 5,
  spots: [
    spot('apples', 'count', 33, 64, 94, 86),
    spot('balloon', 'size', 215, 9, 102, 142),
    spot('bird', 'exists', 83, 179, 94, 64),
    spot('trunk', 'shape', 268, 196, 76, 207),
    spot('scarf', 'exists', 473, 171, 62, 80),
    spot('fruit', 'shape', 563, 185, 74, 63),
    spot('lion', 'expression', 367, 318, 79, 58),
    spot('ribbon', 'exists', 237, 390, 79, 56),
    spot('penguins', 'count', 609, 365, 74, 97),
    spot('ring', 'direction', 511, 452, 170, 73),
    spot('flamingo', 'color', 686, 324, 113, 198),
    spot('sign', 'direction', 9, 366, 126, 64),
    spot('tulips', 'color', 322, 463, 130, 66),
    spot('rabbit', 'position', 28, 457, 143, 125),
  ],
  paint(ctx, isChanged) {
    paintGround(ctx);
    paintCloud(ctx, 396, 52, 0.85);
    paintCloud(ctx, 168, 34, 0.5);
    at(ctx, 266, 146, () => paintBalloon(ctx), { scale: isChanged('balloon') ? 0.52 : 1 });
    at(ctx, 76, 236, () => paintAppleTree(ctx, isChanged('apples') ? 1 : 4));
    at(ctx, 540, 372, () => paintGiraffe(ctx, isChanged('scarf')));
    paintFence(ctx);
    paintMonkeyTree(ctx);
    at(ctx, 650, 196, () => paintMonkey(ctx, isChanged('fruit')));
    at(ctx, 176, 306, () => paintElephant(ctx, !isChanged('trunk')));
    if (!isChanged('bird')) at(ctx, 128, 212, () => paintBird(ctx));
    at(ctx, 404, 344, () => paintLion(ctx, isChanged('lion')));
    paintPool(ctx);
    [522, 584, ...(isChanged('penguins') ? [] : [646])].forEach((x, i) => at(ctx, x, 412, () => paintPenguin(ctx, i * 0.3)));
    at(ctx, 596, 506, () => paintSwimRing(ctx), { flip: isChanged('ring') });
    at(ctx, 738, 520, () => paintFlamingo(ctx, isChanged('flamingo')));
    at(ctx, 72, 470, () => paintSign(ctx, isChanged('sign')));
    at(ctx, isChanged('rabbit') ? 134 : 62, 530, () => paintRabbit(ctx));
    at(ctx, 240, 500, () => paintPanda(ctx, isChanged('ribbon')));
    at(ctx, 388, 566, () => paintTulips(ctx, isChanged('tulips')));
    paintGrass(ctx);
  },
};

function paintGround(ctx: Ctx) {
  draw(ctx, box(0, 0, ART_WIDTH, 320), fade(ctx, 0, 300, '#7fd3ff', '#d9f5ff'));
  draw(ctx, 'M0 230C120 150 260 170 360 230C470 150 640 150 800 236V600H0Z', '#a8e07a');
  draw(ctx, 'M0 290C140 236 300 246 420 280C560 236 700 240 800 280V600H0Z', fade(ctx, 240, ART_HEIGHT, '#8bd45c', '#62b944'));
  // どうぶつの間を通る道
  draw(ctx, 'M330 600C300 520 340 470 420 440C500 410 470 380 400 384C300 390 200 420 0 410V452C180 460 300 430 340 434C300 470 230 520 210 600Z', '#f7e2b0');
}

/** 手前の草。どうぶつにかからない場所に置く。 */
function paintGrass(ctx: Ctx) {
  for (const [x, y] of [[150, 440], [476, 566], [640, 592], [486, 420], [24, 588], [786, 560]]) {
    const sway = bend((p, wave) => void (p.x += 3 * wave(4, x / 400) * ramp(y - p.y, 0, 26)), Infinity);
    moving(sway, () => draw(ctx, `M${x - 14} ${y}Q${x - 12} ${y - 14} ${x - 18} ${y - 20}Q${x - 4} ${y - 14} ${x - 3} ${y - 4}Q${x - 2} ${y - 18} ${x + 4} ${y - 26}Q${x + 6} ${y - 12} ${x + 6} ${y - 4}Q${x + 10} ${y - 14} ${x + 20} ${y - 18}Q${x + 12} ${y - 8} ${x + 14} ${y}Z`, '#3f9a35'));
  }
}

function paintFence(ctx: Ctx) {
  for (let x = 350; x <= 470; x += 30) draw(ctx, box(x - 6, 262, 12, 60, 5), '#e0a866', '#8a5527', 3);
  for (const y of [274, 298]) draw(ctx, box(332, y, 156, 10, 4), '#f0c083', '#8a5527', 3);
}

/** 気球。かごの底が (0, 0) */
function paintBalloon(ctx: Ctx) {
  moving([swing(2, 0, -134, 3), drift(3, 0, 4), joy('balloon', 0, 0, 0.07)], () => {
    line(ctx, 'M-14 -20L-24 -50M14 -20L24 -50', '#7a4a20', 3);
    draw(ctx, 'M-14 -46C-34 -62 -48 -78 -48 -96C-48 -122 -26 -134 0 -134C26 -134 48 -122 48 -96C48 -78 34 -62 14 -46Z', '#ff5a5f', '#a32035', 4, () => {
      draw(ctx, 'M-14 -46C-30 -70 -30 -120 0 -136C30 -120 30 -70 14 -46Z', '#ffe066');
      draw(ctx, 'M-5 -46C-12 -70 -12 -120 0 -136C12 -120 12 -70 5 -46Z', '#ff5a5f');
      round(ctx, 0, -92, 48, 46);
    });
    draw(ctx, box(-17, -22, 34, 24, 6), '#c98848', '#7a4a20', 4, () => line(ctx, 'M-20 -10H20', '#8e5a2c', 3));
  });
}

function paintAppleTree(ctx: Ctx, count: number) {
  const sway = bend((p, wave) => void (p.x += 5 * wave(2) * ramp(-p.y, 30, 180)), 40);
  moving([sway, joy('apples', 0, 10, 0.07)], () => {
    draw(ctx, 'M-16 10C-10 -20 -12 -50 -14 -80H16C14 -50 12 -20 20 10Z', '#a8703a', '#5f3a18', 4);
    draw(ctx, 'M-52 -66C-82 -72 -84 -112 -62 -124C-68 -160 -34 -186 -8 -172C10 -198 58 -186 58 -154C84 -142 82 -98 58 -88C52 -62 14 -58 2 -68C-14 -54 -40 -52 -52 -66Z', '#4cb653', '#1f7032', 5, () => {
      draw(ctx, oval(-24, -146, 34, 18, -0.3), 'rgba(255,255,255,0.18)');
      draw(ctx, 'M-90 -90C-40 -70 30 -72 90 -110V-40H-90Z', 'rgba(20, 60, 60, 0.16)');
    });
    for (const [x, y] of [[-34, -88], [-26, -138], [24, -150], [34, -102]].slice(0, count)) {
      moving(swing(4, x + 6, y - 18, 7, x / 90), () => {
        line(ctx, `M${x} ${y - 10}q2 -8 8 -9`, '#5f3a18', 4);
        draw(ctx, oval(x, y, 14, 13), '#f0353c', '#99121f', 3, () => round(ctx, x, y, 14, 13));
      });
    }
  });
}

/** きりん。足もとが (0, 0) */
function paintGiraffe(ctx: Ctx, hasScarf: boolean) {
  // 長い首を、付け根から先へ向かって大きく、ゆっくりゆらす。耳としっぽも、少しだけふる。
  const sway = bend((p, wave) => {
    const ear = Math.abs(p.x + 51) - 28;
    if (p.y < -258 && p.y > -300) p.y += 4 * wave(6) * ramp(ear, 0, 30);
    if (p.x > 71 && p.y > -120) p.x += 6 * wave(4) * ramp(p.y, -112, -60);
    p.x += 9 * wave(2, 0.4) * ramp(-p.y, 130, 330);
  });
  const [skin, edge, spots] = ['#ffcf4d', '#9a5a0c', '#c8762a'];
  groundShadow(ctx, 14, -2, 64, 9);
  moving([sway, joy('scarf', 4, 0, 0.04)], () => {
    line(ctx, 'M66 -118Q86 -100 78 -70', edge, 5);
    draw(ctx, oval(77, -64, 7, 10), '#7a4312');
    for (const x of [-26, 34]) draw(ctx, box(x + 10, -80, 17, 78, 6), '#e5ac30', edge, 4);
    for (const x of [-38, 46]) {
      draw(ctx, box(x, -84, 18, 84, 6), skin, edge, 4);
      draw(ctx, box(x, -13, 18, 13, 4), '#7a4312', edge, 3);
    }
    // 首と体
    draw(ctx, 'M-64 -236L-30 -240C-22 -190 -16 -160 0 -142C30 -146 66 -142 70 -112C72 -84 58 -70 30 -68H-18C-42 -70 -46 -90 -46 -112C-48 -150 -56 -190 -64 -236Z', skin, edge, 5, () => {
      for (const d of ['M-52 -214l14 -6l8 14l-12 10z', 'M-48 -178l16 -4l10 16l-16 8z', 'M-42 -138l18 -4l8 18l-18 8z', 'M-8 -128l24 -4l6 20l-22 8z', 'M30 -132l22 2l4 20l-22 2z', 'M-30 -100l18 0l4 18l-20 2z', 'M8 -92l20 -2l4 18h-20z']) draw(ctx, d, spots);
      draw(ctx, 'M-60 -76C-10 -92 40 -90 80 -110V-50H-60Z', 'rgba(90, 40, 20, 0.14)');
    });
    // 頭
    for (const x of [-62, -40]) {
      line(ctx, `M${x} -284V-304`, edge, 7);
      draw(ctx, oval(x, -307, 7), '#7a4312');
    }
    draw(ctx, 'M-22 -278C-6 -296 8 -290 10 -280C2 -268 -12 -264 -22 -266Z', skin, edge, 4);
    draw(ctx, 'M-80 -278C-96 -296 -110 -290 -112 -280C-104 -268 -90 -264 -80 -266Z', skin, edge, 4);
    draw(ctx, 'M-82 -272C-80 -296 -22 -296 -20 -272C-18 -254 -26 -248 -24 -234C-24 -212 -78 -212 -78 -234C-76 -248 -84 -254 -82 -272Z', skin, edge, 5, () => {
      draw(ctx, oval(-51, -224, 32, 20), '#ffe9b0');
    });
    face(ctx, -51, -262, 17, { size: 6.5, mouth: 'none', drop: 14, blinkAt: 0.3 });
    for (const x of [-60, -42]) draw(ctx, oval(x, -236, 3, 2.5), edge);
    line(ctx, 'M-62 -226Q-51 -216 -40 -226', INK, 3.5);
    if (!hasScarf) return;
    draw(ctx, 'M-36 -176L-14 -178L-8 -128L-22 -134L-32 -124Z', '#d92642', '#8a1024', 4, () => {
      for (const y of [-164, -146]) line(ctx, `M-40 ${y}L0 ${y - 3}`, '#ffffff', 6);
    });
    draw(ctx, 'M-64 -192Q-42 -178 -16 -198L-12 -176Q-36 -156 -62 -170Z', '#f03a55', '#8a1024', 4);
  });
}

function paintMonkeyTree(ctx: Ctx) {
  draw(ctx, 'M748 300C758 240 744 170 752 60H800V312Q770 316 748 300Z', '#a8703a', '#5f3a18', 5, () => {
    line(ctx, 'M772 90V170M784 200V270', 'rgba(70, 36, 10, 0.4)', 4);
  });
  draw(ctx, 'M760 96C710 104 660 92 604 104C596 108 598 120 608 120C664 112 712 128 764 126Z', '#a8703a', '#5f3a18', 5);
  moving([bend((p, wave) => void (p.x += 4 * wave(2, 0.2) * ramp(-p.y, -90, 10)), 40), drift(3, 0, 1.5)], () => draw(ctx, 'M690 62C664 56 660 26 684 18C684 -10 730 -20 746 -6C780 -20 830 0 820 40C824 78 780 92 758 78C738 92 700 88 690 62Z', '#3fa84e', '#1f7032', 5, () => {
    draw(ctx, 'M660 60C720 80 780 70 830 40V110H660Z', 'rgba(20, 60, 60, 0.18)');
    draw(ctx, oval(726, 22, 26, 13, -0.3), 'rgba(255,255,255,0.18)');
  }));
  moving(swing(4, 616, 104, 8), () => draw(ctx, 'M610 104C586 98 580 78 588 70C606 74 620 86 622 102Z', '#4cb653', '#1f7032', 4));
}

/** 片手で枝にぶら下がるさる。真ん中は顔。 */
function paintMonkey(ctx: Ctx, hasMelon: boolean) {
  // 枝をつかんだ手を軸にゆれる。足としっぽは、少し遅れてついてくる。
  const dangle = bend((p, wave) => {
    p.x += 6 * wave(3, -0.15) * ramp(p.y, 80, 112);
    if (p.x > 30) p.y += 4 * wave(6) * ramp(p.x, 34, 56) * ramp(p.y, 30, 46);
  });
  const [fur, edge, skin] = ['#a5652f', '#5a2f10', '#ffd9ae'];
  moving([dangle, swing(3, 40, -88, 2.8), joy('fruit', 40, -88, 0.08)], () => {
    line(ctx, 'M20 74C50 82 62 60 52 44C46 34 34 40 38 50', edge, 11);
    line(ctx, 'M20 74C50 82 62 60 52 44C46 34 34 40 38 50', fur, 5);
    for (const d of ['M22 40C46 10 44 -30 40 -84', 'M-12 86Q-26 96 -22 108', 'M12 86Q26 96 20 108']) {
      line(ctx, d, edge, 19);
      line(ctx, d, fur, 11);
    }
    draw(ctx, oval(40, -88, 10, 11), skin, edge, 4);
    draw(ctx, oval(0, 60, 27, 34), fur, edge, 5, () => draw(ctx, oval(0, 66, 17, 24), skin));
    // 持っている手と、くだもの
    line(ctx, 'M-18 44Q-36 50 -42 40', edge, 19);
    if (hasMelon) {
      draw(ctx, 'M-84 14C-78 56 -26 60 -10 22Z', '#2f9e44', '#15572a', 4, () => {
        draw(ctx, 'M-80 12C-72 46 -30 48 -16 20Z', '#e8f7c8');
        draw(ctx, 'M-76 12C-68 38 -34 40 -20 20Z', '#fa3f55');
        for (const [x, y] of [[-60, 22], [-46, 28], [-34, 24]]) draw(ctx, oval(x, y, 2.6, 4), INK);
      });
    } else {
      draw(ctx, 'M-38 42C-66 46 -84 22 -78 -4L-70 -6C-66 12 -54 24 -34 26Z', '#ffe040', '#a87a00', 4, () => line(ctx, 'M-74 -2C-70 20 -56 32 -36 34', '#d9ab12', 4));
      draw(ctx, box(-80, -10, 11, 10, 3), '#7a5410');
    }
    line(ctx, 'M-18 44Q-32 50 -40 42', fur, 11);
    draw(ctx, oval(-40, 38, 9), skin, edge, 4);
    for (const side of [-1, 1]) draw(ctx, oval(side * 38, 2, 13, 14), skin, edge, 4);
    draw(ctx, oval(0, 0, 36, 33), fur, edge, 5);
    draw(ctx, 'M0 -14C10 -26 30 -20 28 0C30 20 14 28 0 28C-14 28 -30 20 -28 0C-30 -20 -10 -26 0 -14Z', skin);
    face(ctx, 0, -2, 13, { size: 6, mouth: 'laugh', drop: 14, blinkAt: 0.65 });
  });
}

function paintElephant(ctx: Ctx, isTrunkUp: boolean) {
  // 鼻は、付け根から先へ向かって大きくふる。背中に鳥がいるので、体は動かさない。
  const reach = bend((p, wave) => turn(p, 104, 0, 7 * wave(3) * ramp(p.x, 108, 146)), 26);
  const tail = bend((p, wave) => void (p.x += p.x < -96 ? 6 * wave(4) * ramp(p.y, -10, 38) : 0));
  const [skin, edge, dark] = ['#a9bfda', '#4a5f85', '#8ba4c6'];
  groundShadow(ctx, 0, 88, 112, 12);
  moving([reach, tail, cheer('trunk', (p, strength) => turn(p, 104, 0, 16 * strength * ramp(p.x, 108, 146)))], () => {
    line(ctx, 'M-96 -10Q-116 10 -108 38', edge, 6);
    for (const x of [-56, 38]) draw(ctx, box(x, 34, 36, 54, 10), dark, edge, 5);
    draw(ctx, oval(-12, 0, 92, 72), skin, edge, 5, () => round(ctx, -12, 0, 92, 72));
    for (const x of [-84, 6]) {
      draw(ctx, box(x, 40, 38, 50, 10), skin, edge, 5);
      for (const toe of [9, 19, 29]) draw(ctx, oval(x + toe, 86, 4.5, 4), '#ffffff');
    }
    // 足と体のつなぎ目を隠す
    draw(ctx, box(-80, 26, 116, 28, 12), skin);
    // 鼻は、上げるか、下ろす。
    const trunk = isTrunkUp ? 'M104 6C142 22 158 -16 146 -56C142 -74 124 -78 120 -92' : 'M106 4C134 20 134 44 130 66C128 78 140 82 150 76';
    line(ctx, trunk, edge, 34);
    line(ctx, trunk, skin, 25);
    if (isTrunkUp) line(ctx, 'M138 -18l16 -4M136 -40l16 -4M134 0l14 6', edge, 3);
    else line(ctx, 'M121 34l16 -3M120 50l15 0M118 20l14 -6', edge, 3);
    draw(ctx, oval(76, -20, 50, 48), skin, edge, 5, () => round(ctx, 76, -20, 50, 48));
    draw(ctx, 'M90 14C92 32 104 38 116 32C108 28 106 20 106 10Z', '#ffffff', edge, 3);
    line(ctx, trunk.split('C')[0] + (isTrunkUp ? 'q8 4 14 2' : 'q8 6 14 12'), skin, 25);
    blinking(ctx, -24, 0.8, [[92, 8]], () => {
      draw(ctx, oval(92, -24, 7, 9), INK);
      draw(ctx, oval(89.5, -28, 3), '#ffffff');
    });
    draw(ctx, oval(84, -4, 10, 7), 'rgba(255, 110, 120, 0.5)');
    const flap = [stretch(4, 48, -20, 0.07, 0.02), cheer('trunk', (p, strength) => void (p.x = 48 + (p.x - 48) * (1 + 0.25 * strength)), Infinity)];
    moving(flap, () => draw(ctx, 'M52 -58C16 -84 -18 -60 -16 -18C-14 22 16 44 42 26C60 12 64 -30 52 -58Z', dark, edge, 5, () => draw(ctx, 'M44 -46C16 -64 -4 -46 -4 -16C-2 12 18 28 36 14C48 2 52 -26 44 -46Z', '#f2b7c6')));
  });
}

function paintBird(ctx: Ctx) {
  // 足は背中につけたまま、体をかしげる。
  const bob = bend((p, wave) => turn(p, 0, 24, 5 * wave(4) * ramp(-p.y, -26, -14)), 14);
  moving([bob, joy('bird', 0, 28)], () => {
    draw(ctx, 'M-20 4L-42 -4L-38 12Z', '#e0a800', '#8f6500', 3);
    line(ctx, 'M-4 18V28M6 18V28', '#b86a00', 4);
    draw(ctx, oval(0, 2, 25, 20), '#ffd93b', '#8f6500', 4, () => round(ctx, 0, 2, 25, 20));
    draw(ctx, oval(16, -14, 17, 16), '#ffd93b', '#8f6500', 4);
    draw(ctx, box(-4, -12, 24, 12), '#ffd93b');
    draw(ctx, 'M31 -18L46 -11L31 -6Z', '#ff8c2e', '#a34a00', 3);
    blinking(ctx, -17, 0.15, [[20, 5.5]], () => draw(ctx, oval(20, -17, 4), INK));
    moving(swing(8, 6, 0, 8), () => draw(ctx, 'M-16 -4C-6 -8 8 -4 8 6C-2 14 -14 10 -16 -4Z', '#f2b705', '#8f6500', 3));
  });
}

function paintLion(ctx: Ctx, isAsleep: boolean) {
  const [skin, edge, mane] = ['#ffc65a', '#8a4a10', '#d2691e'];
  groundShadow(ctx, 0, 66, 72, 9);
  moving(joy('lion', 0, 66, 0.1), () => {
    moving(bend((p, wave) => turn(p, 50, 52, 6 * wave(4) * ramp(p.x, 56, 74))), () => {
      line(ctx, 'M46 52Q82 52 76 22', edge, 11);
      line(ctx, 'M46 52Q82 52 76 22', skin, 4);
      draw(ctx, oval(76, 16, 11, 14), mane, edge, 3);
    });
    draw(ctx, 'M-46 66C-58 30 -30 14 0 14C30 14 58 30 46 66Z', skin, edge, 5);
    for (const x of [-26, 26]) {
      draw(ctx, oval(x, 60, 20, 11), '#ffd98a', edge, 4);
      line(ctx, `M${x - 5} 58v8M${x + 5} 58v8`, edge, 3);
    }
    moving([swing(2, 0, 30, 3), stretch(3, 0, 40, 0.012, 0.02)], () => {
      const petals = trace('たてがみ', (path) => {
        for (let i = 0; i < 12; i++) {
          const turn = (i / 12) * Math.PI * 2;
          path.moveTo(52 * Math.cos(turn) + 19, -10 + 50 * Math.sin(turn));
          path.ellipse(52 * Math.cos(turn), -10 + 50 * Math.sin(turn), 19, 19, 0, 0, Math.PI * 2);
        }
      });
      line(ctx, petals, edge, 9);
      draw(ctx, petals, mane);
      draw(ctx, oval(0, -10, 54, 52), mane);
      for (const side of [-1, 1]) draw(ctx, oval(side * 36, -46, 13), skin, edge, 4, () => draw(ctx, oval(side * 36, -44, 6), '#b8561a'));
      draw(ctx, oval(0, -8, 45, 42), skin, edge, 4, () => round(ctx, 0, -8, 45, 42));
      draw(ctx, oval(0, 12, 24, 16), '#fff0d0');
      if (isAsleep) {
        face(ctx, 0, -14, 20, { eyes: 'closed', mouth: 'none', size: 9, drop: 26 });
        draw(ctx, oval(0, 19, 6, 5), '#8e2440', INK, 3);
        // 鼻ちょうちん
        moving(stretch(3, 8, 20, 0.1, 0.1, 0.25), () => {
          draw(ctx, oval(22, 12, 17), 'rgba(205, 240, 255, 0.92)', '#4b93b8', 3);
          draw(ctx, oval(16, 5, 5, 4), '#ffffff');
        });
      } else {
        face(ctx, 0, -14, 20, { mouth: 'none', size: 8.5, drop: 26 });
        draw(ctx, 'M-20 8Q0 14 20 8C20 34 -20 34 -20 8Z', '#8e2440', INK, 3.5, () => draw(ctx, oval(0, 28, 11, 8), '#ff7d8e'));
      }
      draw(ctx, 'M-10 -4Q0 -8 10 -4Q8 6 0 7Q-8 6 -10 -4Z', '#7a3a1a');
    });
  });
}

function paintPool(ctx: Ctx) {
  draw(ctx, oval(594, 498, 126, 62), '#e6ecf2', '#8b9bb0', 5);
  draw(ctx, oval(594, 496, 108, 48), fade(ctx, 450, 545, '#4fc3ee', '#8fe3fa'), '#5a86a8', 4);
  for (const [x, y] of [[520, 480], [640, 474], [546, 528], [664, 512]]) {
    moving(drift(3, 6, 1, y / 90), () => line(ctx, `M${x - 16} ${y}q8 -7 16 0t16 0`, 'rgba(255,255,255,0.8)', 4));
  }
}

function paintPenguin(ctx: Ctx, phase: number) {
  groundShadow(ctx, 0, 42, 24, 5);
  moving([swing(4, 0, 42, 3.5, phase), joy('penguins', 0, 42, 0.14)], () => {
    for (const side of [-1, 1]) {
      draw(ctx, oval(side * 11, 41, 11, 6), '#ffa21f', '#a85f00', 3);
      moving(swing(8, side * 20, 0, side * 7, phase), () => draw(ctx, `M${side * 20} -6Q${side * 36} 6 ${side * 34} 24Q${side * 24} 22 ${side * 18} 12Z`, '#2d3a5c', '#161d33', 3));
    }
    draw(ctx, 'M-26 14C-28 -10 -26 -44 0 -44C26 -44 28 -10 26 14C26 34 14 42 0 42C-14 42 -26 34 -26 14Z', '#384872', '#161d33', 4, () => {
      draw(ctx, 'M0 -18C12 -36 24 -20 18 -4C26 20 14 42 0 42C-14 42 -26 20 -18 -4C-24 -20 -12 -36 0 -18Z', '#ffffff');
    });
    face(ctx, 0, -14, 10, { size: 4.5, mouth: 'none', drop: 8, blinkAt: 0.5 + phase });
    draw(ctx, 'M-7 -8H7L0 2Z', '#ffa21f', '#a85f00', 2.5);
  });
}

/** あひるの浮き輪 */
function paintSwimRing(ctx: Ctx) {
  moving([swing(3, 0, 10, 3.5), drift(3, 0, 2.5, 0.25), drift(2, 5, 0), joy('ring', 0, 20, 0.13)], () => {
    draw(ctx, oval(0, 14, 58, 7), 'rgba(20, 80, 130, 0.25)');
    draw(ctx, 'M-44 -6L-62 -20L-54 6Z', '#ffd93b', '#a87400', 4);
    draw(ctx, oval(0, 0, 50, 21), '#ffd93b', '#a87400', 4, () => round(ctx, 0, 0, 50, 21));
    draw(ctx, oval(-4, -6, 26, 8), '#3f9cc8', '#a87400', 4);
    draw(ctx, 'M24 2C22 -14 24 -24 26 -34C28 -56 66 -56 66 -32C66 -18 54 -14 52 -6C50 4 28 10 24 2Z', '#ffe66b', '#a87400', 4);
    draw(ctx, 'M63 -36Q80 -36 82 -28Q74 -20 62 -24Z', '#ff8c2e', '#a34a00', 3);
    draw(ctx, oval(50, -36, 4.5, 5.5), INK);
    draw(ctx, oval(46, -26, 5, 3.5), 'rgba(255, 110, 90, 0.5)');
  });
}

/** フラミンゴ。足もとが (0, 0) */
function paintFlamingo(ctx: Ctx, isWhite: boolean) {
  // 足はそのままで、首をのばしたり、かたむけたりする。
  const sway = bend((p, wave) => {
    p.x += 6 * wave(3, 0.2) * ramp(-p.y, 90, 190);
    p.y += 3 * wave(6, 0.1) * ramp(-p.y, 60, 170);
  });
  const [skin, dark, edge] = isWhite ? ['#ffffff', '#dfe6f2', '#6d7a96'] : ['#ff6f9f', '#e84a80', '#8f1f4a'];
  groundShadow(ctx, 4, 0, 34, 6);
  moving([sway, joy('flamingo', 6, 0, 0.08)], () => {
    line(ctx, 'M6 -70V-2h-12M22 -70L38 -44L10 -34', edge, 6);
    const neck = 'M-16 -96C-46 -108 -40 -140 -20 -146C0 -152 -2 -176 -16 -178';
    line(ctx, neck, edge, 21);
    line(ctx, neck, skin, 13);
    draw(ctx, 'M-32 -94C-26 -118 16 -122 34 -106C48 -100 54 -96 58 -88C40 -86 34 -66 8 -66C-16 -66 -34 -78 -32 -94Z', skin, edge, 4, () => round(ctx, 4, -94, 40, 28));
    draw(ctx, 'M-8 -98C10 -112 34 -106 48 -92C30 -90 24 -76 6 -78C-4 -80 -10 -88 -8 -98Z', dark, edge, 3);
    draw(ctx, oval(-20, -178, 17, 15), skin, edge, 4);
    draw(ctx, 'M-34 -184C-50 -180 -52 -164 -46 -156C-40 -160 -36 -168 -30 -170Z', '#ffe9c9', edge, 3);
    draw(ctx, 'M-50 -168C-51 -162 -49 -158 -46 -156C-43 -158 -41 -162 -39 -165Z', INK);
    blinking(ctx, -181, 0.45, [[-20, 5.5]], () => draw(ctx, oval(-20, -181, 4), INK));
  });
}

function paintSign(ctx: Ctx, isLeft: boolean) {
  moving([swing(3, 0, 18, 2.2), joy('sign', 0, 18, 0.1)], () => {
    draw(ctx, box(-7, -46, 14, 64, 4), '#a8703a', '#5f3a18', 4);
    at(ctx, 0, -72, () => draw(ctx, 'M-54 -28H28L58 0L28 28H-54Z', '#fff3cf', '#8a5527', 6, () => line(ctx, 'M-50 20H34', 'rgba(140, 80, 30, 0.2)', 6)), { flip: isLeft });
    // 足あとの印
    draw(ctx, 'M0 -72C14 -72 18 -54 8 -52Q0 -56 -8 -52C-18 -54 -14 -72 0 -72Z', '#e8622c');
    for (const [x, y] of [[-18, -74], [-7, -84], [7, -84], [18, -74]]) draw(ctx, oval(x, y, 5.5, 7), '#e8622c');
  });
}

function paintRabbit(ctx: Ctx) {
  const [fur, edge] = ['#fffaf2', '#9a7f78'];
  groundShadow(ctx, 0, 44, 36, 6);
  moving([stretch(3, 0, 44, -0.015, 0.03), joy('rabbit', 0, 46, 0.12)], () => {
    for (const side of [-1, 1]) {
      moving(swing(4, side * 10, -24, 5, side * 0.1), () => {
        draw(ctx, oval(side * 13, -44, 9, 26, side * 0.16), fur, edge, 4);
        draw(ctx, oval(side * 13, -42, 4, 17, side * 0.16), '#ffb3c4');
      });
    }
    draw(ctx, oval(0, 24, 27, 22), fur, edge, 4);
    for (const side of [-1, 1]) draw(ctx, oval(side * 15, 42, 13, 7), fur, edge, 4);
    draw(ctx, oval(0, -8, 30, 25), fur, edge, 4);
    face(ctx, 0, -11, 13, { size: 5.5, drop: 12, blinkAt: 0.05 });
    draw(ctx, oval(0, -4, 3.5, 2.6), '#ff7d95');
    at(ctx, 0, 26, () => moving([swing(6, 0, 10, 5), drift(6, 0, 1.5)], () => {
      draw(ctx, 'M-4 -10L-12 -22L-1 -17L6 -25L6 -11Z', '#4cb653', '#1f7032', 3);
      draw(ctx, 'M-9 -10C-4 -15 8 -14 10 -8C10 4 4 16 0 20C-6 14 -10 0 -9 -10Z', '#ff8a33', '#a34a00', 3);
    }));
  });
}

function paintPanda(ctx: Ctx, hasRibbon: boolean) {
  const [black, edge, white] = ['#3c3a4a', '#1f1d2b', '#ffffff'];
  groundShadow(ctx, 0, 80, 74, 10);
  moving(joy('ribbon', 0, 80, 0.07), () => {
    draw(ctx, oval(0, 34, 58, 50), white, edge, 5, () => {
      draw(ctx, 'M-70 -20H70V14Q0 34 -70 14Z', black);
      draw(ctx, 'M-60 60Q0 90 60 60V100H-60Z', 'rgba(40, 30, 80, 0.12)');
    });
    for (const side of [-1, 1]) {
      draw(ctx, oval(side * 44, 68, 23, 21), black, edge, 4);
      draw(ctx, oval(side * 45, 69, 12, 11), '#8f8a9e');
    }
    // 笹を口へ運びながら、頭を少しかしげる。
    const nod = [swing(3, 0, 14, 2.2), drift(6, 0, 1)];
    moving(nod, () => {
      for (const side of [-1, 1]) draw(ctx, oval(side * 40, -76, 20), black, edge, 4);
      draw(ctx, oval(0, -34, 60, 50), white, edge, 5, () => draw(ctx, 'M-70 -14Q0 24 70 -14V40H-70Z', 'rgba(40, 30, 80, 0.08)'));
      for (const side of [-1, 1]) {
        draw(ctx, oval(side * 24, -34, 14, 18, side * 0.5), black);
        blinking(ctx, -35, 0.7, [[side * 21, 8]], () => {
          draw(ctx, oval(side * 21, -35, 7, 8), white);
          draw(ctx, oval(side * 20, -34, 4.5, 5.5), INK);
        }, white);
        draw(ctx, oval(side * 40, -14, 9, 6), 'rgba(255, 110, 110, 0.45)');
      }
      draw(ctx, oval(0, -18, 9, 6), INK);
      line(ctx, 'M-12 -8Q-6 0 0 -8Q6 0 12 -8', INK, 4);
    });
    moving([swing(6, -20, 42, 3.5), drift(3, 1, 2)], () => {
      // 笹
      line(ctx, 'M-34 52L30 4', '#2f7d3a', 11);
      line(ctx, 'M-34 52L30 4', '#6cc24a', 6);
      draw(ctx, 'M24 8C28 -12 46 -20 60 -16C56 0 42 10 24 8Z', '#6cc24a', '#2f7d3a', 3);
      draw(ctx, 'M28 6C44 2 58 10 62 22C46 26 32 20 28 6Z', '#58b03c', '#2f7d3a', 3);
      for (const [x, y] of [[-20, 42], [14, 18]]) draw(ctx, oval(x, y, 15, 12, -0.6), black, edge, 4);
    });
    if (hasRibbon) {
      moving(nod, () => at(ctx, 36, -80, () => {
        for (const side of [-1, 1]) draw(ctx, `M0 0C${side * 14} -26 ${side * 38} -26 ${side * 36} -2C${side * 38} 22 ${side * 14} 20 0 0Z`, '#ff4d8d', '#961644', 4, () => draw(ctx, oval(side * 24, 8, 16, 10), 'rgba(120, 0, 60, 0.18)'));
        draw(ctx, oval(0, 0, 9), '#ffd43b', '#961644', 4);
      }, { angle: 0.3 }));
    }
  });
}

function paintTulips(ctx: Ctx, isBlue: boolean) {
  const sway = bend((p, wave) => void (p.x += 5 * wave(3, p.x / 200) * ramp(-p.y, -6, 84)), 20);
  moving([sway, joy('tulips', 0, 6)], () => {
    const [color, edge] = isBlue ? ['#4a50d8', '#20246e'] : ['#ffe14a', '#a87400'];
    for (const [x, y] of [[-42, -52], [40, -56], [0, -72]]) {
      line(ctx, `M${x} ${y}Q${x * 0.7} -20 ${x * 0.6} 6`, '#2f8a3a', 6);
      draw(ctx, `M${x * 0.6} 6C${x * 0.6 - 26} 0 ${x * 0.6 - 30} -22 ${x * 0.6 - 24} -32C${x * 0.6 - 8} -26 ${x * 0.6} -12 ${x * 0.6} 6Z`, '#5cc04c', '#2f8a3a', 3);
      draw(ctx, `M${x - 20} ${y - 24}Q${x - 10} ${y - 14} ${x - 9} ${y - 12}L${x} ${y - 28}L${x + 9} ${y - 12}Q${x + 14} ${y - 18} ${x + 20} ${y - 24}C${x + 24} ${y} ${x + 14} ${y + 12} ${x} ${y + 12}C${x - 14} ${y + 12} ${x - 24} ${y} ${x - 20} ${y - 24}Z`, color, edge, 4, () => draw(ctx, oval(x + 14, y, 10, 22), 'rgba(40, 20, 70, 0.14)'));
    }
  });
}

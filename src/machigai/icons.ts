import { at, box, type Ctx, draw, face, INK, line, oval, round, star, trace } from './brush';

// ボタンや印に使う小さな絵。どれも真ん中が (0, 0) で、100 x 100 の枠に収まる。

export const RING_COLOR = '#f03e3e';

/** 虫めがね。isOn が false なら、まだ見つけていない印の、からっぽの形。 */
export function paintLens(ctx: Ctx, isOn = true) {
  const [edge, rim, handle] = isOn ? ['#8a4b00', '#ffc928', '#f0476a'] : ['#b7a88a', '#efe6d2', '#e3d8c0'];
  line(ctx, 'M16 16L36 36', edge, 23);
  line(ctx, 'M20 20L36 36', handle, 14);
  draw(ctx, oval(-9, -9, 35), rim, edge, 4);
  draw(ctx, oval(-9, -9, 24), isOn ? '#c9f1ff' : '#fffaf0', edge, 4);
  if (isOn) draw(ctx, star(-9, -8, 19, 10), '#ff9d1f', '#ff9d1f', 3);
  else line(ctx, 'M-22 -14Q-19 -23 -10 -25', '#ffffff', 5);
}

/** 顔のある虫めがね。ひんとのボタンや、画面の切り替えに出る。 */
export function paintLensFriend(ctx: Ctx) {
  line(ctx, 'M16 16L36 36', '#8a4b00', 23);
  line(ctx, 'M20 20L36 36', '#f0476a', 14);
  draw(ctx, oval(-7, -7, 37), '#ffc928', '#8a4b00', 4);
  draw(ctx, oval(-7, -7, 27), '#c9f1ff', '#8a4b00', 4, () => draw(ctx, oval(-18, -20, 9, 5, -0.6), '#ffffff'));
  face(ctx, -7, -9, 10, { size: 4.6, mouth: 'laugh', drop: 10 });
}

/** 全部見つけた絵に付ける、はなまる */
export function paintFlowerMark(ctx: Ctx) {
  const petals = trace('はなまるの花びら', (path) => {
    for (let i = 0; i <= 80; i++) {
      const turn = (i / 80) * Math.PI * 2;
      const radius = 38 + 7 * Math.cos(turn * 8);
      path.lineTo(radius * Math.cos(turn), radius * Math.sin(turn));
    }
    path.closePath();
  });
  const spiral = trace('はなまるのうずまき', (path) => {
    for (let i = 0; i <= 70; i++) {
      const turn = (i / 70) * Math.PI * 4.4;
      const radius = 4 + (i / 70) * 20;
      path.lineTo(radius * Math.cos(turn), radius * Math.sin(turn));
    }
  });
  line(ctx, petals, '#ffffff', 15);
  draw(ctx, petals, '#fff3b8');
  line(ctx, petals, RING_COLOR, 7);
  line(ctx, spiral, RING_COLOR, 7);
}

/** 開いた扉から出ていく矢印。「やめる」の目印 */
export function paintDoor(ctx: Ctx) {
  draw(ctx, box(-40, -44, 52, 88, 5), '#8a5527', INK, 4);
  draw(ctx, box(-32, -36, 36, 80, 2), '#fff0a8');
  draw(ctx, 'M-36 -40L-8 -28V56L-36 44Z', '#d9914a', INK, 4);
  draw(ctx, oval(-15, 12, 4), '#fff0a8');
  draw(ctx, 'M2 -8H22V-22L46 2L22 26V12H2Z', '#3b8fe0', '#ffffff', 4);
}

/** メニューのボタンの絵。少し違う 2 枚の絵と、虫めがね。大きさは 500 x 400 */
export function paintMenuPicture(ctx: Ctx) {
  ctx.fillStyle = '#ffd95a';
  ctx.fillRect(0, 0, 500, 400);
  for (let i = 0; i < 40; i++) draw(ctx, oval((i % 8) * 70 + (Math.floor(i / 8) % 2) * 35, Math.floor(i / 8) * 92 + 14, 9), 'rgba(255, 255, 255, 0.5)');
  for (const side of [0, 1]) {
    at(ctx, side === 0 ? 132 : 368, side === 0 ? 176 : 190, () => {
      draw(ctx, box(-108, -142, 216, 284, 22), 'rgba(120, 70, 0, 0.25)');
      draw(ctx, box(-112, -150, 224, 284, 22), '#ffffff');
      draw(ctx, box(-100, -138, 200, 260, 14), '#8edcff', undefined, 0, () => paintMenuCat(ctx, side === 1));
    }, { angle: side === 0 ? -0.05 : 0.05 });
  }
  at(ctx, 252, 300, () => paintLens(ctx), { scale: 1.75 });
}

/** 丘の上のねこ。右の絵だけ、帽子をかぶって、ちょうの代わりに花がある。 */
function paintMenuCat(ctx: Ctx, isChanged: boolean) {
  draw(ctx, oval(66, -100, 26), '#ffe04a', '#f0a000', 4);
  draw(ctx, 'M-120 60C-60 20 40 20 120 56V160H-120Z', '#7fd05a');
  at(ctx, 0, 34, () => {
    draw(ctx, 'M-46 -20L-44 -76L-14 -54H14L44 -76L46 -20Z', '#ffa94d', '#8a4a10', 5);
    draw(ctx, oval(0, 58, 42, 40), '#ffa94d', '#8a4a10', 5);
    draw(ctx, oval(0, -14, 54, 45), '#ffa94d', '#8a4a10', 5, () => {
      round(ctx, 0, -14, 54, 45);
      for (const x of [-14, 0, 14]) line(ctx, `M${x} -62V-44`, '#d9731a', 7);
    });
    face(ctx, 0, -18, 24, { size: 9, mouth: 'laugh', drop: 21 });
    if (isChanged) {
      draw(ctx, 'M-34 -50C-30 -92 30 -92 34 -50Z', '#e8304f', '#7a0e2a', 5);
      draw(ctx, box(-48, -56, 96, 14, 7), '#ffffff', '#7a0e2a', 5);
      draw(ctx, oval(0, -84, 11), '#ffffff', '#7a0e2a', 4);
    }
  });
}

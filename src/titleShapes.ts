// タイトル画面の、題名のまわりに集まった色とりどりの図形。「はじめる」を押すと画面いっぱいに飛び散り、
// メニューの後ろを流れる図形（menuBackground.ts）の場所まで飛んで、入れ替わる。
// ゲームの画面の外側まで飛べるように、ページ全体に広がる要素で作る。見た目は index.html の CSS にある。

type Kind = 'circle' | 'triangle' | 'square' | 'ring';

/**
 * 図形の種類、真ん中からの位置、大きさ、色、傾き。長さは、ゲームの中の座標（画面の幅が 720）と同じ単位。
 * 種類の順番は、入れ替わる先の menuBackground.ts の図形とそろえる。
 */
const SHAPES: [kind: Kind, x: number, y: number, size: number, color: string, angle: number][] = [
  ['circle', -212, -390, 130, '#ffd43b', 0],
  ['triangle', -30, -410, 150, '#ff6b6b', -14],
  ['square', 180, -390, 116, '#51cf66', 16],
  ['ring', 252, -260, 130, '#ffffff', 0],
  ['circle', -272, -236, 96, '#ff8787', 0],
  ['triangle', 272, -90, 120, '#ffe066', 20],
  ['square', -264, -66, 118, '#845ef7', -18],
  ['ring', -48, 34, 112, '#ff922b', 0],
  ['circle', 254, 60, 108, '#4c6ef5', 0],
  ['triangle', -272, 126, 116, '#20c997', 24],
  ['square', 250, 306, 120, '#ff922b', -12],
  ['ring', -226, 338, 128, '#f783ac', 0],
  ['circle', -28, 406, 104, '#51cf66', 0],
  ['triangle', 138, 462, 122, '#4c6ef5', -20],
  // ここから下は、横に広い画面でだけ見える。入れ替わる先はなく、外へ飛んでいく。
  ['square', -560, -300, 150, '#ff922b', 14],
  ['circle', 560, -330, 160, '#ff6b6b', 0],
  ['triangle', -600, 220, 170, '#ffd43b', -12],
  ['ring', 590, 190, 160, '#ffffff', 0],
];
const BURST_COLORS = ['#ffd43b', '#ff6b6b', '#ffffff', '#51cf66', '#ff922b', '#4c6ef5'];
const BURST_COUNT = 18;
/** 飛び散って、流れる図形と入れ替わるまで（ミリ秒） */
const FLY_TIME = 950;

export interface TitleShapes {
  /** ボタンのあったところから紙吹雪を飛ばし、図形を画面いっぱいに散らす。終わると自分で片付く。 */
  burst: (isReduced: boolean) => void;
}

/** buttonY は、「はじめる」のボタンの位置（画面の真ん中から下への長さ） */
export function showTitleShapes(buttonY: number): TitleShapes {
  const flowing = document.querySelector<HTMLElement>('.menu-shapes');
  // 流れる図形は、飛んできた図形と入れ替わるまで隠しておく。
  flowing?.classList.add('waiting');

  const layer = document.createElement('div');
  layer.className = 'title-shapes';
  const shapes = SHAPES.map(([kind, x, y, size, color, angle], i) => {
    const shape = addShape(layer, kind, x, y, size, color);
    shape.style.setProperty('--angle', `${angle}deg`);
    shape.style.animationDelay = `${-i * 0.37}s`;
    return shape;
  });
  // 流れる図形のすぐ上、ゲームの画面の下に置く。
  (flowing ?? document.body.firstChild)?.after(layer);

  return {
    burst(isReduced) {
      flowing?.classList.remove('waiting');
      if (isReduced) {
        layer.animate({ opacity: [1, 0] }, { duration: 200, fill: 'forwards' });
      } else {
        const targets = [...(flowing?.children ?? [])];
        shapes.forEach((shape, i) => flyAway(shape, targets[i]));
        for (let i = 0; i < BURST_COUNT; i++) throwPaper(layer, i, buttonY);
      }
      window.setTimeout(() => layer.remove(), FLY_TIME + 100);
    },
  };
}

function addShape(layer: HTMLElement, kind: Kind, x: number, y: number, size: number, color: string) {
  const shape = document.createElement('span');
  shape.className = kind;
  const values = { '--x': x, '--y': y, '--size': `calc(${size} * var(--unit))`, '--color': color };
  for (const [name, value] of Object.entries(values)) shape.style.setProperty(name, String(value));
  layer.append(shape);
  return shape;
}

/** 外へ勢いよく飛び、target の場所と大きさまで行って、薄くなって消える。 */
function flyAway(shape: HTMLElement, target: Element | undefined) {
  const from = centerOf(shape);
  const outward = { x: from.x - window.innerWidth / 2, y: from.y - window.innerHeight / 2 };
  const to = target ? centerOf(target) : { x: from.x + outward.x * 1.5, y: from.y + outward.y * 1.5, size: from.size };
  const start = getComputedStyle(shape).transform;
  const move = (x: number, y: number, scale: number, turn: number) => `translate(${x}px, ${y}px) scale(${scale}) rotate(${turn}deg)`;
  shape.animate(
    [
      { transform: start, opacity: 1, easing: 'cubic-bezier(0.15, 0.7, 0.4, 1)' },
      { transform: move(outward.x * 0.55, outward.y * 0.4, 1.35, 120), opacity: 1, offset: 0.4, easing: 'ease-in-out' },
      { transform: move(to.x - from.x, to.y - from.y, to.size / from.size, 260), opacity: 0 },
    ],
    { duration: FLY_TIME, fill: 'forwards' },
  );
}

/** ボタンのところから、小さな紙を 1 枚飛ばす。 */
function throwPaper(layer: HTMLElement, i: number, buttonY: number) {
  const angle = (i / BURST_COUNT) * Math.PI * 2;
  const kind = (['circle', 'triangle', 'square'] as const)[i % 3];
  const paper = addShape(layer, kind, Math.cos(angle) * 120, buttonY + Math.sin(angle) * 50, 40, BURST_COLORS[i % BURST_COLORS.length]);
  const unit = paper.offsetWidth / 40;
  const reach = (i % 2 === 0 ? 330 : 230) * unit;
  paper.animate(
    [
      { transform: 'scale(0.4)', opacity: 1, easing: 'cubic-bezier(0.1, 0.8, 0.4, 1)' },
      { transform: `translate(${Math.cos(angle) * reach}px, ${Math.sin(angle) * reach}px) rotate(${200 + i * 20}deg)`, opacity: 1, offset: 0.65 },
      { transform: `translate(${Math.cos(angle) * reach}px, ${Math.sin(angle) * reach + 60 * unit}px) rotate(${260 + i * 20}deg) scale(0.6)`, opacity: 0 },
    ],
    { duration: 750, fill: 'forwards' },
  );
}

function centerOf(element: Element) {
  const { left, top, width, height } = element.getBoundingClientRect();
  return { x: left + width / 2, y: top + height / 2, size: (element as HTMLElement).offsetWidth };
}

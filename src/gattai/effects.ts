import Phaser from 'phaser';
import { prefersReducedMotion } from '../common';
import { formulaText } from './formula';
import { BLEND_BELLY, BLEND_DOTS, BLEND_HEIGHT, BLEND_WIDTH, paintBlend, paintBook, paintCount, paintGlow, paintHand, paintHeart, paintStar } from './icons';
import { COLORS, INK, pairColors, type Ui } from './ui';

// 広場の上に重ねる、合体の姿、式、星、手などの演出。

type Images = Phaser.GameObjects.Image[];

/** 高さが、下の絵より必ず手前になる順番 */
export const DEPTH = { held: 5000, blend: 6000, formula: 7000, spark: 8000 };

/** 合体の途中の姿。足もとの真ん中が (x, y) */
export function addBlend(ui: Ui, x: number, y: number, first: number, second: number, scale: number) {
  const width = BLEND_WIDTH + 14;
  const height = BLEND_HEIGHT + 14;
  return ui.image(`blend-${first}-${second}`, width, height, 0.5, (height - 6) / height, scale, (ctx) => paintBlend(ctx, first, second)).setPosition(x, y).setDepth(DEPTH.blend);
}

/** 合体の途中の、点の並びの真ん中と倍率 */
export const blendDots = (y: number, scale: number) => ({ y: y + BLEND_BELLY * scale, scale: BLEND_DOTS * scale });

/** 「3 + 4 = 7」の式。数え終わるまで、答えは「?」のままにする。 */
export class Formula {
  readonly root: Phaser.GameObjects.Container;
  private answer: Phaser.GameObjects.Image;
  private readonly answerX: number;

  constructor(
    private readonly ui: Ui,
    x: number,
    y: number,
    private readonly first: number,
    private readonly second: number,
    private readonly color: string,
    private readonly size: number,
  ) {
    const { scene } = ui;
    const [a, b] = pairColors(first, second);
    const step = size * 0.86;
    // 答えが 10 なら 2 けたなので、幅を足す。
    const last = first + second === 10 ? step * 0.2 : 0;
    const [firstText, plus, secondText, equal] = formulaText(first, second, false);
    const parts: Images = [
      ui.numeral(firstText, a, size).setX(-step * 2 - last),
      ui.numeral(plus, INK, size * 0.74).setX(-step - last),
      ui.numeral(secondText, b, size).setX(-last),
      ui.numeral(equal, INK, size * 0.74).setX(step - last),
    ];
    this.answerX = step * 2 + last * 0.4;
    const width = step * 5 + last * 2 + size * 0.5;
    const height = size * 1.34;
    const panel = scene.add.graphics();
    panel.fillStyle(0x5a3a6e, 0.22).fillRoundedRect(-width / 2, -height / 2 + 8, width, height, height / 2);
    panel.fillStyle(0xffffff, 0.94).fillRoundedRect(-width / 2, -height / 2, width, height, height / 2);
    this.root = scene.add.container(x, y, [panel, ...parts]).setDepth(DEPTH.formula);
    this.width = width;
    this.answer = this.addAnswer(false);
  }

  readonly width: number;

  private addAnswer(isCounted: boolean) {
    const text = formulaText(this.first, this.second, isCounted)[4];
    const answer = this.ui.numeral(text, isCounted ? this.color : '#c9bdd8', this.size * 1.12).setX(this.answerX);
    this.root.add(answer);
    return answer;
  }

  /** 数え終わったときに呼ぶ。「?」を答えに変える。 */
  showAnswer() {
    this.answer.destroy();
    this.answer = this.addAnswer(true);
    if (!prefersReducedMotion()) popOnce(this.answer, 1.5, 260);
  }

  /** 右下に、図鑑の本と「はじめて！」を出す。 */
  addNewMark() {
    const { scene } = this.ui;
    const panel = scene.add.graphics();
    panel.fillStyle(COLORS.pink.edge).fillRoundedRect(-124, -33, 248, 66, 33);
    panel.lineStyle(5, 0xffffff).strokeRoundedRect(-124, -33, 248, 66, 33);
    const words = this.ui.words(28, 0, 'はじめて！', 34).setColor('#ffffff');
    const mark = scene.add.container(this.width / 2 - 132, -this.size * 0.86, [panel, this.ui.icon(['book', paintBook], -88, 0, 62), words]);
    this.root.add(mark);
    if (!prefersReducedMotion()) popOnce(mark, 1.6, 320);
  }
}

/** 「7は 3と 4」。分かれたところで、少しの間だけ出す。 */
export function addSplitWords(ui: Ui, x: number, y: number, sum: number, first: number, second: number, color: string) {
  const [a, b] = pairColors(first, second);
  const size = 92;
  const items = [ui.numeral(sum, color, size), ui.words(0, 8, 'は', 50), ui.numeral(first, a, size), ui.words(0, 8, 'と', 50), ui.numeral(second, b, size)];
  const widths = [sum === 10 ? 124 : 74, 62, 74, 62, 74];
  const total = widths.reduce((sumOf, width) => sumOf + width, 0);
  let left = -total / 2;
  items.forEach((item, i) => {
    item.setX(left + widths[i] / 2);
    left += widths[i];
  });
  const panel = ui.scene.add.graphics();
  panel.fillStyle(0x5a3a6e, 0.22).fillRoundedRect(-total / 2 - 28, -50, total + 56, 116, 58);
  panel.fillStyle(0xffffff, 0.94).fillRoundedRect(-total / 2 - 28, -58, total + 56, 116, 58);
  return { root: ui.scene.add.container(x, y, [panel, ...items]).setDepth(DEPTH.formula), width: total + 56 };
}

/** 一度だけ、大きくなってから元の大きさに戻す。 */
export function popOnce(target: Phaser.GameObjects.Image | Phaser.GameObjects.Container, grow: number, duration: number) {
  const { scaleX, scaleY } = target;
  target.scene.tweens.add({ targets: target, scaleX: { from: scaleX * grow, to: scaleX }, scaleY: { from: scaleY * grow, to: scaleY }, duration, ease: 'Back.Out' });
}

/** 星やハートが、まわりにはじける。 */
export function burst(ui: Ui, x: number, y: number, reach: number, count: number, kind: 'star' | 'heart' = 'star') {
  const { scene } = ui;
  if (prefersReducedMotion()) return;
  const colors = ['#ffd43b', '#ff8fb0', '#7ed0ff', '#a6e36e'];
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2 + 0.3;
    const color = colors[i % colors.length];
    const image = kind === 'heart' ? ui.icon(['heart', paintHeart], x, y, 46) : ui.icon([`star-${color}`, (ctx) => paintStar(ctx, color)], x, y, i % 2 === 0 ? 50 : 34);
    const far = reach * (i % 2 === 0 ? 1 : 0.72);
    scene.tweens.add({
      targets: image.setDepth(DEPTH.spark),
      x: x + Math.cos(angle) * far,
      y: y + Math.sin(angle) * far,
      angle: 160,
      scale: { from: image.scale * 1.2, to: 0 },
      duration: 620,
      ease: 'Cubic.Out',
      onComplete: () => image.destroy(),
    });
  }
}

/** 数えられた点のうしろで、ぽっと光る。 */
export function flashDot(ui: Ui, x: number, y: number, size: number) {
  const glow = ui.icon(['glow', paintGlow], x, y, size).setDepth(DEPTH.blend + 2);
  ui.scene.tweens.add({ targets: glow, alpha: { from: 1, to: 0 }, duration: 420, ease: 'Sine.In', onComplete: () => glow.destroy() });
}

/** 数えた点の上に重ねる数字。size は、点の大きさ */
export function addCount(ui: Ui, x: number, y: number, count: number, size: number) {
  return ui.image(`count-${count}`, 100, 100, 0.5, 0.5, size / 100, (ctx) => paintCount(ctx, count)).setPosition(x, y).setDepth(DEPTH.blend + 4);
}

/** 紙吹雪 */
export function rainPaper(ui: Ui, width: number, height: number, count: number) {
  const { scene } = ui;
  if (prefersReducedMotion()) return;
  for (let i = 0; i < count; i++) {
    const color = Phaser.Utils.Array.GetRandom([0xff5470, 0x3b9ee8, 0xffffff, 0x51b84a, 0xff922b, 0xb87aee, 0xffd43b]);
    const x = Phaser.Math.Between(20, width - 20);
    const paper = (i % 2 === 0 ? scene.add.rectangle(x, -30, 16, 24, color) : scene.add.circle(x, -30, 10, color)).setDepth(DEPTH.spark);
    scene.tweens.add({ targets: paper, y: height + 30, angle: Phaser.Math.Between(180, 720), delay: Phaser.Math.Between(0, 900), duration: Phaser.Math.Between(1600, 2800), onComplete: () => paper.destroy() });
  }
}

/** 手本の手 */
export const addHand = (ui: Ui, x: number, y: number) =>
  ui.image('hand', 120, 130, 0.45, 0.06, 0.95, paintHand).setPosition(x, y).setDepth(DEPTH.spark);

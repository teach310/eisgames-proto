// ゲームを選ぶ画面の背景。薄い色の図形が、下から上へゆっくり流れ続ける。
// ゲームの画面の外側（縦長や横長の画面で余るところ）までつながって見えるように、
// Phaser の中ではなく、ページ全体に広がる要素を後ろに置く。動きと色は index.html の CSS にある。

const SHAPES = ['circle', 'triangle', 'square', 'ring'];
const SHAPE_COUNT = 14;

/** 背景を出す。返ってきた関数を呼ぶと片付ける。 */
export function showMenuBackground(): () => void {
  const layer = document.createElement('div');
  layer.className = 'menu-shapes';
  for (let i = 0; i < SHAPE_COUNT; i++) {
    const shape = document.createElement('span');
    shape.className = SHAPES[i % SHAPES.length];
    // 横の位置と流れ始める時期を、かたよらないように少しずつずらす（0.618 は黄金比）。
    const seconds = 50 + ((i * 7) % 5) * 7;
    shape.style.left = `${((i + 0.5) / SHAPE_COUNT) * 100}%`;
    shape.style.setProperty('--size', `${9 + ((i * 5) % 4) * 3}vmin`);
    shape.style.animationDuration = `${seconds}s`;
    // 始まりを過去にして、開いたときにはもう画面全体に散らばっているようにする。
    shape.style.animationDelay = `${-((i * 0.618) % 1) * seconds}s`;
    layer.append(shape);
  }
  document.body.prepend(layer);
  document.documentElement.classList.add('menu');

  return () => {
    layer.remove();
    document.documentElement.classList.remove('menu');
  };
}

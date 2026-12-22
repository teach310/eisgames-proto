import { ball, cloud, paper, toCssImage, waves } from './washiArt';

// リバーシの画面の背景。生成りの和紙に、青海波（波の文様）をごく薄く入れ、
// 端に金の雲と手まりを置く。
// メニューの背景（menuBackground.ts）と同じように、ページ全体に広がる要素を後ろに置く。
// 動かさないので、対戦中の負担にならない。置く場所と大きさは index.html の CSS にある。

/** 背景を出す。返ってきた関数を呼ぶと片付ける。 */
export function showRoomBackground(): () => void {
  const layer = document.createElement('div');
  layer.className = 'room';
  const parts = [
    ['paper', paper()],
    ['waves', waves()],
    ['cloud top-left', cloud()],
    ['cloud top-right', cloud()],
    ['cloud bottom-left', cloud()],
    ['cloud bottom-right', cloud()],
    ['ball left', ball('#d9523f', '#f6c445')],
    ['ball right', ball('#3f7fb5', '#f4a6b5')],
  ];
  for (const [className, picture] of parts) {
    const element = document.createElement('span');
    element.className = className;
    element.style.backgroundImage = toCssImage(picture);
    layer.append(element);
  }
  document.body.prepend(layer);
  document.documentElement.classList.add('in-room');

  return () => {
    layer.remove();
    document.documentElement.classList.remove('in-room');
  };
}

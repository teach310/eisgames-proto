import { toCssImage } from '../reversi/washiArt';

// がったいモンスターの画面の背景。明るい空と、花の咲く丘の広場。ページ全体に広げる。色と場所は index.html の CSS にある。

/** 横長にも縦長にも切り出せるように、下の真ん中をそろえて、画面いっぱいに広げる。 */
function land() {
  const flower = (x: number, y: number, size: number, color: string) =>
    `<g transform="translate(${x} ${y}) scale(${size})"><g fill="${color}">${[0, 72, 144, 216, 288].map((turn) => `<circle cy="-9" r="7.5" transform="rotate(${turn})"/>`).join('')}</g><circle r="6" fill="#ffd43b"/></g>`;
  const cloud = (x: number, y: number, size: number) =>
    `<g transform="translate(${x} ${y}) scale(${size})" fill="#fff" fill-opacity=".85"><circle cx="-46" r="26"/><circle cx="-8" cy="-20" r="38"/><circle cx="40" cy="-4" r="30"/><rect x="-70" y="-4" width="140" height="30" rx="15"/></g>`;
  const tree = (x: number, y: number, size: number, color: string) =>
    `<g transform="translate(${x} ${y}) scale(${size})"><rect x="-9" y="-30" width="18" height="50" rx="7" fill="#b98556"/><circle cy="-74" r="50" fill="${color}"/><circle cx="-32" cy="-50" r="34" fill="${color}"/><circle cx="34" cy="-50" r="34" fill="${color}"/><circle cx="-14" cy="-90" r="14" fill="#fff" fill-opacity=".3"/></g>`;
  const flowers = Array.from({ length: 46 }, (_, i) => {
    const x = (i * 397) % 2000;
    const y = 640 + ((i * 233) % 940);
    return flower(x, y, 0.75 + ((i * 7) % 5) * 0.13, ['#ffffff', '#ffc2dc', '#fff0a8', '#d9c4ff'][i % 4]);
  }).join('');
  const tufts = Array.from({ length: 60 }, (_, i) => `<path d="M${(i * 271 + 90) % 2000} ${600 + ((i * 173) % 980)}q-3 -14 -10 -18m10 18q0 -18 1 -22m-1 22q4 -13 11 -16"/>`).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="2000" height="1600" viewBox="0 0 2000 1600">
<defs><linearGradient id="s" x2="0" y2="1"><stop stop-color="#a9e2ff"/><stop offset=".34" stop-color="#e6f7ff"/><stop offset=".4" stop-color="#fff3e2"/></linearGradient>
<linearGradient id="g" x2="0" y2="1"><stop stop-color="#c9f09a"/><stop offset="1" stop-color="#9adf7a"/></linearGradient></defs>
<rect width="2000" height="1600" fill="url(#s)"/>${cloud(620, 150, 1.2)}${cloud(1330, 110, 1.4)}${cloud(960, 260, 0.9)}${cloud(260, 260, 1.5)}${cloud(1760, 280, 1.3)}
<path d="M0 520C180 380 420 400 640 480C860 360 1180 350 1400 470C1600 380 1840 390 2000 500V1600H0Z" fill="#a5e3c0"/>
${tree(700, 520, 0.9, '#7fcf8e')}${tree(1290, 510, 1, '#8ed694')}${tree(250, 500, 1.2, '#7fcf8e')}${tree(1740, 500, 1.1, '#8ed694')}
<path d="M0 590C400 480 760 500 1000 510C1260 500 1640 480 2000 580V1600H0Z" fill="url(#g)"/>
<g fill="none" stroke="#7cc65c" stroke-width="5" stroke-linecap="round">${tufts}</g>${flowers}</svg>`;
}

let image = '';

/** 背景を出す。返ってきた関数を呼ぶと片付ける。 */
export function showGattaiBackground(): () => void {
  image ||= toCssImage(land());
  const layer = document.createElement('div');
  layer.className = 'gattai-land';
  layer.style.backgroundImage = image;
  document.body.prepend(layer);
  document.documentElement.classList.add('in-gattai');
  return () => {
    layer.remove();
    document.documentElement.classList.remove('in-gattai');
  };
}

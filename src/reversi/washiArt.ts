// 和の絵。背景とふすまで使う。どれも SVG の文字列を返す。

function svg(width: number, height: number, content: string) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">${content}</svg>`;
}

/** 和紙の地。すき込んだ繊維と、散らした金箔。敷きつめて使う。 */
export function paper() {
  const fibers = Array.from({ length: 16 }, (_, i) => {
    const x = 20 + ((i * 97) % 260);
    const y = 16 + ((i * 61) % 268);
    const dx = 14 + ((i * 7) % 18);
    const dy = ((i * 13) % 24) - 12;
    return `<path d="M${x} ${y}q${dx / 2} ${dy} ${dx} ${dy / 3}"/>`;
  }).join('');
  const flakes = Array.from({ length: 9 }, (_, i) => {
    const size = 3 + ((i * 5) % 4);
    return `<rect x="${(i * 113 + 40) % 290}" y="${(i * 71 + 24) % 290}" width="${size}" height="${size}" transform="rotate(${i * 23} 150 150)"/>`;
  }).join('');
  return svg(300, 300, `<g fill="none" stroke="#c9a873" stroke-opacity=".34" stroke-width="1.3">${fibers}</g><g fill="#e3b23c" fill-opacity=".55">${flakes}</g>`);
}

/** 青海波。下の段ほど手前に重ねる。敷きつめて使う。 */
export function waves() {
  let content = '';
  for (let row = 0; row <= 4; row++) {
    for (let x = row % 2 === 0 ? 0 : 40; x <= 80; x += 80) {
      content += [38, 28, 18, 8].map((r) => `<circle cx="${x}" cy="${row * 20}" r="${r}"/>`).join('');
    }
  }
  return svg(80, 40, `<g fill="#fdf3dc" stroke="#4d93ad" stroke-width="2.6">${content}</g>`);
}

/** 金の雲。横長の丸い帯を重ねて、1 つの雲にする。 */
export function cloud() {
  const bands = [[60, 12, 200, 36], [10, 42, 300, 38], [110, 74, 230, 34], [40, 102, 180, 30]]
    .map(([x, y, width, height]) => `<rect x="${x}" y="${y}" width="${width}" height="${height}" rx="${height / 2}"/>`)
    .join('');
  return svg(
    350,
    144,
    `<defs><linearGradient id="g" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="350" y2="144"><stop offset="0" stop-color="#fbe6a4"/><stop offset=".5" stop-color="#f3cd6b"/><stop offset="1" stop-color="#f8dc93"/></linearGradient></defs>` +
      `<g fill="#dfa93d" stroke="#dfa93d" stroke-width="5">${bands}</g><g fill="url(#g)">${bands}</g>`,
  );
}

/** 手まり。丸の中に、糸をかけた花の形を入れる。 */
export function ball(main: string, accent: string) {
  const thread = '#fff6e0';
  const petals = Array.from({ length: 8 }, (_, i) => {
    const turn = `rotate(${i * 45} 60 60)`;
    return `<path d="M60 60Q42 32 60 8Q78 32 60 60" fill="${i % 2 === 0 ? accent : thread}" transform="${turn}"/><path d="M60 54Q52 36 60 20Q68 36 60 54" fill="${main}" transform="${turn}"/>`;
  }).join('');
  return svg(
    120,
    120,
    `<circle cx="60" cy="60" r="56" fill="${main}"/>${petals}<circle cx="60" cy="60" r="7" fill="${thread}"/>` +
      `<circle cx="60" cy="60" r="55" fill="none" stroke="#6b3a1e" stroke-opacity=".55" stroke-width="3"/>`,
  );
}

/** 要素の背景に置けるようにする。 */
export function toCssImage(picture: string) {
  return `url("data:image/svg+xml,${encodeURIComponent(picture)}")`;
}

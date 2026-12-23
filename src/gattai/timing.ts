// 合体の演出の長さ（ミリ秒）。初めての組み合わせはゆっくり数え、慣れたら短くする。

export interface CombineTimes {
  /** くっついて、点が並ぶまで */
  squeeze: number;
  /** 点を 1 つ数えるごと */
  step: number;
  /** 数え終わってから、変身するまで */
  hold: number;
  /** 変身して、落ち着くまで */
  reveal: number;
}

export function combineTimes(sum: number, seen: number): CombineTimes {
  if (seen === 0) return { squeeze: 480, step: Math.min(190, 1150 / sum), hold: 260, reveal: 480 };
  if (seen === 1) return { squeeze: 380, step: Math.min(130, 800 / sum), hold: 180, reveal: 420 };
  return { squeeze: 300, step: Math.min(75, 450 / sum), hold: 110, reveal: 380 };
}

export function totalTime(sum: number, { squeeze, step, hold, reveal }: CombineTimes) {
  return squeeze + step * sum + hold + reveal;
}

import type { CardColors } from '../cardButton';
import type { Animal } from './animals';
import type { Level } from './cpu';

export interface Opponent {
  level: Level;
  name: string;
  animal: Animal;
  /** 相手選びの画面での顔の大きさ。強いほど大きくする。 */
  size: number;
  colors: CardColors;
}

/** 対戦相手。弱い順に並べる。 */
export const OPPONENTS: Opponent[] = [
  { level: 'weak', name: 'ひよこ', animal: 'chick', size: 120, colors: { edge: 0xffc531, side: 0xc08600 } },
  { level: 'normal', name: 'いぬ', animal: 'dog', size: 165, colors: { edge: 0x3f9ae8, side: 0x1b5f9e } },
  { level: 'strong', name: 'らいおん', animal: 'lion', size: 212, colors: { edge: 0xf3702a, side: 0xa8410b } },
];

/** おすすめの相手。まだ勝っていない中で一番弱い相手。全部に勝ったら、一番強い相手。 */
export function recommendOpponent(beaten: ReadonlySet<Level>): Opponent {
  return OPPONENTS.find(({ level }) => !beaten.has(level)) ?? OPPONENTS[OPPONENTS.length - 1];
}

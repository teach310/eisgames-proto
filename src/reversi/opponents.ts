import type { Animal } from './animals';
import type { Level } from './cpu';
import type { PLATES } from './japaneseStyle';

export interface Opponent {
  level: Level;
  name: string;
  animal: Animal;
  /** 相手選びの画面での顔の大きさ。強いほど大きくする。 */
  size: number;
  /** 札の色 */
  plate: keyof typeof PLATES;
}

/** コンピューターの対戦相手。弱い順に並べる。 */
export const OPPONENTS: Opponent[] = [
  { level: 'weak', name: 'ひよこ', animal: 'chick', size: 90, plate: 'yellow' },
  { level: 'normal', name: 'いぬ', animal: 'dog', size: 120, plate: 'blue' },
  { level: 'strong', name: 'らいおん', animal: 'lion', size: 138, plate: 'red' },
];

/** おすすめの相手。まだ勝っていない中で一番弱い相手。全部に勝ったら、一番強い相手。 */
export function recommendOpponent(beaten: ReadonlySet<Level>): Opponent {
  return OPPONENTS.find(({ level }) => !beaten.has(level)) ?? OPPONENTS[OPPONENTS.length - 1];
}

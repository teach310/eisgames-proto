import type { Animal } from './animals';
import type { Level } from './cpu';
import type { Opponent } from './opponents';
import { type Board, createBoard, findNextTurn, findWinner, opponentOf, placeStone, type Stone } from './rules';

/** その石を打つ人の絵。石そのもの、石を持った子ども、コンピューターのどうぶつ */
export type Face = 'stone' | 'kid' | Animal;

export interface MatchResult {
  winner: Stone | null;
  title: string;
  message: string;
  /** お祝いの曲を鳴らすかどうか。false なら、静かな曲にする。 */
  isCheerful: boolean;
  hasConfetti: boolean;
  /** 王冠をもらえる相手。もらえないときは null */
  crown: Level | null;
}

const STONE_NAMES: Record<Stone, string> = { black: 'くろ', white: 'しろ' };

/**
 * 1 回の対戦。誰がどちらの石を打つかと、今の盤と番と、「もどす」ための記録を持つ。
 * コンピューターと遊ぶか、二人で遊ぶかで変わることは、すべてここで決める。
 */
export class Match {
  board: Board;
  /** 次に打つ石。どちらも置けず、終わったら null */
  turn: Stone | null = 'black';
  /** 最後の 1 手のあと、置けるところがなくて、おやすみになった石 */
  resting: Stone | null = null;
  /** 画面の左に出す石。コンピューターと遊ぶときは遊ぶ人の石で、二人のときはいつも黒 */
  readonly left: Stone;
  readonly right: Stone;
  /** 人が打つ直前の盤と番。「もどす」で、うしろから 1 つずつ取り出す。 */
  private readonly history: { board: Board; turn: Stone }[] = [];

  constructor(
    boardSize: number,
    /** コンピューターの相手。二人で遊ぶときは null */
    readonly opponent: Opponent | null,
    /** コンピューターと遊ぶときの、遊ぶ人の石。二人のときは両方打つので使わない。 */
    playerStone: Stone,
  ) {
    this.left = opponent ? playerStone : 'black';
    this.right = opponentOf(this.left);
    this.board = createBoard(boardSize);
  }

  /** その石をコンピューターが打つなら、その相手。人が打つなら null */
  cpuOf(stone: Stone): Opponent | null {
    return stone === this.right ? this.opponent : null;
  }

  /** 人がもう打ったかどうか。まだなら、戻せるところがない。 */
  get canUndo() {
    return this.history.length > 0;
  }

  /** 「やめる」を押したときに確かめるかどうか。人がまだ打っていなければ、消えて困る盤はない。 */
  get shouldAskBeforeQuit() {
    return this.canUndo;
  }

  /** 今の番の石を置いて、次の番へ進める。 */
  place(index: number) {
    const { board, turn } = this;
    if (turn === null) throw new Error('もう終わっています');
    this.board = placeStone(board, index, turn);
    if (!this.cpuOf(turn)) this.history.push({ board, turn });
    ({ turn: this.turn, resting: this.resting } = findNextTurn(this.board, turn));
  }

  /** 人が最後に打つ前の盤と番に戻す。戻せるところがなければ、何もせず false を返す。 */
  undo(): boolean {
    const previous = this.history.pop();
    if (!previous) return false;
    this.board = previous.board;
    this.turn = previous.turn;
    this.resting = null;
    return true;
  }

  // ---- 画面に出すもの ----

  /** 番が替わるたびに、左右に動く印で知らせるかどうか。同じ画面で二人が打つので、次の人に分かるようにする。 */
  get showsTurnPassing() {
    return this.opponent === null;
  }

  /** 対戦の画面の上に出す絵 */
  faceOf(stone: Stone): Face {
    return this.cpuOf(stone)?.animal ?? 'stone';
  }

  /** 終わりの画面に出す絵。二人のときは、どちらも笑っている子どもにする。 */
  resultFaceOf(stone: Stone): Face {
    return this.opponent ? this.faceOf(stone) : 'kid';
  }

  turnLabel(stone: Stone): string {
    const name = this.nameOf(stone);
    return stone === this.left ? `◀ ${name}の ばん` : `${name}の ばん ▶`;
  }

  restingLabel(stone: Stone): string {
    return `${this.nameOf(stone)}は おやすみ`;
  }

  get result(): MatchResult {
    const { opponent } = this;
    const winner = findWinner(this.board);
    if (!opponent) {
      return winner
        ? { winner, title: `${STONE_NAMES[winner]}の かち！`, message: 'ふたりとも すごい！', isCheerful: true, hasConfetti: true, crown: null }
        : { winner, title: 'ひきわけ', message: 'おなじ かず', isCheerful: true, hasConfetti: false, crown: null };
    }
    if (winner === null) {
      return { winner, title: 'すごい！', message: 'おなじ かず', isCheerful: true, hasConfetti: false, crown: null };
    }
    return winner === this.left
      ? { winner, title: 'やったね！', message: 'きみの かち', isCheerful: true, hasConfetti: true, crown: opponent.level }
      : { winner, title: 'たのしかったね！', message: `${opponent.name}の かち`, isCheerful: false, hasConfetti: false, crown: null };
  }

  private nameOf(stone: Stone): string {
    if (!this.opponent) return STONE_NAMES[stone];
    return stone === this.left ? 'きみ' : 'あいて';
  }
}

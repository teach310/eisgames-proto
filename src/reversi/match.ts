import { type Board, createBoard, findWinner, opponentOf, placeStone, type Stone } from './rules';

/** 1 回の対戦。どちらの色が遊ぶ人かと、今の盤と、「もどす」ための記録を持つ。 */
export class Match {
  /** コンピューターの石 */
  readonly cpu: Stone;
  board: Board;
  /** 遊ぶ人が打つ直前の盤。「もどす」で、うしろから 1 つずつ取り出す。 */
  private readonly history: Board[] = [];

  constructor(
    boardSize: number,
    /** 遊ぶ人の石 */
    readonly player: Stone,
  ) {
    this.cpu = opponentOf(player);
    this.board = createBoard(boardSize);
  }

  /** 遊ぶ人がもう打ったかどうか。まだなら、戻せるところがない。 */
  get canUndo() {
    return this.history.length > 0;
  }

  /** 「やめる」を押したときに確かめるかどうか。自分がまだ打っていなければ、消えて困る盤はない。 */
  get shouldAskBeforeQuit() {
    return this.canUndo;
  }

  place(index: number, stone: Stone) {
    const before = this.board;
    this.board = placeStone(before, index, stone);
    if (stone === this.player) this.history.push(before);
  }

  /** 遊ぶ人が最後に打つ前の盤に戻す。戻せるところがなければ、何もせず false を返す。 */
  undo(): boolean {
    const previous = this.history.pop();
    if (!previous) return false;
    this.board = previous;
    return true;
  }

  /** 遊ぶ人から見た結果 */
  get result(): 'win' | 'lose' | 'draw' {
    const winner = findWinner(this.board);
    if (winner === null) return 'draw';
    return winner === this.player ? 'win' : 'lose';
  }
}

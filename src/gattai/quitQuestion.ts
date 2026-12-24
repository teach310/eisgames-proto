import Phaser from 'phaser';
import { at } from '../machigai/brush';
import { paintDoor } from '../machigai/icons';
import type { Size } from '../machigai/layout';
import { dimMusic } from '../music/music';
import { pressTime } from '../pressTime';
import { paintMonster } from './monsterArt';
import { COLORS, type Ui } from './ui';

// 途中で「やめる」を押したときの確認。ほかのゲームと同じで、うっかり触っても途中の広場が消えないようにする。

/** 開いてから、押したことを受け付けるまで（ミリ秒）。やめるほうは長めにして、連打も止まるまで待つ。 */
const ASK_WAIT = 300;
const ASK_QUIT_WAIT = 800;
const CALM_TIME = 500;
const DEPTH = 10_000;

/** 確認を出す。返ってきた関数を呼ぶと、何も選ばずに閉じる。 */
export function askQuit(ui: Ui, { width, height }: Size, { onContinue, onQuit }: { onContinue: () => void; onQuit: () => void }): () => void {
  const { scene } = ui;
  const { input } = scene;
  dimMusic(true);
  const [x, y] = [width / 2, height / 2];
  const openedAt = performance.now();
  let pressedAt = -Infinity;
  let canAnswer = false;
  let isCalm = false;
  const lock = { isPressed: false };
  const notePress = (pointer: Phaser.Input.Pointer) => {
    // 重いと遅れて届くので、届いた時刻ではなく、実際に押した時刻で決める。開く前の連打を、答えとして受け取らない。
    const now = pressTime(pointer.downTime);
    canAnswer = now - openedAt >= ASK_WAIT;
    isCalm = now - openedAt >= ASK_QUIT_WAIT && now - pressedAt >= CALM_TIME;
    pressedAt = now;
  };
  input.on(Phaser.Input.Events.POINTER_DOWN, notePress);

  const parts = scene.add.container().setDepth(DEPTH);
  const close = () => {
    input.off(Phaser.Input.Events.POINTER_DOWN, notePress);
    parts.destroy();
    dimMusic(false);
  };
  const answer = (isReady: () => boolean, choose: () => void) => () => {
    lock.isPressed = false;
    if (!isReady()) return;
    close();
    choose();
  };
  const resume = answer(() => canAnswer, onContinue);

  // 暗いところは「つづける」と同じ。
  const shade = scene.add.rectangle(x, y, width, height, 0x2c1a40, 0.55).setInteractive();
  let isDownOnShade = false;
  shade.on(Phaser.Input.Events.GAMEOBJECT_POINTER_DOWN, () => (isDownOnShade = true));
  shade.on(Phaser.Input.Events.GAMEOBJECT_POINTER_UP, () => isDownOnShade && resume());
  const panel = scene.add.graphics();
  panel.fillStyle(0xfffaf0).fillRoundedRect(x - 300, y - 320, 600, 640, 60);
  panel.lineStyle(12, COLORS.purple.edge).strokeRoundedRect(x - 300, y - 320, 600, 640, 60);
  // 札の上を押しても、閉じないようにする。
  const blocker = scene.add.zone(x, y, 600, 640).setInteractive();
  const title = ui.title(x, y - 246, 'やめる？', 64);
  const more = ui.button({ x, y: y - 48, width: 500, height: 280 }, { text: 'つづける', fontSize: 72, colors: COLORS.pink, lock, icon: ['friend', (ctx) => at(ctx, 0, 47, () => paintMonster(ctx, 1, { mood: 'joy' }), { scale: 0.52 })], iconSize: 142, isStacked: true }, resume);
  const leave = ui.button({ x, y: y + 208, width: 320, height: 132 }, { text: 'やめる', fontSize: 42, colors: COLORS.blue, lock, icon: ['door', paintDoor] }, answer(() => isCalm, onQuit));
  parts.add([shade, panel, blocker, title, more, leave]);
  return close;
}

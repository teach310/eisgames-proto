import type Phaser from 'phaser';
import { frameTexture, stoneSizeOf } from './boardFrame';
import { prepareFusuma } from './fusuma';
import { BOARD_SIZES } from './settings';
import { flipPictureJobs } from './stone';

/** 次の絵を描くまでに空ける時間（ミリ秒）。まとめて描くと、その間、画面の動きが止まってしまう。 */
const INTERVAL = 40;

let hasStarted = false;

/** リバーシで使う大きな絵を、メニューなどが出ている間に、少しずつ描いておく。 */
export function prepareReversiSlowly(scene: Phaser.Scene) {
  if (hasStarted) return;
  hasStarted = true;
  const jobs = [() => void prepareFusuma(), ...pictureJobs(scene)];
  const next = () => {
    jobs.shift()?.();
    if (jobs.length > 0) window.setTimeout(next, INTERVAL);
  };
  window.setTimeout(next, INTERVAL);
}

/** まだ描いていない絵が残っていれば、すべて描く。 */
export function finishReversiPictures(scene: Phaser.Scene) {
  pictureJobs(scene).forEach((job) => job());
}

function pictureJobs(scene: Phaser.Scene) {
  // 枠の絵は大きくて時間がかかるので、まだ動きの少ない最初に描く。
  return [() => void frameTexture(scene), ...BOARD_SIZES.flatMap((size) => flipPictureJobs(scene, stoneSizeOf(size)))];
}

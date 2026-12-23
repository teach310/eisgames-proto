import type Phaser from 'phaser';
import { playGlide, playTone } from '../sound';

// このゲームの効果音。曲（ト長調）に入っている、ソ・ラ・シ・レ・ミの音だけで作り、曲の旋律より高いところで鳴らす。

const SCALE = [392, 440, 493.9, 587.3, 659.3, 784, 880, 987.8, 1174.7, 1318.5];

/** 点を数える音。1 から順に上がっていく。 */
export const playCount = (scene: Phaser.Scene, index: number) => playTone(scene, SCALE[index], 0.24);

/** むにゅっとくっつく */
export function playSqueeze(scene: Phaser.Scene) {
  playGlide(scene, 330, 196, 0.24, { volume: 0.24 });
  playGlide(scene, 220, 392, 0.22, { volume: 0.16, delay: 0.16 });
}

/** ぽんっと変身する。最後の点の音から、さらに上がる。 */
export function playPop(scene: Phaser.Scene) {
  playGlide(scene, 294, 1175, 0.12, { volume: 0.24 });
  [784, 987.8, 1174.7].forEach((frequency) => playTone(scene, frequency, 0.4, 0.07));
}

/** ぽんっと 2 匹に分かれる */
export function playSplit(scene: Phaser.Scene) {
  playGlide(scene, 880, 294, 0.13, { volume: 0.24 });
  playTone(scene, 587.3, 0.2, 0.08);
  playTone(scene, 784, 0.24, 0.17);
}

/** ぼよんとはね返る。低くて丸い、おもしろい音にする。 */
export const playBounce = (scene: Phaser.Scene) => playGlide(scene, 196, 330, 0.42, { volume: 0.26, wobble: 13 });

export const playPick = (scene: Phaser.Scene) => playTone(scene, 587.3, 0.1);
export const playDrop = (scene: Phaser.Scene) => playTone(scene, 440, 0.1);
/** おたがいに気づいた */
export function playNotice(scene: Phaser.Scene) {
  playTone(scene, 784, 0.09);
  playTone(scene, 987.8, 0.12, 0.07);
}

/** おねがいの子に会えた */
export function playMeet(scene: Phaser.Scene, delay: number) {
  [587.3, 784, 987.8, 1174.7, 987.8, 1174.7, 1568].forEach((frequency, i) => playTone(scene, frequency, i === 6 ? 0.55 : 0.2, delay + i * 0.1));
  playTone(scene, 784, 0.55, delay + 0.6);
}

/** 初めての作り方 */
export const playNew = (scene: Phaser.Scene, delay: number) => [1174.7, 1318.5, 1568, 1975.5].forEach((frequency, i) => playTone(scene, frequency, 0.22, delay + i * 0.06));
export const playArrive = (scene: Phaser.Scene) => [392, 493.9, 587.3].forEach((frequency, i) => playTone(scene, frequency, 0.13, i * 0.08));

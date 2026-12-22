import Phaser from 'phaser';

// 効果音。音のファイルは使わず、短い音をその場で作って鳴らす。
// 音を消したかどうかは、ここで 1 つだけ覚え、どのゲームにも同じように効かせる。

const MUTE_STORAGE_KEY = 'eisgames.mute';

let muted = loadMute();

export function isMuted() {
  return muted;
}

/** 音を 1 つ鳴らす。frequency は高さ（Hz）、delay は鳴らすまでの秒数。 */
export function playTone(scene: Phaser.Scene, frequency: number, seconds = 0.15, delay = 0) {
  if (muted) return;
  const { sound } = scene;
  // 音を使えないブラウザでは何もしない。最初に画面を押すまでも、ブラウザの決まりで音は出ない。
  if (!(sound instanceof Phaser.Sound.WebAudioSoundManager) || sound.locked) return;

  const { context } = sound;
  const start = context.currentTime + delay;
  const oscillator = context.createOscillator();
  const gain = context.createGain();
  oscillator.type = 'triangle';
  oscillator.frequency.value = frequency;
  // 急に鳴ったり止まったりすると「プツッ」と聞こえるので、すばやく上げて、なめらかに消す。
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(0.25, start + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
  oscillator.connect(gain).connect(sound.destination);
  oscillator.start(start);
  oscillator.stop(start + seconds);
}

export function toggleMute() {
  muted = !muted;
  try {
    localStorage.setItem(MUTE_STORAGE_KEY, muted ? '1' : '0');
  } catch {
    // 保存できなくても、今回の切り替えは効く。
  }
}

/** 前に遊んだときに、音を消していたかどうか。 */
function loadMute(): boolean {
  try {
    return localStorage.getItem(MUTE_STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

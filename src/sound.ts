import Phaser from 'phaser';

// 効果音。音のファイルは使わず、短い音をその場で作って鳴らす。

/** 音を 1 つ鳴らす。frequency は高さ（Hz）、delay は鳴らすまでの秒数。 */
export function playTone(scene: Phaser.Scene, frequency: number, seconds = 0.15, delay = 0) {
  const { sound } = scene;
  // 音を使えないブラウザでは何もしない。最初に画面を押すまでも、ブラウザの決まりで音は出ない。
  if (!(sound instanceof Phaser.Sound.WebAudioSoundManager) || sound.context.state !== 'running') return;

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

/** 音を出せるようにする。画面を押した操作の中で呼ぶ。出せるようになったら onReady を呼ぶ。 */
export function unlockSound({ sound }: Phaser.Scene, onReady: () => void) {
  if (!(sound instanceof Phaser.Sound.WebAudioSoundManager)) return;
  sound.context.resume().then(onReady, () => {});
}

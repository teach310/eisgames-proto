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

let noise: AudioBuffer | null = null;

/** 戸がすべるような「すーっ」という音を鳴らす。 */
export function playSlide({ sound }: Phaser.Scene, seconds: number) {
  if (!(sound instanceof Phaser.Sound.WebAudioSoundManager) || sound.context.state !== 'running') return;
  const { context } = sound;
  noise ??= createNoise(context);
  const source = new AudioBufferSourceNode(context, { buffer: noise });
  const filter = new BiquadFilterNode(context, { type: 'bandpass', frequency: 700, Q: 0.8 });
  const gain = new GainNode(context, { gain: 0 });
  const now = context.currentTime;
  gain.gain.setValueAtTime(0, now);
  gain.gain.linearRampToValueAtTime(0.12, now + seconds * 0.6);
  gain.gain.linearRampToValueAtTime(0, now + seconds);
  source.connect(filter).connect(gain).connect(sound.destination);
  source.start(now, 0, seconds);
}

/** ざーっという雑音を 1 秒ぶん作る。1 度だけ作って使い回す。 */
function createNoise({ sampleRate }: BaseAudioContext) {
  const buffer = new AudioBuffer({ length: sampleRate, sampleRate, numberOfChannels: 1 });
  buffer.copyToChannel(Float32Array.from({ length: sampleRate }, () => Math.random() * 2 - 1), 0);
  return buffer;
}

/** 音を出せるようにする。画面を押した操作の中で呼ぶ。出せるようになったら onReady を呼ぶ。 */
export function unlockSound({ sound }: Phaser.Scene, onReady: () => void) {
  if (!(sound instanceof Phaser.Sound.WebAudioSoundManager)) return;
  sound.context.resume().then(onReady, () => {});
}

/** 高さが from から to へすべる、「むにゅ」「ぼよん」のような音を鳴らす。wobble は、ふるえる速さ（Hz）。 */
export function playGlide({ sound }: Phaser.Scene, from: number, to: number, seconds: number, { volume = 0.2, delay = 0, wobble = 0 } = {}) {
  if (!(sound instanceof Phaser.Sound.WebAudioSoundManager) || sound.context.state !== 'running') return;
  const { context } = sound;
  const start = context.currentTime + delay;
  const oscillator = new OscillatorNode(context, { type: 'sine', frequency: from });
  const gain = new GainNode(context, { gain: 0.0001 });
  oscillator.frequency.setValueAtTime(from, start);
  oscillator.frequency.exponentialRampToValueAtTime(to, start + seconds);
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(volume, start + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
  if (wobble > 0) {
    const shake = new OscillatorNode(context, { frequency: wobble });
    shake.connect(new GainNode(context, { gain: from * 0.18 })).connect(oscillator.frequency);
    shake.start(start);
    shake.stop(start + seconds);
  }
  oscillator.connect(gain).connect(sound.destination);
  oscillator.start(start);
  oscillator.stop(start + seconds);
}

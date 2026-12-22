import { type Instrument, readSong, type Song } from './songs';

/** 楽器の音色。[元の高さの何倍か, 強さ, 消えるまでの秒数] を重ねて作る。高い成分ほど早く消す。 */
const TIMBRES: Record<Instrument, [ratio: number, level: number, seconds: number][]> = {
  koto: [[1, 1, 1.9], [2, 0.42, 1.1], [3, 0.2, 0.6], [5, 0.07, 0.25]],
  marimba: [[1, 1, 0.75], [4, 0.2, 0.14]],
  bass: [[1, 1, 0.6], [2, 0.4, 0.35]],
  wood: [[1, 1, 0.06], [1.5, 0.5, 0.04]],
};
/** 音の出だし。急に鳴ると「プツッ」と聞こえるので、この秒数で大きくする。 */
const ATTACK_SECONDS = 0.005;

/**
 * 1 周ぶんの曲を、先に音の波にしておく。鳴らすときはこれを 1 つ繰り返すだけなので、
 * 長く遊んでも音の部品は増えない。最後の音の余韻は頭に重ね、つなぎ目が分からないようにする。
 */
export function renderSong(song: Song, sampleRate: number): Float32Array<ArrayBuffer> {
  const { notes, seconds } = readSong(song);
  const samples = new Float32Array(Math.round(seconds * sampleRate));
  // 同じ楽器の同じ高さの音は、1 度だけ作って使い回す。
  const tones = new Map<string, Float32Array>();
  for (const { instrument, frequency, volume, time } of notes) {
    const key = `${instrument} ${frequency}`;
    const tone = tones.get(key) ?? renderTone(instrument, frequency, sampleRate);
    tones.set(key, tone);
    const start = Math.round(time * sampleRate);
    for (let i = 0; i < tone.length; i++) samples[(start + i) % samples.length] += tone[i] * volume;
  }

  // 曲によって大きさが変わらないように、一番大きいところを 1 にそろえる。
  const peak = samples.reduce((max, sample) => Math.max(max, Math.abs(sample)), 0);
  return samples.map((sample) => sample / peak);
}

/** はじいた音を 1 つ作る。だんだん小さくなる波を、音色の成分の数だけ重ねる。 */
function renderTone(instrument: Instrument, frequency: number, sampleRate: number) {
  const timbre = TIMBRES[instrument];
  const tone = new Float32Array(Math.ceil(Math.max(...timbre.map(([, , seconds]) => seconds)) * sampleRate));
  for (const [ratio, level, seconds] of timbre) {
    const length = Math.floor(seconds * sampleRate);
    // 消えるころに 1000 分の 1 になる。sin を毎回計算せず、前の 2 つの値から次の値を求める。
    const decay = 0.001 ** (1 / length);
    const angle = (2 * Math.PI * frequency * ratio) / sampleRate;
    const a = 2 * decay * Math.cos(angle);
    const b = decay * decay;
    let previous = 0;
    let current = level * decay * Math.sin(angle);
    for (let i = 1; i < length; i++) {
      tone[i] += current;
      [previous, current] = [current, a * current - b * previous];
    }
  }
  const attack = ATTACK_SECONDS * sampleRate;
  for (let i = 0; i < attack; i++) tone[i] *= i / attack;
  return tone;
}

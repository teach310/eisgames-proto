import Phaser from 'phaser';
import { finishSteps, renderSongSteps } from './renderSong';
import { type SongName, SONGS } from './songs';

// BGM を鳴らす。同時に鳴らす曲は 1 つだけで、画面を移るときは、前の曲を小さくしながら次の曲を大きくする。

/** 曲の大きさ。石を置く音などの効果音（0.25）より控えめにする。 */
const VOLUMES: Record<SongName, number> = { menu: 0.1, room: 0.09, search: 0.09, plaza: 0.09 };
/** 控えめに鳴らすときの大きさ（ふだんの何倍か） */
const SOFT = 0.35;
/** 確認の画面が出ている間の大きさ（ふだんの何倍か） */
const DIM = 0.5;
/** 大きさがなめらかに変わる速さ（秒）。この 5 倍ほどたつと、ほぼ変わり終わる。 */
const FADE = 0.25;
/** 曲を先に作っておくときに、続けて使う時間と、空ける時間（ミリ秒） */
const WORK_TIME = 6;
const BREAK_TIME = 20;

interface Track {
  name: SongName;
  source: AudioBufferSourceNode;
  gain: GainNode;
  volume: number;
}

class MusicPlayer {
  private readonly buffers: Partial<Record<SongName, AudioBuffer>> = {};
  /** 作りかけの曲 */
  private readonly steps: Partial<Record<SongName, ReturnType<typeof renderSongSteps>>> = {};
  private track: Track | null = null;
  /** ページに戻ったときの、音の時計。戻ったのに進んでいなければ、止まったままだと分かる。 */
  private timeAtReturn = -1;

  constructor(private readonly sound: Phaser.Sound.WebAudioSoundManager) {
    // 最初の画面を止めないように、少しずつ作る。できあがる前に鳴らすときは、残りをその場で作る。
    void this.prepareSlowly('menu').then(() => this.prepareSlowly('room')).then(() => this.prepareSlowly('search')).then(() => this.prepareSlowly('plaza'));
    this.followPage();
  }

  play(name: SongName, isSoft: boolean) {
    if (this.track?.name !== name) {
      this.stop();
      this.track = this.start(name);
    }
    this.track.volume = VOLUMES[name] * (isSoft ? SOFT : 1);
    this.fadeTo(this.track, this.track.volume);
  }

  /** 確認の画面などが出ている間、曲を少し小さくする。 */
  dim(isDim: boolean) {
    if (this.track) this.fadeTo(this.track, this.track.volume * (isDim ? DIM : 1));
  }

  /** しばらく曲を小さくして、大事な効果音を目立たせる。 */
  duck(seconds: number) {
    if (!this.track) return;
    const { gain, volume } = this.track;
    const now = this.sound.context.currentTime;
    gain.gain.cancelScheduledValues(now);
    gain.gain.setTargetAtTime(volume * SOFT, now, 0.05);
    gain.gain.setTargetAtTime(volume, now + seconds, FADE);
  }

  private getSteps(name: SongName) {
    return (this.steps[name] ??= renderSongSteps(SONGS[name], this.sound.context.sampleRate));
  }

  private async prepareSlowly(name: SongName) {
    const steps = this.getSteps(name);
    while (!this.buffers[name]) {
      const end = performance.now() + WORK_TIME;
      while (performance.now() < end) {
        const step = steps.next();
        if (!step.done) continue;
        this.buffers[name] = this.createBuffer(step.value);
        break;
      }
      await new Promise((resolve) => window.setTimeout(resolve, BREAK_TIME));
    }
  }

  private getBuffer(name: SongName) {
    return (this.buffers[name] ??= this.createBuffer(finishSteps(this.getSteps(name))));
  }

  private createBuffer(samples: Float32Array<ArrayBuffer>) {
    const buffer = new AudioBuffer({ length: samples.length, sampleRate: this.sound.context.sampleRate, numberOfChannels: 1 });
    buffer.copyToChannel(samples, 0);
    return buffer;
  }

  private start(name: SongName): Track {
    const { context, destination } = this.sound;
    const source = new AudioBufferSourceNode(context, { buffer: this.getBuffer(name), loop: true });
    const gain = new GainNode(context, { gain: 0 });
    source.connect(gain).connect(destination);
    // まだ音を出せないときは時計が止まっているので、音を出せるようになったところで頭から鳴り始める。
    source.start();
    return { name, source, gain, volume: 0 };
  }

  private stop() {
    if (!this.track) return;
    const { source, gain } = this.track;
    this.fadeTo(this.track, 0);
    source.onended = () => gain.disconnect();
    source.stop(this.sound.context.currentTime + FADE * 6);
    this.track = null;
  }

  private fadeTo({ gain }: Track, volume: number) {
    const now = this.sound.context.currentTime;
    gain.gain.cancelScheduledValues(now);
    gain.gain.setTargetAtTime(volume, now, FADE);
  }

  /** ページが隠れたら必ず止め、戻ったら続きから鳴らす。 */
  private followPage() {
    const { context } = this.sound;
    const pause = () => {
      // Phaser は、ページが前にあると思っている間、止まった音を毎コマ動かし直す。それを防ぐ印。
      this.sound.gameLostFocus = true;
      context.suspend().catch(() => {});
    };
    const resume = () => {
      if (document.hidden) return;
      this.sound.gameLostFocus = false;
      this.timeAtReturn = context.currentTime;
      if (context.state !== 'running') context.resume().catch(() => {});
    };
    document.addEventListener('visibilitychange', () => (document.hidden ? pause() : resume()));
    window.addEventListener('pagehide', pause);
    window.addEventListener('pageshow', resume);

    // iPhone では、戻っても止まったままのことがある。次に触れたときに、もう一度試す。
    const retry = () => {
      if (context.state !== 'running') {
        resume();
      } else if (this.timeAtReturn >= 0 && context.currentTime === this.timeAtReturn) {
        // 動いていることになっているのに時計が進んでいない。一度止めてから動かし直す。
        context.suspend().then(() => context.resume()).catch(() => {});
      }
    };
    for (const type of ['pointerdown', 'touchend', 'click']) document.addEventListener(type, retry, true);
  }
}

let player: MusicPlayer | null = null;

/** 曲のデータを先に作っておく。まだ鳴らさない。 */
export function prepareMusic({ sound }: Phaser.Scene) {
  // 音を使えないブラウザでは何もしない。
  if (sound instanceof Phaser.Sound.WebAudioSoundManager) player ??= new MusicPlayer(sound);
}

/** 曲を鳴らす。同じ曲が鳴っていれば、そのまま続ける。isSoft なら小さく鳴らす。 */
export function playMusic(scene: Phaser.Scene, name: SongName, isSoft = false) {
  prepareMusic(scene);
  player?.play(name, isSoft);
}

export function dimMusic(isDim: boolean) {
  player?.dim(isDim);
}

export function duckMusic(seconds: number) {
  player?.duck(seconds);
}

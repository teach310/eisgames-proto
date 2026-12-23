// BGM の楽譜。どれもこのゲームのために作った曲で、最後まで行くと最初に戻る。
// 1 小節は 8 分音符 8 個（まちがいさがしの曲だけは、3 拍子なので 6 個）。「-」は、前の音を響かせたまま何も鳴らさない。「+」でつなぐと同時に鳴らす。

export type Instrument = 'koto' | 'marimba' | 'bell' | 'bass' | 'wood';

interface Part {
  instrument: Instrument;
  volume: number;
  score: string;
}

export interface Song {
  /** 1 分あたりの 4 分音符の数 */
  tempo: number;
  parts: Part[];
}

export interface Note {
  instrument: Instrument;
  /** 高さ（Hz） */
  frequency: number;
  volume: number;
  /** 曲の頭からの秒数 */
  time: number;
}

/** 対戦の曲。ソ・ラ・シ・レ・ミの 5 音だけで作る、ゆったりした曲。 */
const room: Song = {
  tempo: 72,
  parts: [
    {
      instrument: 'koto',
      volume: 0.5,
      score: `
        B4 - D5 - E5 - D5 B4 | A4 - - B4 G4 - - - | E4 - G4 - A4 B4 - D5 | B4 - A4 - - - - -
        B4 - D5 - E5 - G5 E5 | D5 - - E5 B4 - - - | A4 - B4 - D5 B4 - A4 | G4 - - - - - D5 E5
        G5 - - E5 D5 - E5 - | B4 - D5 - - - A4 B4 | D5 - - B4 A4 - G4 - | E4 - G4 A4 - - - -
        E5 - D5 - B4 - D5 - | A4 B4 - G4 E4 - - - | G4 - A4 - B4 - E5 D5 | A4 - - - G4 - - -`,
    },
    {
      // 旋律が休んでいる間の、遠くから返ってくるような高い音
      instrument: 'koto',
      volume: 0.16,
      score: `
        - - - - - - - - | - - - - - - D5 G5 | - - - - - - - - | - - - - D5 E5 G5 B5
        - - - - - - - - | - - - - - - G5 A5 | - - - - - - - - | - - G4 B4 D5 G5 - -
        - - - - - - - - | - - - - G5 E5 - - | - - - - - - - - | - - - - A5 G5 E5 D5
        - - - - - - - - | - - - - - - B5 G5 | - - - - - - - - | - - D5 E5 - - A5 -`,
    },
    {
      instrument: 'marimba',
      volume: 0.24,
      score: `
        G3 - D4 - G4 - D4 - | E3 - B3 - E4 - B3 - | E3 - B3 - G4 - B3 - | D3 - A3 - D4 - A3 -
        G3 - D4 - G4 - D4 - | E3 - B3 - E4 - B3 - | D3 - A3 - D4 - A3 - | G3 - D4 - B4 - D4 -
        E3 - B3 - E4 - B3 - | G3 - D4 - G4 - D4 - | D3 - A3 - D4 - A3 - | A3 - E4 - A4 - E4 -
        E3 - B3 - G4 - B3 - | A3 - E4 - A4 - E4 - | G3 - D4 - G4 - B3 - | D3 - A3 - D4 - A3 -`,
    },
  ],
};

/** ゲームと相手を選ぶ画面の曲。はずむような、軽くて速い曲。 */
const menu: Song = {
  tempo: 132,
  parts: [
    {
      instrument: 'marimba',
      volume: 0.5,
      score: `
        G4 - C5 E5 - D5 C5 - | E5 - - C5 A4 - C5 - | F5 - - E5 D5 - F5 - | E5 D5 - B4 G4 - - -
        G4 - C5 E5 - D5 E5 - | A5 - - E5 C5 - E5 - | F5 E5 - D5 A4 - B4 - | C5 - - G4 C5 - - -
        A5 - A5 G5 - F5 - A5 | G5 - - E5 C5 - - - | F5 - F5 E5 - D5 - F5 | E5 - - D5 G4 - A4 B4
        A5 - A5 G5 - F5 - A5 | G5 - - E5 C6 - - - | D5 - E5 F5 - A5 - G5 | G5 - - - B4 - D5 -
        E5 - - - - C5 D5 E5 | B4 - - - - - - - | F5 - - - - D5 E5 F5 | G5 - - E5 D5 - - -
        C6 - - G5 - E5 - G5 | A5 - - E5 - C5 - E5 | F5 - D5 - G5 - B4 - | C5 - - - C5 - G4 -`,
    },
    {
      // 伴奏の和音。低い音と交互に鳴らして、はずませる。
      instrument: 'marimba',
      volume: 0.13,
      score: `
        - - E4+G4 - - - E4+G4 - | - - E4+A4 - - - E4+A4 - | - - F4+A4 - - - F4+A4 - | - - D4+G4 - - - D4+G4 -
        - - E4+G4 - - - E4+G4 - | - - E4+A4 - - - E4+A4 - | - - F4+A4 - - - D4+G4 - | - - E4+G4 - - - E4+G4 -
        - - F4+A4 - - - F4+A4 - | - - E4+G4 - - - E4+G4 - | - - D4+F4 - - - D4+F4 - | - - D4+G4 - - - D4+G4 -
        - - F4+A4 - - - F4+A4 - | - - E4+G4 - - - E4+G4 - | - - D4+F4 - - - D4+F4 - | - - D4+G4 - - - F4+G4 -
        - - E4+A4 - - - E4+A4 - | - - E4+G4 - G5 B5 E6 - | - - F4+A4 - - - F4+A4 - | - - D4+G4 - - - F4+G4 -
        - - E4+G4 - - - E4+G4 - | - - E4+A4 - - - E4+A4 - | - - F4+A4 - - - F4+G4 - | - - E4+G4 - - - D4+F4 -`,
    },
    {
      instrument: 'bass',
      volume: 0.34,
      score: `
        C3 - - - G3 - - - | A3 - - - E3 - - - | F3 - - - C3 - - - | G3 - - - D3 - - -
        C3 - - - G3 - - - | A3 - - - E3 - - - | F3 - - - G3 - - - | C3 - - - G3 - - -
        F3 - - - C3 - - - | C3 - - - G3 - - - | D3 - - - A3 - - - | G3 - - - D3 - - -
        F3 - - - C3 - - - | C3 - - - G3 - - - | D3 - - - A3 - - - | G3 - - - B3 - - -
        A3 - - - E3 - - - | E3 - - - B3 - - - | F3 - - - C3 - - - | G3 - - - B3 - - -
        C3 - - - G3 - - - | A3 - - - E3 - - - | D3 - - - G3 - - - | C3 - - - G3 - - -`,
    },
    {
      // 木をたたくような、小さなリズム
      instrument: 'wood',
      volume: 0.07,
      score: Array(12).fill('G6 - - G6 - - C7 - | G6 - - G6 - G6 C7 -').join('|'),
    },
  ],
};

/** まちがいさがしの曲。オルゴールのような音の、ゆっくりした 3 拍子の曲。 */
const search: Song = {
  tempo: 92,
  parts: [
    {
      instrument: 'bell',
      volume: 0.5,
      score: `
        A4 - C5 - F5 - | E5 - - C5 A4 - | D5 - F5 - E5 D5 | C5 - - - G4 -
        A4 - C5 - F5 - | G5 - - E5 C5 - | D5 - E5 - G5 - | F5 - - - - -
        A5 - - F5 D5 - | E5 - - - C5 - | F5 - E5 - D5 - | G5 - - - - -
        A5 - G5 - F5 - | E5 - G5 - C5 - | D5 - F5 - A4 - | G4 - - - C5 -
        A4 - C5 - F5 - | E5 - - C5 A4 - | D5 - F5 - A5 - | G5 - - - E5 -
        F5 - C5 - A4 - | G4 - A4 - C5 - | D5 - - F5 E5 - | F5 - - - - -`,
    },
    {
      // 旋律が休んでいる間に、遠くで返事をする高い音
      instrument: 'bell',
      volume: 0.15,
      score: `
        - - - - - - | - - - - - - | - - - - - - | - - E5 G5 C6 -
        - - - - - - | - - - - - - | - - - - - - | - - C6 A5 F5 -
        - - - - - - | - - - E6 - - | - - - - - - | - - C6 - E6 -
        - - - - - - | - - - - - - | - - - - - - | - - E5 G5 - -
        - - - - - - | - - - - - - | - - - - - - | - - C6 E6 - -
        - - - - - - | - - - - - - | - - - - - - | - - A5 C6 F6 -`,
    },
    {
      instrument: 'marimba',
      volume: 0.17,
      score: `
        - - A3+C4 - A3+C4 - | - - C4+E4 - C4+E4 - | - - A3+F4 - A3+F4 - | - - G3+E4 - G3+E4 -
        - - A3+C4 - A3+C4 - | - - C4+E4 - C4+E4 - | - - G3+D4 - G3+E4 - | - - A3+C4 - F4 -
        - - A3+D4 - A3+D4 - | - - C4+E4 - C4+E4 - | - - A3+D4 - A3+F4 - | - - G3+E4 - G3+E4 -
        - - A3+D4 - A3+F4 - | - - C4+E4 - C4+E4 - | - - A3+F4 - A3+F4 - | - - G3+C4 - G3+E4 -
        - - A3+C4 - A3+C4 - | - - C4+E4 - C4+E4 - | - - A3+F4 - A3+F4 - | - - G3+E4 - G3+E4 -
        - - A3+C4 - A3+C4 - | - - C4+E4 - C4+E4 - | - - G3+D4 - G3+C4 - | - - A3+C4 - F4 -`,
    },
    {
      instrument: 'bass',
      volume: 0.3,
      score: `
        F3 - - - - - | A3 - - - - - | D3 - - - - - | C3 - - - - -
        F3 - - - - - | A3 - - - - - | G3 - - - C3 - | F3 - - - - -
        D3 - - - - - | A3 - - - - - | D3 - - - - - | C3 - - - - -
        D3 - - - - - | A3 - - - - - | D3 - - - - - | C3 - - - E3 -
        F3 - - - - - | A3 - - - - - | D3 - - - - - | C3 - - - - -
        F3 - - - - - | A3 - - - - - | G3 - - - C3 - | F3 - - - C3 -`,
    },
  ],
};

/** がったいモンスターの曲。はねながら歩くような曲。旋律は低めにして、点を数える音のじゃまをしない。 */
const plaza: Song = {
  tempo: 116,
  parts: [
    {
      instrument: 'marimba',
      volume: 0.46,
      score: `
        D4 - G4 - - B4 G4 - | A4 - E4 - - - D4 E4 | G4 - B4 - - D5 B4 - | A4 - - - - - B4 A4
        G4 - E4 - - G4 E4 - | D4 - G4 - - - A4 B4 | C5 - B4 - A4 - F#4 - | G4 - - - D4 - - -
        B4 - D5 - - B4 D5 - | E5 - D5 - B4 - - - | A4 - C5 - - A4 C5 - | D5 - C5 - A4 - - -
        B4 - D5 - - B4 D5 - | E5 - G4 - A4 - B4 - | C5 - - A4 F#4 - A4 - | G4 - - - - - - -
        E4 - G4 - B4 - G4 E4 | D4 - G4 - B4 - - - | C4 - E4 - A4 - E4 C4 | D4 - F#4 - A4 - - -
        G4 - - B4 D5 - B4 - | C5 - - E5 D5 - A4 - | B4 - G4 - A4 - F#4 - | G4 - D4 - G4 - - -`,
    },
    {
      // 裏で「ぽっ」とはねる和音
      instrument: 'marimba',
      volume: 0.13,
      score: `
        - - B3+D4 - - - B3+D4 - | - - C4+E4 - - - C4+E4 - | - - B3+D4 - - - B3+D4 - | - - A3+D4 - - - A3+D4 -
        - - G3+B3 - - - G3+B3 - | - - B3+D4 - - - B3+D4 - | - - C4+E4 - - - A3+C4 - | - - B3+D4 - - - B3+D4 -
        - - B3+D4 - - - B3+D4 - | - - G3+B3 - - - G3+B3 - | - - C4+E4 - - - C4+E4 - | - - A3+D4 - - - F#3+C4 -
        - - B3+D4 - - - B3+D4 - | - - G3+B3 - - - C4+E4 - | - - C4+E4 - - - A3+C4 - | - - B3+D4 - - - B3+D4 -
        - - G3+B3 - - - G3+B3 - | - - B3+D4 - - - B3+D4 - | - - A3+C4 - - - A3+C4 - | - - A3+D4 - - - A3+D4 -
        - - B3+D4 - - - B3+D4 - | - - C4+E4 - - - A3+D4 - | - - B3+D4 - - - A3+C4 - | - - B3+D4 - - - A3+C4 -`,
    },
    {
      // 旋律が休むところの、小さな合いの手
      instrument: 'bell',
      volume: 0.1,
      score: `
        - - - - - - - - | - - - - G5 E5 - - | - - - - - - - - | - - D5 E5 G5 - - -
        - - - - - - - - | - - - - B5 G5 - - | - - - - - - - - | - - G5 B5 D6 - - -
        - - - - - - - - | - - - - - - B5 A5 | - - - - - - - - | - - - - - - A5 D6
        - - - - - - - - | - - - - - - - - | - - - - - - - - | - - B5 A5 G5 - D5 -
        - - - - - - - - | - - - - - D5 G5 B5 | - - - - - - - - | - - - - - D5 A5 D6
        - - - - - - - - | - - - - - - - - | - - - - - - - - | - - - - - G5 D5 -`,
    },
    {
      instrument: 'bass',
      volume: 0.34,
      score: `
        G3 - - - D3 - - - | C3 - - - E3 - - - | G3 - - - D3 - - - | D3 - - - A3 - - -
        E3 - - - B3 - - - | G3 - - - D3 - - - | C3 - - - D3 - - - | G3 - - - D3 - - -
        G3 - - - D3 - - - | E3 - - - B3 - - - | A3 - - - E3 - - - | D3 - - - A3 - - -
        G3 - - - D3 - - - | E3 - - - C3 - - - | A3 - - - D3 - - - | G3 - - - D3 - - -
        E3 - - - B3 - - - | G3 - - - D3 - - - | A3 - - - E3 - - - | D3 - - - A3 - - -
        G3 - - - D3 - - - | C3 - - - D3 - - - | E3 - - - D3 - - - | G3 - - - D3 - - -`,
    },
    {
      instrument: 'wood',
      volume: 0.06,
      score: Array(12).fill('- - C7 - - - C7 G6 | - - C7 - G6 - C7 -').join('|'),
    },
  ],
};

export const SONGS = { menu, room, search, plaza };
export type SongName = keyof typeof SONGS;

const SEMITONES: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

/** 楽譜を、鳴らす時刻の付いた音の並びと、1 周の秒数にする。 */
export function readSong({ tempo, parts }: Song): { notes: Note[]; seconds: number } {
  const step = 30 / tempo;
  const lengths = new Set<number>();
  const notes = parts.flatMap(({ instrument, volume, score }) => {
    const tokens = score.split(/[\s|]+/).filter((token) => token !== '');
    lengths.add(tokens.length);
    return tokens.flatMap((token, index) =>
      token === '-' ? [] : token.split('+').map((name) => ({ instrument, volume, frequency: toFrequency(name), time: index * step })),
    );
  });
  const [length] = lengths;
  if (lengths.size !== 1 || length % 8 !== 0) throw new Error(`楽譜の長さがそろっていない: ${[...lengths]}`);
  return { notes, seconds: length * step };
}

/** 「A4」や「F#4」のような名前を、高さ（Hz）にする。 */
function toFrequency(name: string) {
  const isSharp = name[1] === '#';
  const semitone = SEMITONES[name[0]] + (isSharp ? 1 : 0);
  const octave = Number(name.slice(isSharp ? 2 : 1));
  if (Number.isNaN(semitone) || !Number.isInteger(octave)) throw new Error(`音の名前が読めない: ${name}`);
  return 440 * 2 ** ((semitone - 9) / 12 + octave - 4);
}

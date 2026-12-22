import { describe, expect, it } from 'vitest';
import { renderSong } from './renderSong';
import { readSong, SONGS } from './songs';

describe('BGM の楽譜', () => {
  it.each(Object.entries(SONGS))('%s は最後まで読めて、1 周が 30 秒以上ある', (_, song) => {
    const { notes, seconds } = readSong(song);
    expect(seconds).toBeGreaterThanOrEqual(30);
    expect(notes.every(({ time, frequency }) => time < seconds && frequency > 100 && frequency < 2500)).toBe(true);
  });

  it('対戦の曲は、ソ・ラ・シ・レ・ミの 5 音だけでできている', () => {
    for (const { score } of SONGS.room.parts) expect(score).toMatch(/^[GABDE\d\s|-]+$/);
  });

  it('長さのそろわない楽譜や、読めない音は、エラーにする', () => {
    const part = { instrument: 'koto', volume: 1 } as const;
    expect(() => readSong({ tempo: 60, parts: [{ ...part, score: 'A4 - -' }] })).toThrow();
    expect(() => readSong({ tempo: 60, parts: [{ ...part, score: 'X4 - - - - - - -' }] })).toThrow();
  });

  it('A4 は 440Hz で、8 分音符の間隔で進む', () => {
    const { notes, seconds } = readSong({ tempo: 60, parts: [{ instrument: 'koto', volume: 1, score: '- A4 - - - - - A5' }] });
    expect(notes.map(({ frequency, time }) => [Math.round(frequency), time])).toEqual([[440, 0.5], [880, 3.5]]);
    expect(seconds).toBe(4);
  });
});

describe('BGM の音の波', () => {
  it.each(Object.entries(SONGS))('%s は音割れせず、つなぎ目で波が飛ばない', (_, song) => {
    const samples = renderSong(song, 22050);
    const jumps = samples.map((sample, i) => Math.abs(sample - samples.at(i - 1)!));
    expect(samples.reduce((max, sample) => Math.max(max, Math.abs(sample)), 0)).toBeCloseTo(1);
    // 最後から最初に戻るところの変わり方が、曲の途中と同じくらいに収まっている。
    expect(jumps[0]).toBeLessThan(jumps.slice(1).reduce((max, jump) => Math.max(max, jump), 0));
  });
});

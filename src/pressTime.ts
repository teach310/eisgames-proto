/** これより遅れて届いたことになっていたら、時計の基準が違うとみなす（ミリ秒） */
const LONGEST_DELAY = 10_000;

/**
 * 指やマウスの出来事が、実際に起きた時刻（performance.now() と同じ時計）。動作が重いと、届くのは起きたときより遅れる。
 * 出来事の時刻の基準が違うブラウザでは、比べると必ず外れて、押しても効かなくなる。おかしな値なら、届いた今の時刻を使う。
 */
export function pressTime(eventTime: number) {
  const now = performance.now();
  return eventTime <= now && now - eventTime < LONGEST_DELAY ? eventTime : now;
}

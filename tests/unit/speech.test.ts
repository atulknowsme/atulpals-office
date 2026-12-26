import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { hush, playCall } from '../../src/speech.ts';

class Fake extends EventTarget { static made: Fake[] = []; static blocked = false; src: string; playing = false; constructor(src: string) { super(); this.src = src; Fake.made.push(this); } play() { this.playing = true; return Fake.blocked ? Promise.reject(new Error('blocked')) : Promise.resolve(); } pause() { this.playing = false; } tell(e: string) { this.dispatchEvent(new Event(e)); } }
const calls = () => { const log: string[] = []; return { log, on: { start: () => log.push('start'), end: () => log.push('end'), fail: () => log.push('fail') } }; };
beforeEach(() => { vi.useFakeTimers(); Fake.made = []; Fake.blocked = false; vi.stubGlobal('Audio', Fake); });
afterEach(() => { hush(); vi.useRealTimers(); vi.unstubAllGlobals(); });

test('the recording in the language of the page is played from start to end', () => {
  const { log, on } = calls(); playCall('hi', on); const a = Fake.made[0]!; expect(a.src).toBe('/sound/call-hi.mp3'); expect(a.playing).toBe(true); a.tell('playing'); a.tell('ended'); expect(log).toEqual(['start', 'end']);
});
test('hanging up stops the voice, and nothing more is reported', async () => {
  const { log, on } = calls(); playCall('en', on); const a = Fake.made[0]!; a.tell('playing'); hush(); expect(a.playing).toBe(false); a.tell('ended'); a.tell('error'); await vi.advanceTimersByTimeAsync(30_000); expect(log).toEqual(['start']);
});
test('listening again starts one call, not two', () => { const { on } = calls(); playCall('en', on); playCall('en', on); expect(Fake.made.map(a => a.playing)).toEqual([false, true]); });
test('a file that is missing, blocked or far too slow gives way to the words, once', async () => {
  let c = calls(); playCall('en', c.on); Fake.made[0]!.tell('error'); Fake.made[0]!.tell('error'); expect(c.log).toEqual(['fail']);
  Fake.blocked = true; c = calls(); playCall('en', c.on); await vi.advanceTimersByTimeAsync(1); expect(c.log).toEqual(['fail']);
  Fake.blocked = false; c = calls(); playCall('en', c.on); await vi.advanceTimersByTimeAsync(12_000); expect(c.log).toEqual(['fail']); expect(Fake.made.at(-1)!.playing).toBe(false);
});

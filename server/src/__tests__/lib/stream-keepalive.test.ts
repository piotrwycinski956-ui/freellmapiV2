import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { initDb, setSetting } from '../../db/index.js';
import {
  RECOMMENDED_STREAM_KEEPALIVE_MS,
  streamKeepaliveMs,
  startStreamKeepalive,
} from '../../lib/stream-keepalive.js';
import { STREAM_KEEPALIVE_SETTING, resolveStreamKeepaliveMs } from '../../lib/stream-keepalive-setting.js';

// #1642 / #2217: SSE keep-alive pings for the streaming wait window. The
// helper carries the env parsing and the timer lifecycle; the route pumps
// wire it to real responses (covered by proxy-stream-keepalive.test.ts).

describe('streamKeepaliveMs (#1642, #2217)', () => {
  it('defaults to 0 (off) when STREAM_KEEPALIVE_MS is unset or blank and exports the recommended 10s constant', () => {
    expect(RECOMMENDED_STREAM_KEEPALIVE_MS).toBe(10_000);
    expect(streamKeepaliveMs({})).toBe(0);
    expect(streamKeepaliveMs({ STREAM_KEEPALIVE_MS: '' })).toBe(0);
    expect(streamKeepaliveMs({ STREAM_KEEPALIVE_MS: '   ' })).toBe(0);
  });

  it('treats 0, negatives, non-numeric, and non-finite values as off', () => {
    expect(streamKeepaliveMs({ STREAM_KEEPALIVE_MS: '0' })).toBe(0);
    expect(streamKeepaliveMs({ STREAM_KEEPALIVE_MS: '-5' })).toBe(0);
    expect(streamKeepaliveMs({ STREAM_KEEPALIVE_MS: 'abc' })).toBe(0);
    expect(streamKeepaliveMs({ STREAM_KEEPALIVE_MS: 'Infinity' })).toBe(0);
    expect(streamKeepaliveMs({ STREAM_KEEPALIVE_MS: 'NaN' })).toBe(0);
  });

  it('accepts a positive interval and floors it at 1s', () => {
    expect(streamKeepaliveMs({ STREAM_KEEPALIVE_MS: '10000' })).toBe(10000);
    expect(streamKeepaliveMs({ STREAM_KEEPALIVE_MS: '15000' })).toBe(15000);
    expect(streamKeepaliveMs({ STREAM_KEEPALIVE_MS: '1e9' })).toBe(1e9);
    expect(streamKeepaliveMs({ STREAM_KEEPALIVE_MS: '5' })).toBe(1000);
    expect(streamKeepaliveMs({ STREAM_KEEPALIVE_MS: '2500.7' })).toBe(2500);
  });
});

// The dashboard setting mirrors the env var so the interval can be changed
// without a restart; an explicit env value (including 0) still wins.
describe('resolveStreamKeepaliveMs (runtime setting)', () => {
  beforeEach(() => {
    process.env.ENCRYPTION_KEY = '0'.repeat(64);
    initDb(':memory:');
  });

  it('falls back to the stored setting when STREAM_KEEPALIVE_MS is unset', () => {
    setSetting(STREAM_KEEPALIVE_SETTING, '12000');
    expect(resolveStreamKeepaliveMs({})).toBe(12_000);
  });

  it('lets an explicit env value win, including 0 (off)', () => {
    setSetting(STREAM_KEEPALIVE_SETTING, '12000');
    expect(resolveStreamKeepaliveMs({ STREAM_KEEPALIVE_MS: '5000' })).toBe(5000);
    expect(resolveStreamKeepaliveMs({ STREAM_KEEPALIVE_MS: '0' })).toBe(0);
  });

  it('ignores a junk stored value and stays off by default', () => {
    expect(resolveStreamKeepaliveMs({})).toBe(0);
    setSetting(STREAM_KEEPALIVE_SETTING, 'nonsense');
    expect(resolveStreamKeepaliveMs({})).toBe(0);
  });

  it('clamps a stored sub-second value up to 1s', () => {
    setSetting(STREAM_KEEPALIVE_SETTING, '50');
    expect(resolveStreamKeepaliveMs({})).toBe(1000);
  });
});

describe('startStreamKeepalive (#1642)', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('does nothing when the interval is 0 (no timer is created)', () => {
    const keepalive = vi.fn();
    const stop = startStreamKeepalive(0, () => false, keepalive);
    vi.advanceTimersByTime(10_000);
    expect(keepalive).not.toHaveBeenCalled();
    expect(() => stop()).not.toThrow();
  });

  it('fires on each tick until the attempt settles', () => {
    let done = false;
    const keepalive = vi.fn();
    startStreamKeepalive(1000, () => done, keepalive);
    vi.advanceTimersByTime(3500);
    expect(keepalive).toHaveBeenCalledTimes(3);
    done = true;
    vi.advanceTimersByTime(5000);
    expect(keepalive).toHaveBeenCalledTimes(3);
  });

  it('stops after a write failure (dead socket)', () => {
    const keepalive = vi.fn(() => { throw new Error('socket gone'); });
    startStreamKeepalive(1000, () => false, keepalive);
    vi.advanceTimersByTime(5000);
    expect(keepalive).toHaveBeenCalledTimes(1);
  });

  it('stop() is idempotent and prevents further ticks', () => {
    const keepalive = vi.fn();
    const stop = startStreamKeepalive(1000, () => false, keepalive);
    vi.advanceTimersByTime(1500);
    expect(keepalive).toHaveBeenCalledTimes(1);
    stop();
    stop();
    vi.advanceTimersByTime(5000);
    expect(keepalive).toHaveBeenCalledTimes(1);
  });
});

import { describe, it, expect, beforeAll, afterEach } from 'vitest';
import type { Express } from 'express';
import { createApp } from '../../app.js';
import { initDb, getSetting } from '../../db/index.js';
import { mintDashboardToken } from '../helpers/auth.js';
import { STREAM_KEEPALIVE_SETTING } from '../../lib/stream-keepalive-setting.js';

async function request(app: Express, method: string, path: string, body: any, token: string) {
  const server = app.listen(0, '127.0.0.1');
  if (!server.listening) await new Promise<void>(resolve => server.once('listening', resolve));
  const addr = server.address() as any;
  const res = await fetch(`http://127.0.0.1:${addr.port}${path}`, {
    method,
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const raw = await res.text();
  server.close();
  let json: any = null;
  try { json = JSON.parse(raw); } catch {}
  return { status: res.status, body: json };
}

// GET/PUT /api/settings/stream-keepalive (#1642, #2217): runtime control over
// the pre-content keep-alive so a stalled wait does not trip client watchdogs.
describe('/api/settings/stream-keepalive', () => {
  let app: Express;
  let token: string;

  beforeAll(() => {
    process.env.ENCRYPTION_KEY = '0'.repeat(64);
    initDb(':memory:');
    app = createApp();
    token = mintDashboardToken();
  });

  afterEach(() => {
    delete process.env.STREAM_KEEPALIVE_MS;
  });

  it('reports the feature off by default and the recommended interval', async () => {
    const { status, body } = await request(app, 'GET', '/api/settings/stream-keepalive', undefined, token);
    expect(status).toBe(200);
    expect(body).toEqual({ intervalMs: 0, recommendedMs: 10_000, envPinned: false });
  });

  it('stores an interval and reports it on the next read', async () => {
    const put = await request(app, 'PUT', '/api/settings/stream-keepalive', { intervalMs: 10_000 }, token);
    expect(put.status).toBe(200);
    expect(put.body).toEqual({ intervalMs: 10_000, recommendedMs: 10_000, envPinned: false });
    expect(getSetting(STREAM_KEEPALIVE_SETTING)).toBe('10000');

    const get = await request(app, 'GET', '/api/settings/stream-keepalive', undefined, token);
    expect(get.body.intervalMs).toBe(10_000);
  });

  it('accepts 0 to disable, and rejects out-of-range or non-numeric values', async () => {
    const off = await request(app, 'PUT', '/api/settings/stream-keepalive', { intervalMs: 0 }, token);
    expect(off.status).toBe(200);
    expect(off.body.intervalMs).toBe(0);

    for (const bad of [{ intervalMs: -1 }, { intervalMs: 60_001 }, { intervalMs: 'soon' }, {}]) {
      const res = await request(app, 'PUT', '/api/settings/stream-keepalive', bad, token);
      expect(res.status).toBe(400);
      expect(res.body.error.type).toBe('invalid_request_error');
    }
  });

  it('lets an explicit env value win and says so', async () => {
    process.env.STREAM_KEEPALIVE_MS = '5000';
    const { status, body } = await request(app, 'GET', '/api/settings/stream-keepalive', undefined, token);
    expect(status).toBe(200);
    expect(body).toEqual({ intervalMs: 5000, recommendedMs: 10_000, envPinned: true });
  });
});

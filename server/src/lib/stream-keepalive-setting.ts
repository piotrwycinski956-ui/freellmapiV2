// Runtime resolution of the streaming keep-alive interval (#1642, #2217).
//
// Kept out of lib/stream-keepalive.ts on purpose: that module is on the
// module-purity guard (no value imports), so the DB read lives here instead.
// An explicit STREAM_KEEPALIVE_MS wins (deployment intent, including an
// explicit 0); otherwise the dashboard `stream_keepalive_ms` setting applies.
// Reading the setting per request means a change takes effect on the next
// stream without restarting the server.
import { getSetting } from '../db/index.js';
import { parseKeepaliveMs } from './stream-keepalive.js';

export const STREAM_KEEPALIVE_SETTING = 'stream_keepalive_ms';

export function resolveStreamKeepaliveMs(env: NodeJS.ProcessEnv = process.env): number {
  const rawEnv = env.STREAM_KEEPALIVE_MS;
  if (rawEnv !== undefined && rawEnv.trim() !== '') return parseKeepaliveMs(rawEnv);
  return parseKeepaliveMs(getSetting(STREAM_KEEPALIVE_SETTING));
}

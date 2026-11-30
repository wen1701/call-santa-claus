/** Read credentials locally; output only status/credits. Never print keys or session tokens.
 * node scripts/check-liveavatar.mjs          — read-only credits
 * node scripts/check-liveavatar.mjs --sandbox — operator-configured provider sandbox test
 */
import { readFile } from 'node:fs/promises';
import agoraToken from 'agora-token';
const { RtcTokenBuilder, RtcRole } = agoraToken;
const env = {};
for (const line of (await readFile('.dev.vars', 'utf8')).split('\n')) {
  const match = line.match(/^([A-Z_]+)=(.*)$/); if (!match) continue;
  try { env[match[1]] = JSON.parse(match[2]); } catch { env[match[1]] = match[2].replace(/^'|'$/g, ''); }
}
if (!env.LIVEAVATAR_API_KEY) throw new Error('Missing local LIVEAVATAR_API_KEY');
const key = { 'X-API-KEY': env.LIVEAVATAR_API_KEY };
async function request(path, headers, body) {
  const response = await fetch(`https://api.liveavatar.com/v1/${path}`, {
    method: body === undefined ? 'GET' : 'POST', headers: { 'Content-Type': 'application/json', ...headers },
    body: body === undefined ? undefined : JSON.stringify(body), signal: AbortSignal.timeout(20_000),
  });
  const result = await response.json();
  console.log(JSON.stringify({ step: path, status: response.status, code: result.code, credits: result.data?.credits_left }));
  if (!response.ok) throw new Error(`Provider request failed: HTTP ${response.status}`);
  return result.data;
}
try {
  await request('users/credits', key);
  if (process.argv.includes('--sandbox')) {
    if (!env.AGORA_APP_ID || !env.AGORA_APP_CERTIFICATE) throw new Error('Missing local Agora configuration');
    if (!env.LIVEAVATAR_SANDBOX_AVATAR_ID?.trim()) throw new Error('Missing sandbox avatar configuration');
    const channel = `santa-sandbox-${crypto.randomUUID()}`, uid = 123457;
    const token = RtcTokenBuilder.buildTokenWithUid(env.AGORA_APP_ID, env.AGORA_APP_CERTIFICATE, channel, uid, RtcRole.PUBLISHER, 120, 120);
    let session;
    try {
      session = await request('sessions/token', key, { mode: 'LITE', is_sandbox: true, avatar_id: env.LIVEAVATAR_SANDBOX_AVATAR_ID, max_session_duration: 60,
        agora_config: { agora_app_id: env.AGORA_APP_ID, agora_token: token, agora_channel: channel, agora_uid: String(uid) } });
      if (!session?.session_token || !session?.session_id) throw new Error('Incomplete sandbox response');
      await request('sessions/start', { Authorization: `Bearer ${session.session_token}` }, {});
    } finally {
      if (session?.session_id) await request('sessions/stop', key, { session_id: session.session_id, reason: 'USER_CLOSED' });
    }
    await request('users/credits', key);
    console.log('Sandbox control plane checked. No Santa or actual audio/video playback was tested.');
  }
} catch (error) {
  // No raw provider bodies or network errors in logs.
  console.error(JSON.stringify({ failed: true, type: error.name })); process.exitCode = 1;
}

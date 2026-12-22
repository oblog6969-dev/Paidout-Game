import { OVERRIDES_KEY } from './dev';

// Kept for this browser tab only, so it is not in localStorage or in JSON exports.
const KEY = 'paid_admin_key';
export const savedKey = () => { try { return sessionStorage.getItem(KEY) ?? ''; } catch { return ''; } };

/** Calls an admin endpoint. The server checks the key on every request. */
export async function adminCall(path: string, key: string, body?: unknown) {
  const res = await fetch(path, {
    method: body ? 'POST' : 'GET',
    headers: { authorization: `Bearer ${key}`, ...(body ? { 'content-type': 'application/json' } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  const reply = await res.json().catch(() => null);
  if (!res.ok || !reply) throw new Error(reply?.error ? `Server says: ${reply.error}.` : `The server did not answer (${res.status}).`);
  return reply;
}

export const rememberKey = (key: string) => { try { sessionStorage.setItem(KEY, key); } catch { /* blocked: ask again next time */ } };
export const forgetKey = () => { try { sessionStorage.removeItem(KEY); } catch { /* blocked */ } };

/** Lets the Controls tab affect games in this browser on the live site. */
export function allowOverrides(on: boolean) {
  try { if (on) localStorage.setItem(OVERRIDES_KEY, '1'); else localStorage.removeItem(OVERRIDES_KEY); } catch { /* blocked */ }
}

// Thin client for the Ninimum REST API (same server and envelope as the apps).
// Every answer: { resultCode ("100" = OK), resultMsg (already in Uzbek), resultData }.

const BASE = '/ninimum/api/v1/';
export const NETWORK_ERROR = 'NETWORK_ERROR';

export interface ApiResult<T> { ok: boolean; code: string; message?: string; data?: T; headers?: Headers }

const KEYS = { token: 'nm_token', device: 'nm_device', user: 'nm_user' };

function read(key: string) {
  try { return localStorage.getItem(key); } catch { return null; }
}
function write(key: string, value: string | null) {
  try { if (value == null) localStorage.removeItem(key); else localStorage.setItem(key, value); } catch { /* private mode */ }
}

/** The sign-in token lives in this browser until the customer signs out (the server keeps it valid for a year). */
export const store = {
  get token() { return read(KEYS.token) ?? ''; },
  set token(v: string) { write(KEYS.token, v || null); },
  /** This browser's trusted-device key: the next sign-in here needs no SMS code. Kept after sign-out. */
  get device() { return read(KEYS.device) ?? ''; },
  set device(v: string) { write(KEYS.device, v || null); },
  get user(): unknown { try { return JSON.parse(read(KEYS.user) ?? 'null'); } catch { return null; } },
  set user(v: unknown) { write(KEYS.user, v == null ? null : JSON.stringify(v)); },
};

/**
 * Codes that mean "this browser is no longer signed in": bad/expired token (200–202), blocked (157), deleted (158).
 * 300/302 are NOT here: the server also uses them for ordinary failures.
 */
const SIGNED_OUT = new Set(['TOKEN_INVALID', '200', '201', '202', '157', '158']);
type Listener = (code: string, message?: string) => void;
let onSignedOut: Listener = () => {};
export function setSignedOutListener(l: Listener) { onSignedOut = l; }

async function call<T>(method: string, path: string, body?: unknown, auth = true): Promise<ApiResult<T>> {
  const headers: Record<string, string> = {};
  if (body !== undefined && !(body instanceof FormData)) headers['Content-Type'] = 'application/json';
  if (auth && store.token) headers.Authorization = `Bearer ${store.token}`;
  let res: Response;
  try {
    res = await fetch(BASE + path, {
      method,
      headers,
      body: body === undefined ? undefined : body instanceof FormData ? body : JSON.stringify(body),
    });
  } catch {
    return { ok: false, code: NETWORK_ERROR };
  }
  let root: { resultCode?: unknown; resultMsg?: string; resultData?: T } | null = null;
  try { root = await res.json(); } catch { root = null; }
  if (!root) {
    if (auth && store.token && res.status === 401) onSignedOut('TOKEN_INVALID');
    return { ok: false, code: res.status === 401 ? 'TOKEN_INVALID' : `HTTP_${res.status}`, headers: res.headers };
  }
  const code = root.resultCode == null ? `HTTP_${res.status}` : String(root.resultCode);
  const result: ApiResult<T> = { ok: code === '100', code, message: root.resultMsg ?? undefined, data: root.resultData ?? undefined, headers: res.headers };
  if (auth && store.token && (res.status === 401 || SIGNED_OUT.has(code))) onSignedOut(code, result.message);
  return result;
}

export const api = {
  get: <T>(path: string, auth = true) => call<T>('GET', path, undefined, auth),
  post: <T>(path: string, body: unknown = {}, auth = true) => call<T>('POST', path, body, auth),
  put: <T>(path: string, body: unknown = {}, auth = true) => call<T>('PUT', path, body, auth),
  del: <T>(path: string, body: unknown = {}, auth = true) => call<T>('DELETE', path, body, auth),
};

/** Same rule as the apps: 9 digits → 998XXXXXXXXX; 12 digits starting 998 stay; otherwise as typed. */
export function normalizePhone(value: string) {
  let digits = value.replace(/\D/g, '');
  if (digits.startsWith('00')) digits = digits.slice(2);
  if (digits.length === 9) return '998' + digits;
  if (digits.length === 12 && digits.startsWith('998')) return digits;
  return value.trim();
}
export const isValidPhone = (v: string) => /^998\d{9}$/.test(normalizePhone(v));

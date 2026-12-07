// Thin client for the hub API: same-origin cookies (organization sign-in) or, in Keycloak mode (A131), the Keycloak access token as a
// Bearer header; antiforgery header on changes, If-Match for edits, and Problem Details turned into ApiError with field errors.
import { afterUnauthorized, authHeaders, keycloakMode, markOwnerSession, OWNER_SIGN_IN, signOutOfKeycloak, usesBearer } from './app/keycloakSession';

export class ApiError extends Error {
  status: number;
  title: string;
  detail?: string;
  errors: Record<string, string[]>;
  traceId?: string;

  constructor(status: number, body: Partial<{ title: string; detail: string; errors: Record<string, string[]>; traceId: string }>) {
    super(body.title || `Request failed (${status})`);
    this.status = status;
    this.title = body.title || `Request failed (${status})`;
    this.detail = body.detail ?? undefined;
    this.errors = body.errors ?? {};
    this.traceId = body.traceId;
  }

  /** First error for a field, accepting camelCase or PascalCase keys. */
  field(name: string): string | undefined {
    const key = Object.keys(this.errors).find(k => k.toLowerCase() === name.toLowerCase());
    return key ? this.errors[key][0] : undefined;
  }

  get summary(): string {
    const first = Object.values(this.errors)[0]?.[0];
    return this.detail || first || this.title;
  }

  get isConflict() { return this.status === 412; }
}

const BASE = '/api/v1';

function xsrf(): string | undefined {
  const m = document.cookie.match(/(?:^|;\s*)XSRF-TOKEN=([^;]+)/);
  return m ? decodeURIComponent(m[1]) : undefined;
}

/** signal cancels the request (stale previews); headers adds request headers (for example Idempotency-Key). */
type Options = { method?: string; body?: unknown; version?: string; retried?: boolean; signal?: AbortSignal; headers?: Record<string, string> };

export async function api<T>(path: string, opts: Options = {}): Promise<T> {
  const method = opts.method ?? 'GET';
  const headers: Record<string, string> = { Accept: 'application/json', ...authHeaders(), ...opts.headers };
  if (opts.body !== undefined) headers['Content-Type'] = 'application/json';
  if (method !== 'GET') { const t = xsrf(); if (t) headers['X-XSRF-TOKEN'] = t; }
  if (opts.version) headers['If-Match'] = `"${opts.version}"`;
  const res = await fetch(BASE + path, { method, headers, credentials: 'same-origin', signal: opts.signal, body: opts.body === undefined ? undefined : JSON.stringify(opts.body) });
  if (res.status === 204) return undefined as T;
  const text = await res.text();
  let data: unknown = undefined;
  if (text) { try { data = JSON.parse(text); } catch { data = { title: text.slice(0, 200) }; } }
  if (!res.ok) {
    if (res.status === 400 && !opts.retried && (data as { title?: string })?.title?.startsWith('Security token')) {
      const me = await fetch(BASE + '/me', { credentials: 'same-origin' });
      if (!me.ok) await fetch(BASE + '/auth/config', { credentials: 'same-origin' });
      return api<T>(path, { ...opts, retried: true });
    }
    // Keycloak mode: renew the token once and repeat the call, else sign in again (A131).
    if (res.status === 401 && keycloakMode() && !opts.retried && !location.pathname.startsWith('/login')) {
      if (await afterUnauthorized() === 'retry') return api<T>(path, { ...opts, retried: true });
    }
    // Forms sign-in: an ended session goes to the sign-in page; a temporary password must be changed first.
    else if (res.status === 401 && !path.startsWith('/auth/') && !location.pathname.startsWith('/login')) {
      location.assign(`/login?returnUrl=${encodeURIComponent(location.pathname + location.search)}`);
    }
    if (res.status === 403 && (data as { title?: string })?.title === 'Password change required' && location.pathname !== '/account/password') {
      location.assign('/account/password');
    }
    throw new ApiError(res.status, (data as object) ?? { title: res.statusText });
  }
  const etag = res.headers.get('ETag');
  if (etag && data && typeof data === 'object' && !Array.isArray(data)) {
    const tag = etag.replace(/^W\//, '').replace(/"/g, '');
    (data as Record<string, unknown>).etag = tag;
    if (!('version' in data)) (data as Record<string, unknown>).version = tag;
  }
  return data as T;
}

export const get = <T>(path: string) => api<T>(path);
export const post = <T = unknown>(path: string, body?: unknown, version?: string) => api<T>(path, { method: 'POST', body: body ?? {}, version });
export const put = <T = unknown>(path: string, body: unknown, version?: string) => api<T>(path, { method: 'PUT', body, version });
export const del = <T = unknown>(path: string, version?: string, body?: unknown) => api<T>(path, { method: 'DELETE', version, body });

/** Sign-out (header button and the password page); here rather than in pages/SignIn so the shell does not load the sign-in screens. */
export async function signOut() {
  // A131: Keycloak ends its own session and returns to /login; the owner's break-glass session ends here like a forms one.
  if (usesBearer()) { await signOutOfKeycloak(); return; }
  const owner = keycloakMode();
  markOwnerSession(false);
  try { await post('/auth/logout'); } finally { location.assign(owner ? `${OWNER_SIGN_IN}?signedOut=1` : '/login?signedOut=1'); }
}

/** A46: multipart upload (the browser sets the boundary); same antiforgery header and error handling as the JSON calls. A71: PUT for the client logo. */
export async function upload<T = unknown>(path: string, form: FormData, method: 'POST' | 'PUT' = 'POST'): Promise<T> {
  const headers: Record<string, string> = { Accept: 'application/json', ...authHeaders() };
  const t = xsrf(); if (t) headers['X-XSRF-TOKEN'] = t;
  const res = await fetch(BASE + path, { method, headers, credentials: 'same-origin', body: form });
  const text = await res.text();
  let data: unknown = undefined;
  if (text) { try { data = JSON.parse(text); } catch { data = { title: text.slice(0, 200) }; } }
  if (res.status === 413) throw new ApiError(413, { title: 'The upload is too large for the server.' });
  if (!res.ok) throw new ApiError(res.status, (data as object) ?? { title: res.statusText });
  return data as T;
}

/** The multipart upload with progress (XMLHttpRequest: fetch reports no upload progress); same headers and errors as upload(). */
export function uploadWithProgress<T = unknown>(path: string, form: FormData, onProgress: (fraction: number) => void): Promise<T> {
  return new Promise((resolve, reject) => {
    const x = new XMLHttpRequest();
    x.open('POST', BASE + path);
    x.withCredentials = true;
    x.setRequestHeader('Accept', 'application/json');
    for (const [k, v] of Object.entries(authHeaders())) x.setRequestHeader(k, v);
    const t = xsrf(); if (t) x.setRequestHeader('X-XSRF-TOKEN', t);
    x.upload.onprogress = e => { if (e.lengthComputable) onProgress(e.loaded / e.total); };
    x.onerror = () => reject(new Error('The upload failed. Check your connection.'));
    x.onload = () => {
      let data: unknown = undefined;
      if (x.responseText) { try { data = JSON.parse(x.responseText); } catch { data = { title: x.responseText.slice(0, 200) }; } }
      if (x.status === 413) reject(new ApiError(413, { title: 'The upload is too large for the server.' }));
      else if (x.status < 200 || x.status >= 300) reject(new ApiError(x.status, (data as object) ?? { title: x.statusText }));
      else resolve(data as T);
    };
    x.send(form);
  });
}

export type Params = Record<string, string | number | boolean | null | undefined>;

/** Query string from params, skipping empty values. */
export function qs(params: Params): string {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v === undefined || v === null || v === '') continue;
    p.set(k, String(v));
  }
  const s = p.toString();
  return s ? `?${s}` : '';
}

/** CSV download with the screen's filters. The server checks the Export grant and scope, and audits the export. */
export function exportCsv(report: string, params: Params = {}) {
  const url = `${BASE}/export/${report}${qs(params)}`;
  if (usesBearer()) downloadFromApi(url).catch(downloadFailed);
  else window.location.href = url;
}

/**
 * A131: a GET of an API address (file, image, export) with the session's credentials: the cookie, or in Keycloak mode the Bearer
 * token, renewed once on a 401. An <a href>, <img src> or <iframe src> cannot send a Bearer token, so those fetch through here.
 */
export async function apiFetch(url: string, init: RequestInit = {}, retried = false): Promise<Response> {
  const res = await fetch(url, { ...init, credentials: 'same-origin', headers: { ...authHeaders(), ...(init.headers as Record<string, string> | undefined) } });
  if (res.status === 401 && keycloakMode() && !retried && await afterUnauthorized() === 'retry') return apiFetch(url, init, true);
  return res;
}

/** The file name the server gave (Content-Disposition), else the fallback. */
function fileNameOf(res: Response, fallback: string): string {
  const cd = res.headers.get('Content-Disposition') ?? '';
  const star = /filename\*=UTF-8''([^;]+)/i.exec(cd);
  if (star) { try { return decodeURIComponent(star[1].trim()); } catch { /* fall through */ } }
  const plain = /filename="?([^";]+)"?/i.exec(cd);
  return plain?.[1]?.trim() || fallback;
}

/** Saves an API file through apiFetch (Keycloak mode); errors become an ApiError with the server's explanation. */
export async function downloadFromApi(url: string, fileName?: string): Promise<void> {
  const res = await apiFetch(url);
  if (!res.ok) {
    let body: object = { title: `The file could not be downloaded (${res.status}).` };
    try { body = await res.json(); } catch { /* not JSON */ }
    throw new ApiError(res.status, body);
  }
  const href = URL.createObjectURL(await res.blob());
  const a = document.createElement('a');
  a.href = href;
  a.download = fileName ?? fileNameOf(res, url.split('?')[0].split('/').pop() || 'download');
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(href), 60_000);
}

/**
 * onClick for an <a href> to an API file: with a cookie session the link works as it is; with a Bearer session the click fetches
 * the file instead (the link stays for keyboard, screen readers and "copy link").
 */
export function apiLinkClick(url: string, fileName?: string) {
  return (e: { preventDefault: () => void }) => {
    if (!usesBearer()) return;
    e.preventDefault();
    downloadFromApi(url, fileName).catch(downloadFailed);
  };
}

/** A failed download as a toast with the server's explanation (expired export, no right, missing file). */
export function downloadFailed(err: unknown) {
  // Loaded on use: the toast module brings the framework's UI kit, which api.ts (imported nearly everywhere) must not.
  const text = err instanceof ApiError ? err.summary : 'The file could not be downloaded.';
  void import('./shared/ui/toast').then(m => m.notify(text, true));
}

export type Paged<T> = { items: T[]; page: number; pageSize: number; totalCount: number };
export type UserRef = { id: number; name: string; isActive: boolean };

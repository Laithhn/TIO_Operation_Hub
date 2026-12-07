import { useEffect, useState } from 'react';
import { apiFetch } from '../api';
import { usesBearer } from './keycloakSession';

/** A failed load: an address that makes an <img> fire onError (callers already show their fallback then). */
const FAILED = 'data:,';
const shared = new Map<string, Promise<string>>();

async function load(url: string): Promise<string> {
  try {
    const res = await apiFetch(url);
    return res.ok ? URL.createObjectURL(await res.blob()) : FAILED;
  } catch {
    return FAILED;
  }
}

/**
 * A131: the address to give an <img> or <iframe> for an API file. With a cookie session it is the API address itself (the browser
 * sends the cookie). With a Keycloak Bearer session the file is fetched with the token and shown from a blob: URL, because an image
 * or frame cannot send an Authorization header. `shared` keeps one copy per address for the page's lifetime (client logos, small and
 * reused); otherwise the copy is released when the component goes away or the address changes (attachment previews).
 */
export function useApiObjectUrl(url: string | null | undefined, options: { shared?: boolean } = {}): string | undefined {
  const bearer = usesBearer();
  const keep = !!options.shared;
  const [objectUrl, setObjectUrl] = useState<{ for: string; url: string } | undefined>(undefined);
  useEffect(() => {
    if (!bearer || !url) return;
    let cancelled = false;
    let own: string | undefined;
    let pending = keep ? shared.get(url) : undefined;
    if (!pending) {
      pending = load(url);
      if (keep) shared.set(url, pending);
    }
    void pending.then(u => {
      if (!keep && u !== FAILED) own = u;
      if (cancelled) { if (own) URL.revokeObjectURL(own); return; }
      setObjectUrl({ for: url, url: u });
    });
    return () => { cancelled = true; if (own) URL.revokeObjectURL(own); };
  }, [url, bearer, keep]);
  if (!url) return undefined;
  if (!bearer) return url;
  return objectUrl?.for === url ? objectUrl.url : undefined;
}

/** Opens an API file in a new tab: the address itself with a cookie session, a blob: copy fetched with the token otherwise. */
export function openApiFileInNewTab(url: string) {
  if (!usesBearer()) { window.open(url, '_blank', 'noopener'); return; }
  // Opened before the fetch, so the browser treats it as the click's own window (no pop-up block).
  const tab = window.open('', '_blank');
  void load(url).then(u => {
    if (!tab) return;
    if (u === FAILED) tab.close();
    else tab.location.href = u;
  });
}

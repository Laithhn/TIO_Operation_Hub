import { describe, expect, it } from 'vitest';
import { apiLinkClick } from '../api';
import { authHeaders, keycloakMode, safeReturnPath, startSession, usesBearer } from './keycloakSession';

describe('Keycloak session (A131)', () => {
  it('follows only same-site paths after sign-in, never back into a sign-in or callback page', () => {
    expect(safeReturnPath('/clients/7?tab=cases')).toBe('/clients/7?tab=cases');
    expect(safeReturnPath('https://evil.example/')).toBe('/');
    expect(safeReturnPath('//evil.example/')).toBe('/');
    expect(safeReturnPath('/login/owner')).toBe('/');
    expect(safeReturnPath('/auth/callback?code=x')).toBe('/');
    expect(safeReturnPath(null)).toBe('/');
  });

  it('changes nothing outside Keycloak mode: no token, no Bearer header, plain links stay links', async () => {
    expect(keycloakMode()).toBe(false); // the build default is the framework's inert mock mode
    expect(await startSession(false)).toBe('app');
    expect(await startSession(true)).toBe('sign-in-screens');
    expect(usesBearer()).toBe(false);
    expect(authHeaders()).toEqual({});
    let prevented = false;
    apiLinkClick('/api/v1/export/cases')({ preventDefault: () => { prevented = true; } });
    expect(prevented).toBe(false);
  });
});

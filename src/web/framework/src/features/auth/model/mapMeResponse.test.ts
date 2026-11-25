import { describe, expect, it } from 'vitest'
import i18n from '@/shared/i18n'
import { mapMeResponse } from './mapMeResponse'
import type { MeResponse } from './types'

const base: MeResponse = {
  subject: '42',
  preferredUsername: 'jdoe',
  name: 'Jane Doe',
  email: 'jane@example.com',
  roles: ['Realm.Admin'],
  rights: ['dashboard.view', 'command-center.view'],
  menu: [{ id: 'dashboard', labelKey: 'nav.dashboard', route: '/' }],
}

describe('mapMeResponse', () => {
  it('maps every field when the response is fully populated', () => {
    const mapped = mapMeResponse(base, i18n.t)

    expect(mapped.user).toEqual({ id: '42', displayName: 'Jane Doe', email: 'jane@example.com' })
    expect(mapped.permissions).toEqual(['dashboard.view', 'command-center.view'])
    expect(mapped.menu).toBe(base.menu)
  })

  it('falls back displayName to preferredUsername when name is missing', () => {
    const mapped = mapMeResponse({ ...base, name: null }, i18n.t)

    expect(mapped.user.displayName).toBe('jdoe')
  })

  it('falls back displayName to email when name and preferredUsername are missing', () => {
    const mapped = mapMeResponse({ ...base, name: null, preferredUsername: null }, i18n.t)

    expect(mapped.user.displayName).toBe('jane@example.com')
  })

  it('falls back displayName to the unknown-user translation when every identity field is missing', () => {
    const mapped = mapMeResponse(
      { ...base, name: null, preferredUsername: null, email: null },
      i18n.t,
    )

    expect(mapped.user.displayName).toBe('Unknown user')
  })

  it('defaults id and email to empty strings rather than "null" when subject/email are missing', () => {
    const mapped = mapMeResponse({ ...base, subject: null, email: null }, i18n.t)

    expect(mapped.user.id).toBe('')
    expect(mapped.user.email).toBe('')
  })

  it('drops roles - the frontend is rights-based, not role-based', () => {
    const mapped = mapMeResponse(base, i18n.t)

    expect(mapped).not.toHaveProperty('roles')
  })
})

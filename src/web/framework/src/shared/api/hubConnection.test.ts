import { describe, expect, it, vi, beforeEach } from 'vitest'
import { setAccessToken } from './tokenStorage'
import { createHubConnection } from './hubConnection'

const withUrl = vi.fn()
const withAutomaticReconnect = vi.fn()
const configureLogging = vi.fn()
const build = vi.fn()
const fakeConnection = { id: 'fake-hub-connection' }

// Hoisted by Vitest above the imports above, so `createHubConnection` sees the mocked module.
// The mock implementation must be a regular function, not an arrow function - `new
// HubConnectionBuilder()` constructs it, and arrow functions can't be used as constructors.
vi.mock('@microsoft/signalr', () => {
  return {
    HubConnectionBuilder: vi.fn().mockImplementation(function HubConnectionBuilder() {
      return { withUrl, withAutomaticReconnect, configureLogging, build }
    }),
    LogLevel: { Warning: 2 },
  }
})

describe('createHubConnection', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    withUrl.mockReturnValue({ withAutomaticReconnect, configureLogging, build })
    withAutomaticReconnect.mockReturnValue({ configureLogging, build })
    configureLogging.mockReturnValue({ build })
    build.mockReturnValue(fakeConnection)
    setAccessToken(null)
  })

  it('builds a connection against the given hub URL with an access-token factory', () => {
    setAccessToken('a-jwt-token')

    const connection = createHubConnection('https://example.test/messageHub')

    expect(connection).toBe(fakeConnection)
    expect(withUrl).toHaveBeenCalledTimes(1)
    const [url, options] = withUrl.mock.calls[0] as [string, { accessTokenFactory: () => string }]
    expect(url).toBe('https://example.test/messageHub')
    expect(options.accessTokenFactory()).toBe('a-jwt-token')
  })

  it('falls back to an empty string when there is no access token yet', () => {
    createHubConnection('https://example.test/messageHub')

    const [, options] = withUrl.mock.calls[0] as [string, { accessTokenFactory: () => string }]
    expect(options.accessTokenFactory()).toBe('')
  })

  it('enables automatic reconnection - the legacy apps wrote this but left it commented out', () => {
    createHubConnection('https://example.test/messageHub')

    expect(withAutomaticReconnect).toHaveBeenCalledTimes(1)
  })

  it('configures logging and builds the connection', () => {
    createHubConnection('https://example.test/messageHub')

    expect(configureLogging).toHaveBeenCalledWith(2)
    expect(build).toHaveBeenCalledTimes(1)
  })
})

import { HubConnectionBuilder, LogLevel, type HubConnection } from '@microsoft/signalr'
import { getAccessToken } from './tokenStorage'

/**
 * Builds a SignalR hub connection with the auth token wired in and reconnection actually
 * enabled. This centralizes the configuration every hub connection in this app needs - callers
 * still own the connection's lifecycle (`start()`/`stop()`) and their own `on()`/`off()` event
 * subscriptions via the returned `HubConnection`.
 *
 * Create ONE connection per hub path (e.g. in an entity's model layer) and share it across every
 * component that needs it, rather than each screen opening its own connection to the same hub -
 * the legacy `ViTIP.ITS.Web` app did the latter (4+ duplicate connections to the same hub path)
 * with `.withAutomaticReconnect()` written but commented out everywhere, so a dropped connection
 * just died. See the Maps & real-time data section in CLAUDE.md.
 */
export function createHubConnection(hubUrl: string): HubConnection {
  return new HubConnectionBuilder()
    .withUrl(hubUrl, { accessTokenFactory: () => getAccessToken() ?? '' })
    .withAutomaticReconnect()
    .configureLogging(LogLevel.Warning)
    .build()
}

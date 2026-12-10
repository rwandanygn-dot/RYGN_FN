/**
 * Keeps every tab on the same account.
 *
 * The refresh cookie is shared by all tabs, but each tab keeps its own user in memory.
 * Without this, logging in as someone else in tab B leaves tab A showing the old user
 * while its next token refresh silently acts as the new one.
 */

const CHANNEL = 'rygn-auth'

// Messages carry the sender's id: a BroadcastChannel also delivers to other channels in the
// same tab, and the tab that signed in must not reload itself.
const TAB_ID = typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : String(Math.random())

/** Tells the other tabs that the signed-in account changed (login, logout). */
export function announceAuthChange() {
  try {
    const channel = new BroadcastChannel(CHANNEL)
    channel.postMessage(TAB_ID)
    channel.close()
  } catch {
    /* BroadcastChannel unsupported: the token check below still catches it */
  }
}

/** Reloads this tab when another tab signs in or out, so it restores the right account. Returns a cleanup. */
export function listenForAuthChanges(): () => void {
  try {
    const channel = new BroadcastChannel(CHANNEL)
    channel.onmessage = (event: MessageEvent) => {
      if (event.data !== TAB_ID) window.location.reload()
    }
    return () => channel.close()
  } catch {
    return () => {}
  }
}

/** User id (`sub`) inside an access token, without verifying it (the server does that). */
export function tokenUserId(token: string): string | null {
  try {
    const payload = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')
    return (JSON.parse(atob(payload)) as { sub?: string }).sub ?? null
  } catch {
    return null
  }
}

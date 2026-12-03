import { afterEach, describe, expect, it, vi } from 'vitest'
import { offlineOwner, queryClient, setOfflineOwner } from './queryClient'

const signOut = vi.fn()

/** A stand-in for Better Auth's session store: `subscribe` calls back at once and on each change. */
type SessionValue = { data: unknown }
let sessionValue: SessionValue = { data: null }
const sessionListeners = new Set<(v: SessionValue) => void>()
function setSession(value: SessionValue) {
  sessionValue = value
  sessionListeners.forEach((l) => l(value))
}
const session = {
  subscribe(listener: (v: SessionValue) => void) {
    sessionListeners.add(listener)
    listener(sessionValue)
    return () => sessionListeners.delete(listener)
  },
}

vi.mock('./authClient', () => ({ signOut: () => signOut(), authClient: { $store: { atoms: { session } } } }))

const { isSigningOut, signOutAndForget } = await import('./signOut')

afterEach(() => {
  signOut.mockReset()
  queryClient.clear()
  sessionValue = { data: null }
  vi.useRealTimers()
})

describe('signOutAndForget', () => {
  it('leaves the page first, then forgets every cached query', async () => {
    signOut.mockResolvedValue({ error: null })
    queryClient.setQueryData(['fabrics'], [{ id: 'mine' }])
    const seenWhileLeaving: unknown[] = []
    const leave = vi.fn(() => {
      seenWhileLeaving.push(queryClient.getQueryData(['fabrics']), isSigningOut())
    })
    await expect(signOutAndForget(leave)).resolves.toBe(true)
    expect(seenWhileLeaving).toEqual([[{ id: 'mine' }], true])
    expect(queryClient.getQueryData(['fabrics'])).toBeUndefined()
    expect(isSigningOut()).toBe(false)
  })

  it('also forgets the copy saved on the device and whose it was', async () => {
    signOut.mockResolvedValue({ error: null })
    setOfflineOwner('me')
    await signOutAndForget(vi.fn())
    expect(offlineOwner()).toBeNull()
  })

  it('waits until the remembered session is gone before leaving', async () => {
    signOut.mockResolvedValue({ error: null })
    setSession({ data: { user: { id: 'me' } } })
    const leave = vi.fn()
    const done = signOutAndForget(leave)
    await new Promise((r) => setTimeout(r, 10))
    expect(leave).not.toHaveBeenCalled()
    setSession({ data: null })
    await expect(done).resolves.toBe(true)
    expect(leave).toHaveBeenCalledOnce()
  })

  it('leaves anyway if the session check never answers', async () => {
    vi.useFakeTimers()
    signOut.mockResolvedValue({ error: null })
    setSession({ data: { user: { id: 'me' } } })
    const leave = vi.fn()
    const done = signOutAndForget(leave)
    await vi.advanceTimersByTimeAsync(8000)
    await expect(done).resolves.toBe(true)
    expect(leave).toHaveBeenCalledOnce()
  })

  it('keeps everything when sign out fails (she is still signed in)', async () => {
    signOut.mockResolvedValue({ error: { message: 'offline' } })
    queryClient.setQueryData(['fabrics'], [{ id: 'mine' }])
    const leave = vi.fn()
    await expect(signOutAndForget(leave)).resolves.toBe(false)
    expect(leave).not.toHaveBeenCalled()
    expect(queryClient.getQueryData(['fabrics'])).toEqual([{ id: 'mine' }])
    expect(isSigningOut()).toBe(false)
  })
})

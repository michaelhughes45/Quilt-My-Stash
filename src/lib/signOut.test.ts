import { afterEach, describe, expect, it, vi } from 'vitest'
import { queryClient } from './queryClient'

const signOut = vi.fn()
vi.mock('./authClient', () => ({ signOut: () => signOut() }))

const { isSigningOut, signOutAndForget } = await import('./signOut')

afterEach(() => {
  signOut.mockReset()
  queryClient.clear()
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

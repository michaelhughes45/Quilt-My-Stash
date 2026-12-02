import { useEffect, useRef } from 'react'
import { useBlocker } from 'react-router'

/**
 * Asks before leaving a form with changes. Moves inside the app (links, Back, the nav) are held
 * so the page can show its own ConfirmSheet; closing or reloading the tab gets the browser's own
 * question, the only one allowed there. Going to sign-in (signing out, or a lost session) is
 * never held. Call `allowLeave()` just before moving on after a save.
 */
export function useLeaveGuard(changed: boolean) {
  const allowed = useRef(false)
  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) =>
      changed &&
      !allowed.current &&
      nextLocation.pathname !== currentLocation.pathname &&
      nextLocation.pathname !== '/signin',
  )

  useEffect(() => {
    if (!changed) return
    const ask = (event: BeforeUnloadEvent) => {
      if (!allowed.current) event.preventDefault()
    }
    window.addEventListener('beforeunload', ask)
    return () => window.removeEventListener('beforeunload', ask)
  }, [changed])

  return {
    /** She is being asked whether to leave. */
    asking: blocker.state === 'blocked',
    leave: () => blocker.proceed?.(),
    stay: () => blocker.reset?.(),
    allowLeave: () => {
      allowed.current = true
    },
  }
}

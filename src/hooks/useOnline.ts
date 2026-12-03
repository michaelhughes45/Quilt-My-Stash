import { onlineManager } from '@tanstack/react-query'
import { useSyncExternalStore } from 'react'

const subscribe = (onChange: () => void) => onlineManager.subscribe(onChange)
const getOnline = () => onlineManager.isOnline()

/**
 * Whether the phone has a connection, from the browser's `online` / `offline` events. Read through
 * TanStack Query's `onlineManager`, which follows the same events, so this always agrees with whether
 * queries are waiting for a signal.
 */
export function useOnline(): boolean {
  return useSyncExternalStore(subscribe, getOnline)
}

import { createContext, useContext } from 'react'

/** Shows a short message ("Saved", "That didn't save. Try again.") near the top of the screen. */
export type ShowToast = (message: string) => void

export const ToastContext = createContext<ShowToast | null>(null)

export function useToast(): ShowToast {
  const show = useContext(ToastContext)
  if (!show) throw new Error('useToast must be used inside <ToastProvider>')
  return show
}

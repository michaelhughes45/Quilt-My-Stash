import { useEffect } from 'react'
import { Outlet } from 'react-router'
import { useToast } from '../../hooks/useToast'
import { takeUpdatedNote } from '../../lib/serviceWorker'
import { ToastProvider } from '../Toast'
import { PageBackground } from './PageBackground'

/** After the app reloaded into a new version, a small "Updated" note. */
function UpdatedNote() {
  const toast = useToast()
  useEffect(() => {
    if (takeUpdatedNote()) toast('Updated')
  }, [toast])
  return null
}

/** Around every page: the quilt photo and the toast. */
export function RootLayout() {
  return (
    <ToastProvider>
      <PageBackground />
      <UpdatedNote />
      <Outlet />
    </ToastProvider>
  )
}

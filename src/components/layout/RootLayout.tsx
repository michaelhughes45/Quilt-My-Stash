import { Outlet } from 'react-router'
import { ToastProvider } from '../Toast'
import { PageBackground } from './PageBackground'

/** Around every page: the quilt photo and the toast. */
export function RootLayout() {
  return (
    <ToastProvider>
      <PageBackground />
      <Outlet />
    </ToastProvider>
  )
}

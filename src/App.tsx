import { PersistQueryClientProvider } from '@tanstack/react-query-persist-client'
import { createBrowserRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { AppLayout } from './components/layout/AppLayout'
import { PublicLayout } from './components/layout/PublicLayout'
import { RootLayout } from './components/layout/RootLayout'
import { RedirectIfSignedIn, RequireAuth } from './components/RequireAuth'
import { persistOptions, queryClient } from './lib/queryClient'
import CheckEmail from './pages/CheckEmail'
import FabricForm from './pages/FabricForm'
import ForgotPassword from './pages/ForgotPassword'
import Landing from './pages/Landing'
import NewProject from './pages/NewProject'
import NotFound from './pages/NotFound'
import ProjectDetail from './pages/ProjectDetail'
import Projects from './pages/Projects'
import ResetPassword from './pages/ResetPassword'
import ShoppingList from './pages/ShoppingList'
import SignIn from './pages/SignIn'
import SignUp from './pages/SignUp'
import Stash from './pages/Stash'

const router = createBrowserRouter([
  {
    Component: RootLayout,
    children: [
      {
        Component: PublicLayout,
        children: [
          {
            Component: RedirectIfSignedIn,
            children: [
              { path: '/', Component: Landing },
              { path: '/signin', Component: SignIn },
              { path: '/signup', Component: SignUp },
            ],
          },
          { path: '/check-email', Component: CheckEmail },
          { path: '/forgot-password', Component: ForgotPassword },
          { path: '/reset-password', Component: ResetPassword },
          { path: '*', Component: NotFound },
        ],
      },
      {
        Component: RequireAuth,
        children: [
          {
            Component: AppLayout,
            children: [
              { path: '/stash', Component: Stash },
              { path: '/stash/new', Component: FabricForm },
              { path: '/stash/:id', Component: FabricForm },
              { path: '/projects', Component: Projects },
              { path: '/projects/new', Component: NewProject },
              { path: '/projects/:id', Component: ProjectDetail },
              { path: '/shopping', Component: ShoppingList },
            ],
          },
        ],
      },
    ],
  },
])

export default function App() {
  return (
    // Restores the copy of her stash and projects saved on this device, then keeps it up to date.
    <PersistQueryClientProvider client={queryClient} persistOptions={persistOptions}>
      <RouterProvider router={router} />
    </PersistQueryClientProvider>
  )
}

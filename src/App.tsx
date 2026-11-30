import { createBrowserRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { PlaceholderLayout } from './components/layout/PlaceholderLayout'
import { RedirectIfSignedIn, RequireAuth } from './components/RequireAuth'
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
    Component: PlaceholderLayout,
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
      {
        Component: RequireAuth,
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
      { path: '*', Component: NotFound },
    ],
  },
])

export default function App() {
  return <RouterProvider router={router} />
}

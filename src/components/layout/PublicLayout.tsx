import { Link, Outlet, useLocation } from 'react-router'
import { ThemeToggle } from '../ThemeToggle'
import { Header } from './Header'
import styles from './PublicLayout.module.css'

/** Welcome, sign-in and the other account pages (prototype `publicShell`): no nav, a Sign in link. */
export function PublicLayout() {
  const { pathname } = useLocation()

  return (
    <>
      <Header homeTo="/">
        <ThemeToggle />
        {pathname !== '/signin' && (
          <Link to="/signin" className="btn quiet">
            Sign in
          </Link>
        )}
      </Header>
      <main className={`wrap main ${styles.main}`}>
        <Outlet />
      </main>
    </>
  )
}

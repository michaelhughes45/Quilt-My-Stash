import { Link, Outlet } from 'react-router'
import { ThemeToggle } from '../ThemeToggle'
import styles from './PlaceholderLayout.module.css'

const PAGE_LINKS = [
  ['/', 'Welcome'],
  ['/signin', 'Sign in'],
  ['/stash', 'Stash'],
  ['/projects', 'Projects'],
  ['/shopping', 'Shopping'],
] as const

/** Temporary header and page frame until the app shell (spec 07) replaces it. */
export function PlaceholderLayout() {
  return (
    <>
      <header className={styles.header}>
        <div className={`wrap ${styles.headerInner}`}>
          <Link to="/" className={styles.brand}>
            Quilt My Stash
          </Link>
          <ThemeToggle />
        </div>
      </header>
      <main className={`wrap ${styles.main}`}>
        <Outlet />
        <nav aria-label="Pages">
          <ul className={styles.links}>
            {PAGE_LINKS.map(([to, label]) => (
              <li key={to}>
                <Link to={to}>{label}</Link>
              </li>
            ))}
          </ul>
        </nav>
      </main>
    </>
  )
}

import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { SpoolIcon } from '../icons'
import styles from './Header.module.css'

interface HeaderProps {
  /** Where the app name goes: the stash when signed in, Welcome when not. */
  homeTo: string
  /** Top tabs (wide screens only); sits between the name and the buttons. */
  nav?: ReactNode
  /** Buttons on the right: theme toggle, Menu or Sign in. */
  children: ReactNode
}

/** Prototype `header.top`: app name, optional tabs, buttons. Sticky under the phone's status bar. */
export function Header({ homeTo, nav, children }: HeaderProps) {
  return (
    <header className={styles.header}>
      <div className={`wrap ${styles.inner}`}>
        <Link to={homeTo} className={styles.brand}>
          <SpoolIcon />
          <span>Quilt My Stash</span>
        </Link>
        {nav}
        {children}
      </div>
    </header>
  )
}

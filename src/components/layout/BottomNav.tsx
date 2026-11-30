import { NavLink } from 'react-router'
import { NAV_ITEMS } from './navItems'
import styles from './BottomNav.module.css'

/** Stash · Projects · Shopping along the bottom on phones (hidden at ≥900px, where TopTabs take over). */
export function BottomNav() {
  return (
    <nav className={styles.bottom} aria-label="Main">
      {NAV_ITEMS.map(({ to, label, Icon }) => (
        <NavLink key={to} to={to} className={styles.item}>
          <Icon />
          <span>{label}</span>
        </NavLink>
      ))}
    </nav>
  )
}

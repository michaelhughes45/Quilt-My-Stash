import { NavLink } from 'react-router'
import { NAV_ITEMS } from './navItems'
import styles from './TopTabs.module.css'

/** Stash · Projects · Shopping in the header at ≥900px, a rust line under the current one. */
export function TopTabs() {
  return (
    <nav className={styles.tabs} aria-label="Main">
      {NAV_ITEMS.map(({ to, label, Icon }) => (
        // NavLink sets aria-current="page", also on pages inside it (/stash/new is under Stash).
        <NavLink key={to} to={to} className={styles.tab}>
          <Icon />
          <span>{label}</span>
        </NavLink>
      ))}
    </nav>
  )
}

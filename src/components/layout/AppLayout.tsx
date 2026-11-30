import { Outlet } from 'react-router'
import { ThemeToggle } from '../ThemeToggle'
import { AppMenu } from './AppMenu'
import { BottomNav } from './BottomNav'
import { Header } from './Header'
import { TopTabs } from './TopTabs'
import styles from './AppLayout.module.css'

/** Every signed-in page: header with tabs (wide) or bottom nav (phones), and the page in between. */
export function AppLayout() {
  return (
    <>
      <Header homeTo="/stash" nav={<TopTabs />}>
        <ThemeToggle />
        <AppMenu />
      </Header>
      <main className={`wrap main ${styles.main}`}>
        <Outlet />
      </main>
      <BottomNav />
    </>
  )
}

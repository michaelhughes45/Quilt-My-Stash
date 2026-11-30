import type { ComponentType } from 'react'
import { ProjectsIcon, ShoppingIcon, StashIcon } from '../icons'

export interface NavItem {
  to: string
  label: string
  Icon: ComponentType
}

/** The three main pages, shared by the phone bottom nav and the wide-screen top tabs. */
export const NAV_ITEMS: readonly NavItem[] = [
  { to: '/stash', label: 'Stash', Icon: StashIcon },
  { to: '/projects', label: 'Projects', Icon: ProjectsIcon },
  { to: '/shopping', label: 'Shopping', Icon: ShoppingIcon },
]

import type { ReactNode } from 'react'
import { PageHeading } from './PageHeading'

interface PlaceholderPageProps {
  title: string
  actions?: ReactNode
  children?: ReactNode
}

/** Stand-in for a page that hasn't been built yet. Replaced screen by screen in later specs. */
export function PlaceholderPage({ title, actions, children }: PlaceholderPageProps) {
  return (
    <>
      <PageHeading title={title} actions={actions} />
      <div className="empty">{children ?? <p className="muted">This page is coming soon.</p>}</div>
    </>
  )
}

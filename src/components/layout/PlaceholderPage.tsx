interface PlaceholderPageProps {
  title: string
}

/** Stand-in for a page that hasn't been built yet. Replaced screen by screen in later specs. */
export function PlaceholderPage({ title }: PlaceholderPageProps) {
  return (
    <section>
      <h1>{title}</h1>
      <p className="muted">This page is coming soon.</p>
    </section>
  )
}

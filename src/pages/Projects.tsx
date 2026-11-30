import { Link } from 'react-router'
import { PlaceholderPage } from '../components/layout/PlaceholderPage'

export default function Projects() {
  return (
    <PlaceholderPage
      title="Projects"
      actions={
        <Link to="/projects/new" className="btn primary">
          New project
        </Link>
      }
    >
      <h2>Your quilts will go here</h2>
      <p className="muted">Planned, in progress and finished projects, coming soon.</p>
    </PlaceholderPage>
  )
}

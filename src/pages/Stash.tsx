import { Link } from 'react-router'
import { PlaceholderPage } from '../components/layout/PlaceholderPage'

export default function Stash() {
  return (
    <PlaceholderPage
      title="Stash"
      actions={
        <Link to="/stash/new" className="btn primary">
          Add fabric
        </Link>
      }
    >
      <h2>Your fabric will go here</h2>
      <p className="muted">Every precut and every piece of yardage you own, coming soon.</p>
    </PlaceholderPage>
  )
}

import { Link } from 'react-router'
import { PlaceholderPage } from '../components/layout/PlaceholderPage'

export default function NotFound() {
  return (
    <PlaceholderPage title="Page not found">
      <p className="muted">That page isn't here.</p>
      <Link to="/stash" className="btn">
        Go to my stash
      </Link>
    </PlaceholderPage>
  )
}

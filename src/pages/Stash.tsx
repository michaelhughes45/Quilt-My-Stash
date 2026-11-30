import { useState } from 'react'
import { useNavigate } from 'react-router'
import { PlaceholderPage } from '../components/layout/PlaceholderPage'
import { signOut, useSession } from '../lib/authClient'

export default function Stash() {
  const { data } = useSession()
  const navigate = useNavigate()
  const [busy, setBusy] = useState(false)

  // Temporary until the app shell's menu (spec 07).
  async function onSignOut() {
    setBusy(true)
    await signOut()
    navigate('/signin', { replace: true })
  }

  return (
    <>
      <PlaceholderPage title="My stash" />
      {data && <p>Signed in as {data.user.name}.</p>}
      <button type="button" className="btn" onClick={onSignOut} disabled={busy}>
        Sign out
      </button>
    </>
  )
}

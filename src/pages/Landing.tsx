import { HeroCard } from '../components/landing/HeroCard'
import { InstallTip } from '../components/landing/InstallTip'
import { PeekNotes } from '../components/landing/PeekNotes'
import { PeekProject } from '../components/landing/PeekProject'
import { PeekShopping } from '../components/landing/PeekShopping'
import { PeekStash } from '../components/landing/PeekStash'
import styles from './Landing.module.css'

/** The public Welcome page (prototype `pageLanding`). Signed-in visitors never see it: `RedirectIfSignedIn` sends them to /stash. */
export default function Landing() {
  return (
    <>
      <HeroCard />
      <section className={styles.inside} aria-labelledby="look-inside">
        <h2 id="look-inside" className={styles.heading}>
          A look inside
        </h2>
        <div className={styles.peek}>
          <PeekStash />
          <PeekProject />
          <PeekShopping />
          <PeekNotes />
        </div>
      </section>
      <InstallTip />
    </>
  )
}

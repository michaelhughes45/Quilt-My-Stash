import { Link } from 'react-router'
import { Bunting } from './Bunting'
import styles from './HeroCard.module.css'

/** The big Welcome card: bunting, the title with a rust stitch sewn in under it, and the two buttons. */
export function HeroCard() {
  return (
    <section className={styles.hero}>
      <Bunting />
      <h1 className={styles.title}>
        <span>
          Quilt My Stash
          <svg viewBox="0 0 300 14" preserveAspectRatio="none" aria-hidden="true" focusable="false">
            <path d="M3 9 C 70 3, 140 13, 210 6 S 290 7, 297 5" />
          </svg>
        </span>
      </h1>
      <p className={styles.lede}>Your fabric, the quilts you're working on, and a list of what to pick up next time you're at the shop.</p>
      <div className={styles.buttons}>
        <Link to="/signin" className="btn primary">
          Sign in
        </Link>
        <Link to="/signup" className="btn">
          Create account
        </Link>
      </div>
      <ul className={styles.tags}>
        <li>
          Precuts <b>&amp;</b> yardage
        </li>
        <li>
          Fractions like <b>1 ¾ yd</b>
        </li>
        <li>Works on your phone</li>
      </ul>
    </section>
  )
}

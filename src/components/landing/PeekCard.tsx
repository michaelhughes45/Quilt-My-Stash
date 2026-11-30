import { useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import styles from './PeekCard.module.css'

interface PeekCardProps {
  title: string
  /** The picture area (170px high, the same on all four cards). */
  picture: ReactNode
  children: ReactNode
}

/** `still`: no fade (reduced motion, or no IntersectionObserver). `waiting`: hidden until it scrolls in. */
type Reveal = 'still' | 'waiting' | 'seen'

/**
 * Fades the card up the first time it scrolls into view. Set up before the first paint, so a card
 * never shows and then disappears. Nothing hides with reduced motion.
 */
function useRevealOnScroll() {
  const ref = useRef<HTMLElement>(null)
  const [reveal, setReveal] = useState<Reveal>('still')

  useLayoutEffect(() => {
    const el = ref.current
    if (!el || typeof IntersectionObserver === 'undefined' || !matchMedia('(prefers-reduced-motion: no-preference)').matches) return
    setReveal('waiting')
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setReveal('seen')
          io.disconnect()
        }
      },
      { threshold: 0.2 },
    )
    io.observe(el)
    return () => io.disconnect()
  }, [])

  return { ref, reveal }
}

/** One "A look inside" card: stitched outline, picture, one-line heading and up to three lines of text. */
export function PeekCard({ title, picture, children }: PeekCardProps) {
  const { ref, reveal } = useRevealOnScroll()
  return (
    <article ref={ref} className={styles.card} data-reveal={reveal}>
      <div className={styles.picture}>{picture}</div>
      <h3>{title}</h3>
      <p className={styles.text}>{children}</p>
    </article>
  )
}

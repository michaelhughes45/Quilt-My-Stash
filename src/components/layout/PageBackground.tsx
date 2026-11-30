import { useEffect } from 'react'
import { useLocation } from 'react-router'
import { photoFor } from '../../lib/pagePhotos'
import styles from './PageBackground.module.css'

/**
 * Mom's quilt photo behind every page, at full strength (never faded or dimmed). The `has-photo`
 * class on <body> puts loose text on solid panels so it stays readable over the quilt.
 */
export function PageBackground() {
  const { pathname } = useLocation()

  useEffect(() => {
    document.body.classList.add('has-photo')
    return () => document.body.classList.remove('has-photo')
  }, [])

  return <div className={styles.photo} style={{ backgroundImage: `url("${photoFor(pathname)}")` }} aria-hidden="true" />
}

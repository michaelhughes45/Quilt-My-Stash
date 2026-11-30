/**
 * Which of Mom's quilt photos sits behind each page (from the prototype's `PAGE_PHOTOS` / `photoFor`).
 * Navy flowers: Welcome, sign-in and the other account pages, Projects and project pages.
 * Triangles: Stash, the fabric form and Shopping.
 */

export const PAGE_PHOTOS = {
  flowers: '/images/quilt-flowers-navy.jpg',
  triangles: '/images/quilt-triangles.jpg',
} as const

export type PagePhoto = (typeof PAGE_PHOTOS)[keyof typeof PAGE_PHOTOS]

function isUnder(pathname: string, base: string): boolean {
  return pathname === base || pathname.startsWith(`${base}/`)
}

/** The photo for a route's pathname. Anything not listed (account pages, 404) gets the navy flowers. */
export function photoFor(pathname: string): PagePhoto {
  const path = pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname
  if (isUnder(path, '/stash') || isUnder(path, '/shopping')) return PAGE_PHOTOS.triangles
  return PAGE_PHOTOS.flowers
}

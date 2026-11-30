/** Which "put it on your home screen" steps to show: the phone's own, or both on a computer. */
export type InstallPlatform = 'android' | 'iphone' | 'both'

/**
 * Guesses the phone from the browser. iPads report a Mac user agent, so a "Mac" with a touch screen
 * counts as an iPhone/iPad (both use Safari's Share, then Add to Home Screen).
 */
export function installPlatform(userAgent: string, maxTouchPoints = 0): InstallPlatform {
  if (/android/i.test(userAgent)) return 'android'
  if (/iphone|ipad|ipod/i.test(userAgent)) return 'iphone'
  if (/macintosh/i.test(userAgent) && maxTouchPoints > 1) return 'iphone'
  return 'both'
}

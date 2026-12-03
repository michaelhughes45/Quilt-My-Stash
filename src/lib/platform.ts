/** Which "put it on your home screen" steps to show: the phone's own, or both on a computer. */
export type InstallPlatform = 'android' | 'iphone' | 'both'

/** What the checks read from the browser; passed in so they can be tested without one. */
export interface Device {
  userAgent: string
  maxTouchPoints?: number
}

export function isAndroid({ userAgent }: Device): boolean {
  return /android/i.test(userAgent)
}

/**
 * iPhone, iPad or iPod (all install through Safari's Share, then Add to Home Screen). iPads report a
 * Mac user agent, so a "Mac" with a touch screen counts too.
 */
export function isIos({ userAgent, maxTouchPoints = 0 }: Device): boolean {
  if (isAndroid({ userAgent })) return false
  if (/iphone|ipad|ipod/i.test(userAgent)) return true
  return /macintosh/i.test(userAgent) && maxTouchPoints > 1
}

export function installPlatform(device: Device): InstallPlatform {
  if (isAndroid(device)) return 'android'
  if (isIos(device)) return 'iphone'
  return 'both'
}

/** What `isStandalone` reads: the display mode, and Safari's own flag on iPhone. */
export interface DisplayInfo {
  standaloneMedia: boolean
  navigatorStandalone?: boolean
}

/** True when the app was opened from the home screen (installed), not in a browser tab. */
export function isStandalone({ standaloneMedia, navigatorStandalone }: DisplayInfo): boolean {
  return standaloneMedia || navigatorStandalone === true
}

/** This browser, for the checks above. */
export function thisDevice(): Device {
  return { userAgent: navigator.userAgent, maxTouchPoints: navigator.maxTouchPoints }
}

/** This browser's display mode, for `isStandalone`. */
export function thisDisplay(): DisplayInfo {
  const nav = navigator as Navigator & { standalone?: boolean }
  return { standaloneMedia: matchMedia('(display-mode: standalone)').matches, navigatorStandalone: nav.standalone }
}

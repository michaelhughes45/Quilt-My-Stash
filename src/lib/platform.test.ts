import { describe, expect, it } from 'vitest'
import { installPlatform, isAndroid, isIos, isStandalone } from './platform'

const ANDROID = 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36'
const IPHONE =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1'
const IPAD_OLD = 'Mozilla/5.0 (iPad; CPU OS 12_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/12.1 Mobile/15E148 Safari/604.1'
const MAC_OR_IPAD = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Safari/605.1.15'
const WINDOWS = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36'
const WINDOWS_TOUCH = { userAgent: WINDOWS, maxTouchPoints: 10 }

describe('isAndroid', () => {
  it('finds Android phones', () => expect(isAndroid({ userAgent: ANDROID })).toBe(true))
  it('is false for an iPhone and a computer', () => {
    expect(isAndroid({ userAgent: IPHONE })).toBe(false)
    expect(isAndroid({ userAgent: WINDOWS })).toBe(false)
  })
})

describe('isIos', () => {
  it('finds iPhones and older iPads', () => {
    expect(isIos({ userAgent: IPHONE, maxTouchPoints: 5 })).toBe(true)
    expect(isIos({ userAgent: IPAD_OLD, maxTouchPoints: 5 })).toBe(true)
  })
  it('finds an iPad that says it is a Mac, by its touch screen', () => expect(isIos({ userAgent: MAC_OR_IPAD, maxTouchPoints: 5 })).toBe(true))
  it('is false for a real Mac', () => expect(isIos({ userAgent: MAC_OR_IPAD, maxTouchPoints: 0 })).toBe(false))
  it('is false for a touch-screen Windows computer and Android', () => {
    expect(isIos(WINDOWS_TOUCH)).toBe(false)
    expect(isIos({ userAgent: ANDROID, maxTouchPoints: 5 })).toBe(false)
  })
})

describe('installPlatform', () => {
  it('finds Android phones', () => expect(installPlatform({ userAgent: ANDROID, maxTouchPoints: 5 })).toBe('android'))
  it('finds iPhones', () => expect(installPlatform({ userAgent: IPHONE, maxTouchPoints: 5 })).toBe('iphone'))
  it('treats an iPad that says it is a Mac as an iPhone', () => expect(installPlatform({ userAgent: MAC_OR_IPAD, maxTouchPoints: 5 })).toBe('iphone'))
  it('shows both on a real Mac', () => expect(installPlatform({ userAgent: MAC_OR_IPAD, maxTouchPoints: 0 })).toBe('both'))
  it('shows both on a Windows computer', () => expect(installPlatform({ userAgent: WINDOWS })).toBe('both'))
  it('shows both when the browser says nothing', () => expect(installPlatform({ userAgent: '' })).toBe('both'))
})

describe('isStandalone', () => {
  it('is true in standalone display mode', () => expect(isStandalone({ standaloneMedia: true })).toBe(true))
  it("is true from Safari's home-screen flag", () => expect(isStandalone({ standaloneMedia: false, navigatorStandalone: true })).toBe(true))
  it('is false in a browser tab', () => {
    expect(isStandalone({ standaloneMedia: false })).toBe(false)
    expect(isStandalone({ standaloneMedia: false, navigatorStandalone: false })).toBe(false)
  })
})

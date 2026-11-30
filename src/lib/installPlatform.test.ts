import { describe, expect, it } from 'vitest'
import { installPlatform } from './installPlatform'

const ANDROID = 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36'
const IPHONE =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1'
const MAC_OR_IPAD = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Safari/605.1.15'
const WINDOWS = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36'

describe('installPlatform', () => {
  it('finds Android phones', () => expect(installPlatform(ANDROID, 5)).toBe('android'))
  it('finds iPhones', () => expect(installPlatform(IPHONE, 5)).toBe('iphone'))
  it('treats an iPad that says it is a Mac as an iPhone', () => expect(installPlatform(MAC_OR_IPAD, 5)).toBe('iphone'))
  it('shows both on a real Mac', () => expect(installPlatform(MAC_OR_IPAD, 0)).toBe('both'))
  it('shows both on a Windows computer', () => expect(installPlatform(WINDOWS)).toBe('both'))
  it('shows both when the browser says nothing', () => expect(installPlatform('')).toBe('both'))
})

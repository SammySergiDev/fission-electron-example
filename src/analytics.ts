import type { Analytics } from './types.js'

declare global {
  interface Window {
    analytics: Analytics
  }
}

export const analytics = window.analytics

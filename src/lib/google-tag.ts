/**
 * The owner's Google tag (Google Ads / Analytics setup, 2026-11-30), loaded on
 * every page in Google's "advanced consent mode" (owner's decision): the tag
 * itself is always in the document so Google can detect it, but every consent
 * signal starts as "denied", so it sets no cookies and sends only cookieless
 * pings until the visitor accepts the banner. A returning visitor who already
 * accepted gets analytics_storage granted before the tag runs.
 *
 * It configures itself on load: today its only destination is the GA4
 * property GOOGLE_TAG_GA_DESTINATION; Google Ads destinations are attached to
 * it in Google's UI, not here. Advertising signals stay denied even after
 * "Accept" because the banner asks for analytics only.
 */
export const GOOGLE_TAG_ID = 'GTM-59NK6TL2'
export const GOOGLE_TAG_GA_DESTINATION = 'G-SFSPMLSET7'
export const GOOGLE_TAG_SRC = `https://www.googletagmanager.com/gtm.js?id=${GOOGLE_TAG_ID}`

/** Must run before GOOGLE_TAG_SRC. Reads the stored choice (see consent.ts). */
export const GOOGLE_TAG_INIT_SCRIPT = `window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}(function(){var g=false;try{g=localStorage.getItem('starthn-consent')==='granted'}catch(e){}gtag('consent','default',{ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied',analytics_storage:g?'granted':'denied'});gtag('js',new Date())})()`

type Gtag = (...args: Array<unknown>) => void

/** Tell every Google tag on the page whether analytics storage is allowed. */
export function updateGoogleConsent(granted: boolean): void {
  if (typeof window === 'undefined') return
  const gtag = (window as unknown as { gtag?: Gtag }).gtag
  gtag?.('consent', 'update', {
    analytics_storage: granted ? 'granted' : 'denied',
    ad_storage: 'denied',
    ad_user_data: 'denied',
    ad_personalization: 'denied',
  })
}

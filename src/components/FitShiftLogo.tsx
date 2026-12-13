import type { Lang } from '../model'

// The mark is an F whose middle bar turns into a forward arrow, with one amber
// dot for the meal itself. It has to read at 24px in a browser tab and at 96px
// on a slide, so it is built from four shapes and no fine detail.
export function FitShiftMark({ size = 38 }: { size?: number }) {
  return <svg width={size} height={size} viewBox="0 0 40 40" fill="none" aria-hidden="true" focusable="false">
    <defs>
      <linearGradient id="fs-tile" x1="4" y1="2" x2="36" y2="38" gradientUnits="userSpaceOnUse">
        <stop stopColor="#0A6B51" />
        <stop offset="1" stopColor="#043A2C" />
      </linearGradient>
    </defs>
    <rect width="40" height="40" rx="11.5" fill="url(#fs-tile)" />
    <rect x=".75" y=".75" width="38.5" height="38.5" rx="10.75" fill="none" stroke="#FFFFFF" strokeOpacity=".16" />
    <rect x="10.4" y="10" width="4.7" height="20" rx="2.35" fill="#F7FCFA" />
    <rect x="10.4" y="10" width="15.4" height="4.7" rx="2.35" fill="#F7FCFA" />
    <rect x="10.4" y="17.65" width="9.6" height="4.7" rx="2.35" fill="#F7FCFA" />
    <path d="M22.2 16.5 27.1 20l-4.9 3.5" stroke="#7BF0BC" strokeWidth="2.7" strokeLinecap="round" strokeLinejoin="round" />
    <circle cx="29.6" cy="12.3" r="2.2" fill="#FFC15A" />
  </svg>
}

export default function FitShiftLogo({ lang = 'en' }: { lang?: Lang }) {
  return <a className="wordmark" href="#demo" aria-label={lang === 'ar' ? 'فت شفت' : 'FitShift'} dir={lang === 'ar' ? 'rtl' : 'ltr'}>
    <FitShiftMark />
    {lang === 'ar'
      ? <span className="wordmark-ar" lang="ar">فت<span>شفت</span></span>
      : <span className="wordmark-en">Fit<span>Shift</span></span>}
  </a>
}

import type { Lang } from '../model'

// FitShift mark: a plate seen at an angle with a forward shift on it.
// Two shapes on a warm tile, so it holds from 16px in a tab to a slide.
export function FitShiftMark({ size = 38 }: { size?: number }) {
  return <svg width={size} height={size} viewBox="0 0 100 100" fill="none" aria-hidden="true" focusable="false">
    <defs>
      <linearGradient id="fs-tile" x1="12" y1="6" x2="88" y2="96" gradientUnits="userSpaceOnUse">
        <stop stopColor="#FF7A1A" />
        <stop offset="1" stopColor="#EE4E00" />
      </linearGradient>
    </defs>
    <rect width="100" height="100" rx="25" fill="url(#fs-tile)" />
    <ellipse cx="50" cy="49" rx="26" ry="20.5" fill="#FFFFFF" />
    <path d="M42 39.5 55.5 49 42 58.5" stroke="url(#fs-tile)" strokeWidth="9.5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M32 76h36" stroke="#FFFFFF" strokeOpacity=".55" strokeWidth="5" strokeLinecap="round" />
  </svg>
}

export default function FitShiftLogo({ lang = 'en' }: { lang?: Lang }) {
  return <a className="wordmark" href="#demo" aria-label={lang === 'ar' ? 'فت شفت' : 'FitShift'} dir={lang === 'ar' ? 'rtl' : 'ltr'}>
    <FitShiftMark />
    {lang === 'ar'
      ? <span className="wordmark-ar" lang="ar">فت<span>شفت</span></span>
      : <span className="wordmark-en">fit<span>shift</span></span>}
  </a>
}

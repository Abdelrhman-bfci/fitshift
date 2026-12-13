import type { Lang } from '../model'

// FitShift symbol: a plate with a bite taken out of it, drawn as one path.
// A disc of radius 40 with a shallow scoop out of the top right - 40 per cent of
// the radius deep, opening turned to -30 degrees, entry corners filleted - so it
// reads as a bitten plate and not as a mouth, from 440 px down to 16 px.
const MARK = 'M85.995 45.365A40.0 40.0 0 1 1 60.583 8.753A3.0 3.0 0 0 1 62.387 12.323A24.0 24.0 0 0 0 83.281 42.427A3.0 3.0 0 0 1 85.995 45.365Z'

export function FitShiftMark({ size = 30 }: { size?: number }) {
  return <svg width={size} height={size} viewBox="0 0 92 92" aria-hidden="true" focusable="false">
    <path d={MARK} fill="#6D4AFF" />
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

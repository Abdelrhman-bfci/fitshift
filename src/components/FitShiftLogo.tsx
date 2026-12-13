import type { Lang } from '../model'

// FitShift symbol: one lowercase f, drawn as a single continuous stroke.
// It is the whole mark, so it has to carry the brand at 16px and on a slide.
export function FitShiftMark({ size = 30 }: { size?: number }) {
  return <svg width={size} height={size} viewBox="0 0 100 100" fill="none" aria-hidden="true" focusable="false">
    <path d="M42 88V44a20 20 0 0 1 20-20h4" stroke="#FF9A0A" strokeWidth="16" fill="none" strokeLinecap="round" />
    <path d="M24 52h38" stroke="#FF9A0A" strokeWidth="16" strokeLinecap="round" />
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

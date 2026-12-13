export function FitShiftMark({ size = 37 }: { size?: number }) {
  return <svg width={size} height={size} viewBox="0 0 40 40" fill="none" aria-hidden="true">
    <rect width="40" height="40" rx="12" fill="#075E49"/>
    <rect x="1" y="1" width="38" height="38" rx="11" stroke="#ffffff" strokeOpacity=".16"/>
    <path d="M11 11v6a4.5 4.5 0 0 0 9 0v-6m-4.5 0v19" stroke="#F8FAFC" strokeWidth="2.4" strokeLinecap="round"/>
    <path d="M21 23h9m-4-4 4 4-4 4" stroke="#76F1BC" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>
    <path d="M24 15c0-4 3-6 7-6-.5 3.7-3 6-7 6Z" fill="#FFC15A"/>
  </svg>
}
export default function FitShiftLogo() {
  return <a className="wordmark" href="#demo" aria-label="FitShift" dir="ltr"><FitShiftMark/><span>Fit<span>Shift</span></span></a>
}

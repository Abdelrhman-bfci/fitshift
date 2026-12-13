import FitShiftLogo from './FitShiftLogo'
import type { Translate } from '../model'

export default function Footer({ t }: { t: Translate }) {
  return <footer className="footer"><div className="shell"><FitShiftLogo/><span>{t('Frontend prototype for TIEC Start IT · Egypt', 'نموذج أولي لـ TIEC Start IT · مصر')}</span><a href="#demo">{t('Back to top', 'العودة للأعلى')}</a></div></footer>
}

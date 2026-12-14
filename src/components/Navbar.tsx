import { useEffect, useState } from 'react'
import { Menu, X } from 'lucide-react'
import FitShiftLogo from './FitShiftLogo'
import type { Lang, Translate } from '../model'

export default function Navbar({ lang, setLang, t }: { lang: Lang; setLang: (lang: Lang) => void; t: Translate }) {
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(location.hash.slice(1) || (location.pathname.startsWith('/join/') ? 'portal' : 'demo'))
  useEffect(() => {
    const syncHash = () => setActive(location.hash.slice(1) || 'demo')
    window.addEventListener('hashchange', syncHash)
    return () => window.removeEventListener('hashchange', syncHash)
  }, [])
  const links = [
    ['demo', t('4-Min Demo', 'عرض ٤ دقائق')], ['how', t('How it works', 'إزاي بيشتغل')], ['portal', t('Interactive Portal & App', 'البوابة والتطبيق')],
    ['business', t('Business Model', 'نموذج الأعمال')], ['pitch', t('Pitch Deck', 'العرض التقديمي')],
  ]
  return <header className="topbar"><div className="shell header-inner">
    <div className="brand" onClick={() => setActive('demo')}><FitShiftLogo lang={lang}/>
      <span className="brand-tag">{t('Healthy meals for your team, deducted from payroll.', 'وجبات صحية لفريقك، والخصم من الراتب')}</span>
    </div>
    <nav className={open ? 'navlinks open' : 'navlinks'} aria-label={t('Main navigation', 'التنقل الرئيسي')}>
      {links.map(([id, label]) => <a key={id} href={'#' + id} aria-current={active === id ? 'location' : undefined} className={active === id ? 'current' : ''} onClick={() => { setActive(id); setOpen(false) }}>{label}</a>)}
    </nav>
    <div className="header-actions"><div className="language" dir="ltr" aria-label="Language">
      <button type="button" aria-pressed={lang === 'en'} onClick={() => setLang('en')}>EN</button>
      <button type="button" aria-pressed={lang === 'ar'} onClick={() => setLang('ar')} lang="ar">عربي</button>
    </div><button type="button" className="mobile-nav icon-button" aria-label={t('Toggle menu', 'فتح القائمة')} aria-expanded={open} onClick={() => setOpen(!open)}>{open ? <X/> : <Menu/>}</button></div>
  </div></header>
}

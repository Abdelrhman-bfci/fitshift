import { useEffect, useState } from 'react'
import { Menu, X } from 'lucide-react'
import FitShiftLogo from './FitShiftLogo'
import type { Lang, Translate } from '../model'

export default function Navbar({ lang, setLang, t }: { lang: Lang; setLang: (lang: Lang) => void; t: Translate }) {
  const [open, setOpen] = useState(false)
  const onDemo = location.pathname === '/demo'
  const [active, setActive] = useState(onDemo ? '/demo' : (location.hash.slice(1) || 'demo'))
  useEffect(() => {
    const syncHash = () => { if (location.pathname !== '/demo') setActive(location.hash.slice(1) || 'demo') }
    window.addEventListener('hashchange', syncHash)
    return () => window.removeEventListener('hashchange', syncHash)
  }, [])
  /* The demo has its own page, so its link is a real URL. The section links
     point back at the landing page so they work from every route. */
  const links: [string, string][] = [
    ['demo', t('4-Min Demo', 'عرض دقيقتين')], ['how', t('How it works', 'إزاي بيشتغل')],
    ['/demo', t('Interactive demo', 'الديمو التفاعلي')],
    ['business', t('Business Model', 'نموذج الأعمال')], ['pitch', t('Pitch Deck', 'العرض التقديمي')],
  ]
  return <header className="topbar"><div className="shell header-inner">
    <a className="brand" href="/" onClick={() => setActive('demo')}><FitShiftLogo lang={lang}/>
      <span className="brand-tag">{t('Smart corporate batch delivery.', 'توصيل ذكي لوجبات الشركات')}</span>
    </a>
    <nav className={open ? 'navlinks open' : 'navlinks'} aria-label={t('Main navigation', 'التنقل الرئيسي')}>
      {links.map(([id, label]) => <a key={id} href={id === '/demo' ? '/demo' : '/#' + id} aria-current={active === id ? 'location' : undefined} className={active === id ? 'current' : ''} onClick={() => { setActive(id); setOpen(false) }}>{label}</a>)}
    </nav>
    <div className="header-actions"><div className="language" dir="ltr" aria-label="Language">
      <button type="button" aria-pressed={lang === 'en'} onClick={() => setLang('en')}>EN</button>
      <button type="button" aria-pressed={lang === 'ar'} onClick={() => setLang('ar')} lang="ar">عربي</button>
    </div><button type="button" className="mobile-nav icon-button" aria-label={t('Toggle menu', 'فتح القائمة')} aria-expanded={open} onClick={() => setOpen(!open)}>{open ? <X/> : <Menu/>}</button></div>
  </div></header>
}

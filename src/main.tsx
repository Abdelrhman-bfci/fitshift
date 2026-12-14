import { StrictMode, useEffect } from 'react'
import { createRoot } from 'react-dom/client'
import Navbar from './components/Navbar'
import HeroVideoShowcase from './components/HeroVideoShowcase'
import ProcessStrip from './components/ProcessStrip'
import InteractivePortalAndApp from './components/InteractivePortalAndApp'
import BusinessModelDiagram from './components/BusinessModelDiagram'
import PitchDeckViewer from './components/PitchDeckViewer'
import Footer from './components/Footer'
import { useStored } from './model'
import type { Lang, Translate } from './model'
import './style.css'

/* Two real pages sit behind their own URLs: /login opens the HR portal on its
   sign-in, /join/<code> opens the employee app on the invitation. Both render
   the portal section alone, without the marketing page around it.          */
function routeOf(): 'hr' | 'employee' | null {
  if (/^\/login\/?$/.test(location.pathname)) return 'hr'
  if (/^\/join\/[A-Za-z0-9-]+\/?$/.test(location.pathname)) return 'employee'
  return null
}

function App() {
  const [lang, setLang] = useStored<Lang>('language', 'en')
  const t: Translate = (en, ar) => lang === 'ar' ? ar : en
  const focus = routeOf()
  useEffect(() => {
    document.documentElement.lang = lang
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr'
  }, [lang])

  return <>
    <a className="skip-link" href="#main">{t('Skip to content', 'انتقل إلى المحتوى')}</a>
    <Navbar lang={lang} setLang={setLang} t={t}/>
    <main id="main">
      {!focus && <HeroVideoShowcase t={t} lang={lang}/>}
      {!focus && <ProcessStrip t={t}/>}
      <InteractivePortalAndApp lang={lang} t={t} focus={focus}/>
      {!focus && <BusinessModelDiagram t={t}/>}
      {!focus && <PitchDeckViewer t={t}/>}
    </main>
    <Footer t={t}/>
  </>
}

createRoot(document.getElementById('root')!).render(<StrictMode><App/></StrictMode>)

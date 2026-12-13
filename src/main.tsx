import { StrictMode, useEffect } from 'react'
import { createRoot } from 'react-dom/client'
import Navbar from './components/Navbar'
import HeroVideoShowcase from './components/HeroVideoShowcase'
import ProcessStrip from './components/ProcessStrip'
import InteractivePortalAndApp from './components/InteractivePortalAndApp'
import BusinessModelDiagram from './components/BusinessModelDiagram'
import PitchDeckViewer from './components/PitchDeckViewer'
import TiecReadinessSection from './components/TiecReadinessSection'
import Footer from './components/Footer'
import { useStored } from './model'
import type { Lang, Translate } from './model'
import './style.css'

function App() {
  const [lang, setLang] = useStored<Lang>('language', 'en')
  const t: Translate = (en, ar) => lang === 'ar' ? ar : en
  useEffect(() => {
    document.documentElement.lang = lang
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr'
  }, [lang])

  return <>
    <a className="skip-link" href="#main">{t('Skip to content', 'انتقل إلى المحتوى')}</a>
    <Navbar lang={lang} setLang={setLang} t={t}/>
    <main id="main">
      <HeroVideoShowcase t={t} lang={lang}/>
      <ProcessStrip t={t}/>
      <InteractivePortalAndApp lang={lang} t={t}/>
      <BusinessModelDiagram t={t}/>
      <PitchDeckViewer t={t}/>
      <TiecReadinessSection t={t}/>
    </main>
    <Footer t={t}/>
  </>
}

createRoot(document.getElementById('root')!).render(<StrictMode><App/></StrictMode>)

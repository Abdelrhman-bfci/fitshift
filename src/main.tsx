import { StrictMode, useEffect } from 'react'
import { createRoot } from 'react-dom/client'
import Navbar from './components/Navbar'
import HeroVideoShowcase from './components/HeroVideoShowcase'
import ProcessStrip from './components/ProcessStrip'
import InteractivePortalAndApp from './components/InteractivePortalAndApp'
import DemoTeaser from './components/DemoTeaser'
import BusinessModelDiagram from './components/BusinessModelDiagram'
import PitchDeckViewer from './components/PitchDeckViewer'
import Footer from './components/Footer'
import { useStored } from './model'
import type { Lang, Translate } from './model'
import './style.css'

/* Real pages behind their own URLs: /demo holds the whole interactive build,
   /login opens the HR portal on its sign-in, /join/<code> opens the employee
   app on the invitation. Each renders without the marketing page around it. */
function routeOf(): 'demo' | 'hr' | 'employee' | null {
  if (/^\/demo\/?$/.test(location.pathname)) return 'demo'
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
  useEffect(() => {
    const titles: Record<string, [string, string]> = {
      demo: ['FitShift · Interactive demo', 'فت شفت · الديمو التفاعلي'],
      hr: ['FitShift · Company HR sign-in', 'فت شفت · دخول الموارد البشرية'],
      employee: ['FitShift · Employee app', 'فت شفت · تطبيق الموظف'],
    }
    const entry = focus ? titles[focus] : ['FitShift · Smart corporate batch delivery', 'فت شفت · توصيل ذكي لوجبات الشركات']
    document.title = lang === 'ar' ? entry[1] : entry[0]
  }, [focus, lang])

  return <>
    <a className="skip-link" href="#main">{t('Skip to content', 'انتقل إلى المحتوى')}</a>
    <Navbar lang={lang} setLang={setLang} t={t}/>
    <main id="main">
      {!focus && <HeroVideoShowcase t={t} lang={lang}/>}
      {!focus && <ProcessStrip t={t}/>}
      {!focus && <DemoTeaser t={t}/>}
      {focus && <InteractivePortalAndApp lang={lang} t={t} focus={focus}/>}
      {!focus && <BusinessModelDiagram t={t}/>}
      {!focus && <PitchDeckViewer t={t}/>}
    </main>
    <Footer t={t}/>
  </>
}

createRoot(document.getElementById('root')!).render(<StrictMode><App/></StrictMode>)

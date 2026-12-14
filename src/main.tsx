import { StrictMode, useEffect } from 'react'
import { createRoot } from 'react-dom/client'
import Navbar from './components/Navbar'
import HeroVideoShowcase from './components/HeroVideoShowcase'
import ProcessStrip from './components/ProcessStrip'
import InteractivePortalAndApp from './components/InteractivePortalAndApp'
import BusinessModelDiagram from './components/BusinessModelDiagram'
import PitchDeckViewer from './components/PitchDeckViewer'
import Footer from './components/Footer'
import { ProductFooter, ProductHeader } from './components/ProductShell'
import { useStored } from './model'
import type { Lang, Translate } from './model'
import './style.css'

/* Every page behind its own URL.
   /demo      the whole interactive build, with its role tabs
   /login     the HR portal, opened on its sign-in
   /join/<c>  the employee app, opened on the invitation
   /portal    the product page: the same build with the demo furniture hidden */
type Route =
  | { kind: 'landing' }
  | { kind: 'demo' }
  | { kind: 'hr' }
  | { kind: 'employee' }
  | { kind: 'product'; role: 'hr' | 'employee' }

function routeOf(): Route {
  const path = location.pathname.replace(/\/+$/, '') || '/'
  if (path === '/demo') return { kind: 'demo' }
  if (path === '/login') return { kind: 'hr' }
  if (/^\/join\/[A-Za-z0-9-]+$/.test(path)) return { kind: 'employee' }
  if (path === '/portal') return { kind: 'product', role: 'hr' }
  if (/^\/portal\/join\/[A-Za-z0-9-]+$/.test(path)) return { kind: 'product', role: 'employee' }
  return { kind: 'landing' }
}

const TITLES: Record<string, [string, string]> = {
  landing: ['FitShift · Smart corporate batch delivery', 'فت شفت · توصيل ذكي لوجبات الشركات'],
  demo: ['FitShift · Interactive demo', 'فت شفت · الديمو التفاعلي'],
  hr: ['FitShift · Company HR sign-in', 'فت شفت · دخول الموارد البشرية'],
  employee: ['FitShift · Employee app', 'فت شفت · تطبيق الموظف'],
  'product-hr': ['FitShift · Sign in', 'فت شفت · تسجيل الدخول'],
  'product-employee': ['FitShift · Join your company plan', 'فت شفت · انضم إلى خطة شركتك'],
}

function App() {
  const [lang, setLang] = useStored<Lang>('language', 'en')
  const t: Translate = (en, ar) => lang === 'ar' ? ar : en
  const route = routeOf()
  const product = route.kind === 'product'
  const focus = route.kind === 'product' ? route.role : route.kind === 'landing' ? null : route.kind
  useEffect(() => {
    document.documentElement.lang = lang
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr'
  }, [lang])
  useEffect(() => {
    const key = route.kind === 'product' ? 'product-' + route.role : route.kind
    const entry = TITLES[key] ?? TITLES.landing
    document.title = lang === 'ar' ? entry[1] : entry[0]
  }, [route.kind, focus, lang])

  return <>
    <a className="skip-link" href="#main">{t('Skip to content', 'انتقل إلى المحتوى')}</a>
    <div className={product ? 'product-shell' : undefined}>
      {product ? <ProductHeader lang={lang} setLang={setLang}/> : <Navbar lang={lang} setLang={setLang} t={t}/>}
      <main id="main">
        {!focus && <HeroVideoShowcase t={t} lang={lang}/>}
        {!focus && <ProcessStrip t={t}/>}
        {(focus || !product) && <InteractivePortalAndApp lang={lang} t={t} focus={focus} product={product}/>}
        {!focus && <BusinessModelDiagram t={t}/>}
        {!focus && <PitchDeckViewer t={t}/>}
      </main>
      {product ? <ProductFooter lang={lang} t={t}/> : <Footer t={t}/>}
    </div>
  </>
}

createRoot(document.getElementById('root')!).render(<StrictMode><App/></StrictMode>)

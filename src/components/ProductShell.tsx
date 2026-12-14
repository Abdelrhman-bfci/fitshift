import { FitShiftMark } from './FitShiftLogo'
import type { Lang, Translate } from '../model'

/* The chrome of the product page: a slim bar with the brand and the language
   switch, and a quiet footer. None of the marketing navigation lives here. */
export function ProductHeader({ lang, setLang }: { lang: Lang; setLang: (lang: Lang) => void }) {
  return <header className="product-top"><div className="product-top-inner">
    <a className="product-brand" href="/portal"><FitShiftMark size={26}/><b>{lang === 'ar' ? 'فت شفت' : 'FitShift'}</b></a>
    <div className="language" dir="ltr" aria-label="Language">
      <button type="button" aria-pressed={lang === 'en'} onClick={() => setLang('en')}>EN</button>
      <button type="button" aria-pressed={lang === 'ar'} onClick={() => setLang('ar')} lang="ar">عربي</button>
    </div>
  </div></header>
}

export function ProductFooter({ t }: { lang?: Lang; t: Translate }) {
  return <footer className="product-foot">
    <FitShiftMark size={15}/>
    <span>{t('FitShift · Cairo', 'فت شفت · القاهرة')}</span>
    <span aria-hidden="true">·</span>
    <span>© 2026</span>
  </footer>
}

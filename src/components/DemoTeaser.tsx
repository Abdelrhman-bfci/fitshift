import { ArrowRight, Building2, ChefHat, Smartphone } from 'lucide-react'
import type { Translate } from '../model'

/* The landing keeps one short block that points at the standalone demo, so the
   interactive build lives in exactly one place and cannot drift. */
export default function DemoTeaser({ t }: { t: Translate }) {
  const roles = [
    [Building2, t('Company HR Portal', 'بوابة الشركة'), t('Sign in with the company account, set policy, invite employees', 'ادخل بحساب الشركة، اضبط السياسة، وابعت دعوات الموظفين')],
    [Smartphone, t('Employee App', 'تطبيق الموظف'), t('Register with the invitation, order, invoices and the AI nutrition mode', 'سجل بالدعوة، اطلب، شوف فواتيرك ووضع التغذية الذكية')],
    [ChefHat, t('Restaurant Portal', 'بوابة المطعم'), t('Menus, batch orders and kitchen status', 'القوائم والطلبات المجمّعة وحالة المطابخ')],
  ] as const
  return <section className="section portal-section" id="portal"><div className="shell">
    <div className="section-intro centered"><span className="eyebrow">{t('INTERACTIVE MVP', 'نموذج أولي تفاعلي')}</span>
      <h2>{t('One platform. Three perspectives.', 'منصة واحدة. ثلاث وجهات نظر.')}</h2>
      <p>{t('The working demo now has its own page: the HR portal behind a company sign-in, the employee app with invitation registration and the AI nutrition mode, and the restaurant portal, in one place.', 'العرض التجريبي بقى في صفحة لوحده: بوابة الموارد البشرية ورا تسجيل دخول الشركة، وتطبيق الموظف بتسجيل الدعوة ووضع التغذية الذكية، وبوابة المطعم، في مكان واحد.')}</p>
    </div>
    <div className="roles static" aria-label={t('What the demo covers', 'اللي بيغطيه العرض')}>
      {roles.map(([Icon, title, desc], i) => <div className="role-card" key={i}>
        <span className="role-icon"><Icon size={22}/></span>
        <span><strong>{title}</strong><small>{desc}</small></span>
      </div>)}
    </div>
    <div className="demo-cta">
      <a className="button primary" href="/demo">{t('Open the interactive demo', 'افتح الديمو التفاعلي')}<ArrowRight size={17}/></a>
      <span className="app-fine">{t('It opens on its own page. Sign in as the company HR or as an employee; the demo accounts are listed there.', 'بيفتح في صفحة لوحده. ادخل كموارد بشرية أو كموظف، والحسابات التجريبية موجودة في الصفحة.')}</span>
    </div>
  </div></section>
}

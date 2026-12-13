import { Building2, ChefHat, CircleDollarSign, Layers3, Sparkles, Truck } from 'lucide-react'
import { FitShiftMark } from './FitShiftLogo'
import type { Translate } from '../model'

export default function BusinessModelDiagram({ t }: { t: Translate }) {
  const streams = [
    [CircleDollarSign, t('Restaurant commissions', 'عمولات المطاعم'), t('A commission on fulfilled bulk meal orders.', 'عمولة على طلبات الوجبات المجمّعة المنفّذة.')],
    [Layers3, t('HR SaaS subscriptions', 'اشتراكات الموارد البشرية'), t('Recurring access to policy tools and payroll reporting.', 'اشتراك لأدوات ضبط السياسات وتقارير الرواتب.')],
    [Sparkles, t('Premium AI diet plans', 'خطط تغذية ذكية مميزة'), t('An upgrade for meal planning and macro swaps.', 'ترقية لتخطيط الوجبات وتبديلها مع حساب المغذيات.')],
  ] as const
  return <section className="section model-section" id="business"><div className="shell">
    <div className="section-intro"><span className="eyebrow">{t('BUSINESS MODEL', 'نموذج الأعمال')}</span>
      <h2>{t('How FitShift makes money', 'كيف يحقق FitShift الإيرادات')}</h2>
      <p>{t('Employers coordinate the benefit, employees choose meals, and kitchens fulfill a single batch per site and window. Three streams share that one flow, and delivery cost gets proven in the pilot.', 'تدير الشركات الميزة، ويختار الموظفون الوجبات، وتجهّز المطاعم دفعة واحدة لكل موقع وموعد. ثلاثة مصادر دخل تتقاسم هذا المسار، وتُختبر تكلفة التوصيل في التجربة.')}</p>
    </div>
    <div className="diagram">
      <div className="diagram-node"><div className="role-icon"><Building2 size={24}/></div><h3>{t('Companies & Employees', 'الشركات والموظفون')}</h3><p>{t('Subsidy, consent and pre-orders', 'الدعم والموافقة والطلبات المسبقة')}</p></div>
      <div className="diagram-node platform"><FitShiftMark size={43}/><h3>{t('FitShift Platform', 'منصة FitShift')}</h3><p>{t('Payroll, menus and order batching', 'الرواتب والقوائم وتجميع الطلبات')}</p></div>
      <div className="diagram-node"><div className="role-icon"><ChefHat size={24}/></div><h3>{t('Certified Restaurants & Cloud Kitchens', 'المطاعم المعتمدة والمطابخ السحابية')}</h3><p>{t('Portioned meals and scheduled pickup', 'وجبات موحّدة وتسليم مجدول')}</p></div>
    </div>
    <div className="streams">{streams.map(([Icon, title, detail]) => <article key={title}><Icon size={23}/><h3>{title}</h3><p>{detail}</p></article>)}</div>
    <div className="earn-line">
      <strong>{t('How FitShift earns', 'كيف تحقق FitShift الإيرادات')}</strong>
      <p>{t('The company is billed every month for each subscription at its tier’s maximum value, and that subscription money is what funds paying the kitchens.', 'تُفوتر الشركة شهريًا عن كل اشتراك بقيمة سقف فئته، وهذا المبلغ هو ما يدفع للمطابخ.')}</p>
    </div>
    <div className="savings"><span className="role-icon"><Truck size={21}/></span><div><strong>{t('>60% logistics cost savings', 'خفض تكلفة التوصيل بأكثر من ٦٠٪')}</strong><span>{t('Pilot target. Compare cost per meal against individual delivery to the same site.', 'هدف التجربة. نقارن تكلفة الوجبة بالتوصيل الفردي إلى الموقع نفسه.')}</span></div></div>
  </div></section>
}

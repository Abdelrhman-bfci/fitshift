import { BadgeCheck, ChartNoAxesCombined, CircuitBoard, Network, PanelsTopLeft } from 'lucide-react'
import type { Translate } from '../model'

export default function TiecReadinessSection({ t }: { t: Translate }) {
  const criteria = [
    [PanelsTopLeft, t('Working Prototype', 'نموذج أولي عامل'), t('A complete demo from HR invite and consent to payroll export and QR pickup.', 'مسار كامل من دعوة الشركة والموافقة إلى تصدير الرواتب والاستلام بالرمز.')],
    [CircuitBoard, t('ICT & AI Core', 'التقنية والذكاء الاصطناعي'), t('Policy logic, nutrition screening, and recalculated portions in a digital workflow.', 'منطق السياسات وفحص التغذية وإعادة حساب الحصص ضمن مسار رقمي.')],
    [ChartNoAxesCombined, t('Economic Viability', 'الجدوى الاقتصادية'), t('Three revenue streams with batch delivery costs to validate during the pilot.', 'ثلاثة مصادر دخل مع اختبار تكلفة التوصيل المجمّع خلال التجربة.')],
    [Network, t('Scalability', 'قابلية التوسع'), t('Repeatable site onboarding and kitchen batching for industrial and office hubs.', 'تأهيل متكرر للمواقع وتجميع للطلبات في المناطق الصناعية والمكتبية.')],
  ] as const
  return <section id="tiec" className="section readiness"><div className="shell">
    <div className="section-intro"><span className="eyebrow">{t('TIEC CRITERIA', 'معايير TIEC')}</span><h2>{t('FitShift’s Start IT readiness', 'جاهزية FitShift لـ Start IT')}</h2></div>
    <div className="criteria-grid">{criteria.map(([Icon, title, body]) => <article key={title}><span className="role-icon"><Icon size={22}/></span><h3>{title}</h3><p>{body}</p></article>)}</div>
    <a className="criteria-link" href="https://tiec.gov.eg/English/Programs/Start-IT/Pages/default.aspx" target="_blank" rel="noreferrer"><BadgeCheck size={18}/>{t('Official Start IT evaluation criteria', 'معايير تقييم Start IT الرسمية')}</a>
  </div></section>
}

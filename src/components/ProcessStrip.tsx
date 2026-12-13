import type { Translate } from '../model'

// The real flow, in order: HR sets each employee's tier and the caps, the
// employee joins by invite and consents to the deduction, orders from that
// tier's menu before the cutoff, then delivery is batched per site and the
// month closes as one invoice per employee with a CSV for payroll.
const STEPS = [
  {
    en: ['HR sets the tier and the caps', 'For each employee: a tier, a company support percentage, a monthly deduction cap, and the top price allowed for breakfast and for lunch.'],
    ar: ['الشركة تحدد الفئة والسقوف', 'لكل موظف: فئة، ونسبة دعم الشركة، وسقف خصم شهري، وأقصى سعر مسموح للإفطار والغداء.'],
  },
  {
    en: ['The employee joins and consents', 'One invite link, an explicit e-signature on the salary deduction, and the tier HR assigned.'],
    ar: ['الموظف ينضم ويوافق', 'لينك دعوة واحد، وموافقة رقمية صريحة على الخصم من الراتب، والفئة التي حددتها الشركة.'],
  },
  {
    en: ['They order from their tier, before 8 PM', 'Only the items their tier allows and within its price ceilings, for tomorrow, closed at 8 PM Cairo.'],
    ar: ['يطلب من فئته قبل ٨ مساءً', 'فقط الأصناف المسموحة لفئته وفي حدود سقوف السعر، لوجبات الغد، والإغلاق ٨ مساءً بتوقيت القاهرة.'],
  },
  {
    en: ['Batched delivery, then one invoice', 'Meals arrive at one pickup point with a QR per meal; the month closes as one invoice per employee and a CSV for payroll.'],
    ar: ['تسليم مجمّع ثم فاتورة واحدة', 'تصل الوجبات لنقطة استلام واحدة وكل وجبة عليها QR، ويُقفل الشهر بفاتورة لكل موظف وملف CSV للرواتب.'],
  },
]

export default function ProcessStrip({ t }: { t: Translate }) {
  return <section className="process" id="how" aria-labelledby="how-title">
    <div className="shell">
      <div className="process-head">
        <p className="eyebrow">{t('How it works', 'إزاي بيشتغل')}</p>
        <h2 id="how-title">{t('Four steps from the HR policy to the payroll line.', 'أربع خطوات من سياسة الشركة إلى سطر المرتب.')}</h2>
      </div>
      <ol className="process-grid">
        {STEPS.map((step, i) => <li className="process-step" key={step.en[0]}>
          <span className="process-num" aria-hidden="true">{String(i + 1).padStart(2, '0')}</span>
          <strong>{t(step.en[0], step.ar[0])}</strong>
          <span>{t(step.en[1], step.ar[1])}</span>
        </li>)}
      </ol>
    </div>
  </section>
}

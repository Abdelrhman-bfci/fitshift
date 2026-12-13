import { Building2, Clock3, Link2, QrCode } from 'lucide-react'
import type { Translate } from '../model'

// Four steps, taken from the product as described: HR sets the policy and sends
// the invite, the employee consents and orders before the cutoff, then the
// kitchen delivers in batches to one pickup point with a QR per meal.
const STEPS = [
  {
    icon: Building2,
    en: ['HR sets the policy', 'Support percentage and a monthly deduction cap per employee.'],
    ar: ['الشركة تحدد السياسة', 'نسبة الدعم وسقف خصم شهري لكل موظف.'],
  },
  {
    icon: Link2,
    en: ['Invite, then consent', 'One link to join, and an explicit e-signature on the salary deduction.'],
    ar: ['دعوة وموافقة', 'لينك واحد للانضمام وموافقة رقمية صريحة على الخصم من الراتب.'],
  },
  {
    icon: Clock3,
    en: ['Order before 8 PM', 'A tier, breakfast and lunch for tomorrow, with the AI plan if they want to lose weight.'],
    ar: ['اطلب قبل ٨ مساءً', 'اختيار الفئة والإفطار والغداء لبكرة، مع خطة التغذية الذكية لو عايز ينزل وزنه.'],
  },
  {
    icon: QrCode,
    en: ['One pickup, batched', 'Two delivery windows a day to a single point, every meal labelled with its own QR.'],
    ar: ['تسليم مجمّع', 'موعدين توصيل في اليوم لنقطة واحدة، وكل وجبة عليها كود QR.'],
  },
]

export default function ProcessStrip({ t }: { t: Translate }) {
  return <section className="process" id="how" aria-labelledby="how-title">
    <div className="shell">
      <div className="process-head">
        <p className="eyebrow">{t('How it works', 'إزاي بيشتغل')}</p>
        <h2 id="how-title">{t('Four steps, one monthly payroll line.', 'أربع خطوات، وسطر واحد في المرتب.')}</h2>
        <p className="process-lead">{t(
          'Every order runs through the same flow, from the HR policy to the meal in the employee’s hand.',
          'كل طلب بيمشي في نفس الرحلة، من سياسة الموارد البشرية لحد الوجبة في إيد الموظف.',
        )}</p>
      </div>
      <ol className="process-grid">
        {STEPS.map((step, i) => {
          const Icon = step.icon
          const title = t(step.en[0], step.ar[0])
          const detail = t(step.en[1], step.ar[1])
          return <li className="process-step" key={step.en[0]}>
            <span className="process-num" aria-hidden="true">{String(i + 1).padStart(2, '0')}</span>
            <span className="process-icon"><Icon size={19} /></span>
            <strong>{title}</strong>
            <span>{detail}</span>
          </li>
        })}
      </ol>
    </div>
  </section>
}

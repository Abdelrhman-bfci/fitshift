import type { Translate } from '../model'

// Four steps, taken from the product as described: HR sets the policy and sends
// the invite, the employee consents and orders before the cutoff, then the
// kitchen delivers in batches to one pickup point with a QR per meal.
const STEPS = [
  {
    en: ['HR sets the policy', 'Support percentage and a monthly deduction cap per employee.'],
    ar: ['الشركة تحدد السياسة', 'نسبة الدعم وسقف خصم شهري لكل موظف.'],
  },
  {
    en: ['Invite, then consent', 'One link to join, and an explicit e-signature on the salary deduction.'],
    ar: ['دعوة وموافقة', 'لينك واحد للانضمام وموافقة رقمية صريحة على الخصم من الراتب.'],
  },
  {
    en: ['Order before 8 PM', 'A tier, breakfast and lunch for tomorrow, with the AI plan if they want to lose weight.'],
    ar: ['اطلب قبل ٨ مساءً', 'اختيار الفئة والإفطار والغداء لبكرة، مع خطة التغذية الذكية لو عايز ينزل وزنه.'],
  },
  {
    en: ['One pickup, batched', 'Two delivery windows a day to a single point, every meal labelled with its own QR, and the same batch pattern repeated site by site.'],
    ar: ['تسليم مجمّع', 'موعدين توصيل في اليوم لنقطة واحدة، وكل وجبة عليها كود QR، ونفس النموذج يتكرر موقع بعد موقع.'],
  },
]

export default function ProcessStrip({ t }: { t: Translate }) {
  return <section className="process" id="how" aria-labelledby="how-title">
    <div className="shell">
      <div className="process-head">
        <p className="eyebrow">{t('How it works', 'إزاي بيشتغل')}</p>
        <h2 id="how-title">{t('Four steps, one monthly payroll line.', 'أربع خطوات، وسطر واحد في المرتب.')}</h2>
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

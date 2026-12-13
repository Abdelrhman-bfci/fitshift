import { useMemo, useState } from 'react'
import { ArrowLeft, ArrowRight, Check, CircleAlert, Clock3, QrCode, Receipt, RotateCcw, ShieldCheck, Sparkles, Utensils } from 'lucide-react'
import QRCode from 'qrcode'
import { FitShiftMark } from './FitShiftLogo'
import { baseMeals, companies, companyName, employeeInvoice, formatDate, grossPrice, mealName, money, monthLabel, monthsBack, net, roundMoney, schedule, slotName, slots, slotTime, tierName } from '../model'
import type { CompanyCaps, Employee, Invite, Lang, Meal, Order, Selection, Slot, Tier, Translate } from '../model'

type Props = {
  t: Translate; lang: Lang; invite: Invite; meals: Meal[]; orders: Order[]; month: string
  employees: Employee[]; caps: CompanyCaps
  delivery: ReturnType<typeof schedule>; addOrder: (order: Order) => void
}
type Day = { breakfast: Selection; lunch: Selection }
const riskFlags = ['diabetes', 'pressure', 'allergy'] as const
type Risk = (typeof riskFlags)[number]
const healthMeals = baseMeals
const item = (meal: Meal): Selection => ({ meal, portion: 1 })
const digitalTime = (seconds: number) => [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60].map(n => String(n).padStart(2, '0')).join(':')

function QRLabel({ order, slot, t }: { order: Order; slot: Slot; t: Translate }) {
  const matrix = useMemo(() => QRCode.create('FitShift|' + order.id + '|' + companies[order.company].code + '|' + order.service + '|' + slot, { errorCorrectionLevel: 'M' }).modules, [order, slot])
  const dots = useMemo(() => Array.from(matrix.data, (dark, i) => dark ? 'M' + (i % matrix.size) + ' ' + Math.floor(i / matrix.size) + 'h1v1h-1z' : '').join(''), [matrix])
  return <div className="qr-label">
    <svg role="img" aria-label={slotName(t, slot) + ' QR'} viewBox={`-4 -4 ${matrix.size + 8} ${matrix.size + 8}`} shapeRendering="crispEdges"><rect x="-4" y="-4" width={matrix.size + 8} height={matrix.size + 8} fill="#fff"/><path d={dots} fill="#0F172A"/></svg>
    <strong>{slotName(t, slot)}</strong><small dir="ltr">{slotTime[slot]}</small>
  </div>
}

export default function EmployeeMobileJourney({ t, lang, invite, meals, orders, month, employees, caps, delivery, addOrder }: Props) {
  const { company, policy } = invite
  const [step, setStep] = useState(0)
  const [name, setName] = useState('')
  const [employeeId, setEmployeeId] = useState('')
  const [consentAt, setConsentAt] = useState('')
  const [accepted, setAccepted] = useState(false)
  const [mode, setMode] = useState<'standard' | 'health'>('standard')
  const [selected, setSelected] = useState<Partial<Record<Slot, string>>>({})
  const [flags, setFlags] = useState<Partial<Record<Risk, string>>>({})
  const [plan, setPlan] = useState<Day[]>([])
  const [dayIndex, setDayIndex] = useState(0)
  const [blocked, setBlocked] = useState(false)
  const [notice, setNotice] = useState('')
  const [order, setOrder] = useState<Order | null>(null)
  const [invoiceMonth, setInvoiceMonth] = useState(month)

  const normalizedEmployee = employeeId.trim().toUpperCase()
  const record = employees.find(employee => employee.company === company && employee.id === normalizedEmployee)
  const tier: Tier = record?.tier ?? 'Balanced'
  const ceilings = caps[company][tier]
  const allowed = meals.filter(meal => meal.tier === tier && (meal.price ?? 0) <= ceilings[meal.slot])
  const catalog = allowed
  const day = plan[dayIndex]
  const standard = slots.flatMap(slot => {
    const meal = catalog.find(entry => entry.id === selected[slot] && entry.slot === slot)
    return meal ? [item(meal)] : []
  })
  const selections = mode === 'health' ? day ? [day.breakfast, day.lunch] : [] : standard
  const gross = grossPrice(selections)
  const deduction = net(gross, policy.subsidy)
  const used = orders.filter(existing => existing.company === company && existing.employeeId === normalizedEmployee && existing.service.slice(0, 7) === delivery.service.slice(0, 7)).reduce((sum, existing) => roundMoney(sum + existing.deduction), 0)
  const available = Math.max(0, roundMoney(policy.limit - used))
  const ordered = orders.some(existing => existing.company === company && existing.employeeId === normalizedEmployee && existing.service === delivery.service)
  const steps = [t('Join', 'انضمام'), t('Tier', 'الفئة'), t('Order', 'الطلب'), t('Pickup', 'الاستلام'), t('Invoices', 'الفواتير')]
  const invoiceMonths = monthsBack(month, 3)
  const invoice = employeeInvoice(orders, company, normalizedEmployee, invoiceMonth)
  const demoIds = employees.filter(employee => employee.company === company).slice(0, 2)

  function confirm() {
    if (selections.length !== 2 || ordered || deduction > available || !consentAt) return
    if (schedule(new Date()).service !== delivery.service) {
      setNotice(t('The cutoff has passed. Check the updated service date and confirm again.', 'انتهى موعد الطلب. راجع تاريخ الخدمة الجديد وأكّد مجددًا.'))
      return
    }
    const next: Order = { id: crypto.randomUUID().slice(0, 8).toUpperCase(), company, name: name.trim(), employeeId: normalizedEmployee, consentAt, service: delivery.service, selections, gross, deduction }
    setOrder(next); addOrder(next); setStep(3)
  }

  function macroSwap() {
    const choices = healthMeals.filter(meal => meal.tier === tier && meal.slot === 'lunch')
    if (!day || choices.length < 2) return
    const nextMeal = choices[(choices.findIndex(meal => meal.id === day.lunch.meal.id) + 1) % choices.length]
    const portion = Math.round(day.lunch.meal.calories * day.lunch.portion / nextMeal.calories * 100) / 100
    setPlan(days => days.map((entry, i) => i === dayIndex ? { ...entry, lunch: { meal: nextMeal, portion } } : entry))
  }

  const totals = (['calories', 'protein', 'carbs', 'fat'] as const).map(key => Math.round(selections.reduce((sum, { meal, portion }) => sum + meal[key] * portion, 0)))

  return <div className="employee-background">
    <div className="phone max-w-[390px]">
      <div className="phone-top"><span/><i/><span/></div>
      <div className="phone-inner">
        <div className="phone-brand"><FitShiftMark size={28}/><b>FitShift</b><span>{companyName(t, company)}</span></div>
        <ol className="app-steps" style={{ gridTemplateColumns: 'repeat(5, 1fr)' }}>{steps.map((label, i) => <li key={i} className={i <= step ? 'reached' : ''} aria-current={i === step ? 'step' : undefined}><i>{i < step ? <Check size={12}/> : i + 1}</i><small>{label}</small></li>)}</ol>
        <div className="app-body" key={step}>
          {step === 0 && <form className="form-stack" onSubmit={event => {
            event.preventDefault()
            if (!name.trim() || !employeeId.trim() || !accepted) return
            setConsentAt(new Date().toISOString()); setStep(1)
          }}>
            <h4>{t('Join your company', 'انضم إلى شركتك')}</h4>
            <div className="app-notice"><ShieldCheck size={18}/><span>{t('Monthly deduction cap', 'سقف الخصم الشهري')}<b>{money(t, policy.limit)}</b></span></div>
            <label>{t('Employee name', 'اسم الموظف')}<input required maxLength={60} value={name} onChange={event => setName(event.target.value)} placeholder={t('e.g. Nour Ali', 'مثل نور علي')}/></label>
            <label>{t('Employee ID', 'رقم الموظف')}<input required maxLength={32} value={employeeId} onChange={event => setEmployeeId(event.target.value)} placeholder="e.g. EMP-014"/></label>
            <div className="chip-row">{demoIds.map(employee => <button type="button" key={employee.id} className="chip" onClick={() => { setName(employee.name); setEmployeeId(employee.id) }}>{t('Use', 'استخدم')} {employee.id}</button>)}</div>
            <label className="consent"><input type="checkbox" required checked={accepted} onChange={event => { setAccepted(event.target.checked); setConsentAt('') }}/><span><strong>{t('Digital Payroll Deduction Consent', 'الموافقة الرقمية على خصم الراتب')}</strong>{t('I agree to monthly deductions for confirmed orders up to the stated cap.', 'أوافق على الخصم الشهري للطلبات المؤكدة في حدود السقف المذكور.')}</span></label>
            <button className="button primary block-button" type="submit">{t('Continue', 'تابع')}<ArrowRight size={16}/></button>
          </form>}
          {step === 1 && <div className="form-stack">
            <h4>{t('Your tier', 'فئتك')}</h4>
            <div className="tier-badge"><span>{tierName(t, tier)}</span><small>{record ? t('Set by HR for ' + record.name, 'حددتها الشركة لـ ' + record.name) : t('No HR record for this ID, so the company default applies.', 'لا يوجد سجل لهذا الرقم، لذلك تُطبق الفئة الافتراضية.')}</small></div>
            <div className="cap-grid">
              {slots.map(slot => <div key={slot}><small>{t('Max', 'أقصى')} {slotName(t, slot)}</small><strong>{money(t, ceilings[slot])}</strong></div>)}
              <div><small>{t('Monthly cap', 'السقف الشهري')}</small><strong>{money(t, policy.limit)}</strong></div>
            </div>
            <p className="app-fine">{t(allowed.length + ' items fit your tier and these ceilings. The menu only shows those.', allowed.length + ' صنفًا متاحًا داخل فئتك وهذه السقوف، والقائمة تعرضها فقط.')}</p>
            <button type="button" className="button primary block-button" onClick={() => setStep(2)}>{t('Open the menu', 'افتح القائمة')} <ArrowRight size={16}/></button>
          </div>}
          {step === 2 && <div className="form-stack">
            <h4>{t('Order for tomorrow', 'اطلب لبكرة')}</h4>
            <div className="cutoff"><Clock3 size={17}/><span>{t('8:00 PM Cairo cutoff', 'إغلاق الطلبات ٨ مساءً بتوقيت القاهرة')}<small>{t('Delivery', 'التسليم')} · {formatDate(delivery.service, lang)}</small></span><b dir="ltr">{digitalTime(delivery.remaining)}</b></div>
            {delivery.afterCutoff && <p className="app-fine">{t('Today’s cutoff passed. Orders are open for the next service date.', 'انتهى موعد اليوم. الطلبات مفتوحة لموعد الخدمة التالي.')}</p>}
            <div className="mode-toggle" role="group" aria-label={t('Menu mode', 'وضع القائمة')}>
              <button type="button" aria-pressed={mode === 'standard'} onClick={() => setMode('standard')}><Utensils size={14}/>{t('Standard Menu', 'القائمة العادية')}</button>
              <button type="button" aria-pressed={mode === 'health'} onClick={() => setMode('health')}><Sparkles size={14}/>{t('AI Health Mode', 'التغذية الذكية')}</button>
            </div>
            {mode === 'standard' ? slots.map(slot => <div className="menu-group" key={slot}>
              <h5>{slotName(t, slot)} <small dir="ltr">{slotTime[slot]} · max {money(t, ceilings[slot])}</small></h5>
              {catalog.filter(meal => meal.slot === slot).map(meal => <button type="button" key={meal.id} className={selected[slot] === meal.id ? 'meal-choice active' : 'meal-choice'} aria-pressed={selected[slot] === meal.id} onClick={() => setSelected({ ...selected, [slot]: meal.id })}>
                <span><strong>{mealName(t, meal)}</strong><small>{meal.calories ? meal.calories + ' ' + t('kcal', 'ك.س') + ' · ' + meal.weight + ' ' + t('g', 'جم') : t('Nutrition pending', 'بانتظار القيم الغذائية')}</small></span>
                <b>{money(t, meal.price ?? 0)}</b>
              </button>)}
              {!catalog.some(meal => meal.slot === slot) && <p className="app-fine">{t('Nothing in your tier fits this window today.', 'لا يوجد صنف في فئتك لهذا الموعد اليوم.')}</p>}
            </div>) : <div className="form-stack">
              <form className="health-form form-stack" onInput={() => { setPlan([]); setBlocked(false) }} onSubmit={event => {
                event.preventDefault()
                if (riskFlags.some(flag => flags[flag] === 'yes')) { setBlocked(true); setPlan([]); return }
                const form = new FormData(event.currentTarget)
                const level = String(form.get('level'))
                const breakfast = healthMeals.find(meal => meal.tier === tier && meal.slot === 'breakfast')
                const lunch = healthMeals.filter(meal => meal.tier === tier && meal.slot === 'lunch').sort((a, b) => a.calories - b.calories)
                if (!breakfast || !lunch.length) return
                const cadence = level === 'mild' ? 3 : level === 'intensive' ? 1 : 2
                setPlan(Array.from({ length: 30 }, (_, index) => ({
                  breakfast: item(breakfast), lunch: item(lunch[(level === 'mild' ? Number(index % cadence !== 0) : level === 'intensive' ? Number(index % 5 === 4) : index % cadence) % lunch.length]),
                })))
                setDayIndex(0); setBlocked(false)
              }}>
                <h5><Sparkles size={15}/>{t('AI Health & Weight-Loss Mode', 'وضع التغذية الذكية وإدارة الوزن')}</h5>
                <p className="app-fine">{t('Simulated work-meal plan. Use sample measurements. Clinical review is required before real-world use.', 'خطة وجبات عمل تجريبية. استخدم قياسات وهمية. الاستخدام الفعلي يتطلب مراجعة مختص.')}</p>
                <div className="field-grid"><label>{t('Weight (kg)', 'الوزن (كجم)')}<input name="weight" type="number" min="20" max="400" required/></label><label>{t('Height (cm)', 'الطول (سم)')}<input name="height" type="number" min="80" max="250" required/></label></div>
                <label>{t('Plan level', 'مستوى الخطة')}<select name="level" defaultValue="moderate"><option value="mild">{t('Mild', 'خفيف')}</option><option value="moderate">{t('Moderate', 'متوسط')}</option><option value="intensive">{t('Aggressive Safe (demo)', 'مكثف آمن (تجريبي)')}</option></select></label>
                <fieldset><legend>{t('Medical safety checks', 'فحوص السلامة الطبية')}</legend>
                  {riskFlags.map((flag, i) => <label className="flag" key={flag}>{[t('Diabetes', 'السكري'), t('Blood pressure concern', 'مشكلات ضغط الدم'), t('Food allergies', 'حساسية الطعام')][i]}<select required value={flags[flag] ?? ''} onChange={event => setFlags({ ...flags, [flag]: event.target.value })}><option value="">{t('Select', 'اختر')}</option><option value="no">{t('No', 'لا')}</option><option value="yes">{t('Yes', 'نعم')}</option></select></label>)}
                </fieldset>
                <button type="submit" className="button outline block-button"><Sparkles size={16}/>{t('Generate 30-day sample plan', 'أنشئ خطة تجريبية لـ٣٠ يومًا')}</button>
              </form>
              {blocked && <div className="warning" role="status"><CircleAlert size={18}/>{t('Safety review required. Ask a qualified clinician or dietitian to review suitability before using an automated plan.', 'تلزم مراجعة السلامة. استشر مختصًا صحيًا أو اختصاصي تغذية قبل استخدام خطة آلية.')}</div>}
              {day && <div className="health-summary form-stack">
                <label>{t('Work-meal plan preview', 'معاينة خطة وجبات العمل')}<select value={dayIndex} onChange={event => setDayIndex(Number(event.target.value))}>{plan.map((_, index) => <option value={index} key={index}>{t('Day', 'اليوم')} {index + 1}</option>)}</select></label>
                <div><small>{slotName(t, 'breakfast')}</small><strong>{mealName(t, day.breakfast.meal)}</strong></div>
                <div><small>{slotName(t, 'lunch')}</small><strong>{mealName(t, day.lunch.meal)} · {Math.round(day.lunch.meal.weight * day.lunch.portion)} g</strong></div>
                <div className="macro-grid" aria-live="polite">{totals.map((total, i) => <span key={i}><b>{total}</b>{[t('kcal', 'ك.س'), t('Protein g', 'بروتين جم'), t('Carbs g', 'كربوهيدرات جم'), t('Fat g', 'دهون جم')][i]}</span>)}</div>
                <button className="button outline block-button" type="button" onClick={macroSwap}><RotateCcw size={15}/>{t('Smart Macro-Swap', 'التبديل الذكي')}</button>
                <p className="app-fine">{t('Lunch portion adjusts to preserve approximate meal calories. Macros update with the new dish.', 'تتغير حصة الغداء للحفاظ على السعرات تقريبًا وتتحدث المغذيات حسب الطبق الجديد.')}</p>
              </div>}
            </div>}
            <div className="checkout-total"><span>{t('Billed on your monthly invoice', 'تُضاف إلى فاتورتك الشهرية')}<small>{t('Payment is collected with monthly payroll.', 'يُحصّل المبلغ مع الراتب الشهري.')}</small></span></div>
            {ordered && <p className="warning">{t('You already have an order for this service date.', 'لديك طلب لهذا التاريخ بالفعل.')}</p>}
            {deduction > available && <p className="warning">{t('This order exceeds the remaining monthly credit.', 'هذا الطلب يتجاوز الرصيد الشهري المتبقي.')}</p>}
            {notice && <p className="warning" role="status">{notice}</p>}
            <button type="button" className="button primary block-button" disabled={selections.length !== 2 || deduction > available || ordered} onClick={confirm}>
              {t('Confirm batch order', 'أكّد الطلب المجمّع')}<QrCode size={17}/>
            </button>
          </div>}
          {step === 3 && order && <div className="form-stack confirmation">
            <div className="confirmed-mark"><Check size={29}/></div><h4>{t('Order confirmed', 'تم تأكيد الطلب')}</h4>
            <p>{companyName(t, company)} · {formatDate(order.service, lang)}</p>
            <div className="qr-grid">{slots.map(slot => <QRLabel key={slot} order={order} slot={slot} t={t}/>)}</div>
            <div className="checkout-total"><span>{t('Order reference', 'مرجع الطلب')}<small dir="ltr">{order.id}</small></span></div>
            <p className="app-fine">{t('Collect both meals at the company drop-off point. The charge lands on this month’s invoice.', 'استلم الوجبتين عند نقطة التسليم في الشركة. يظهر المبلغ في فاتورة هذا الشهر.')}</p>
            <button type="button" className="button primary block-button" onClick={() => { setInvoiceMonth(month); setStep(4) }}><Receipt size={16}/>{t('See my invoices', 'اعرض فواتيري')}</button>
          </div>}
          {step === 4 && <div className="form-stack">
            <h4>{t('My invoices', 'فواتيري')}</h4>
            <div className="month-tabs" role="tablist" aria-label={t('Invoice months', 'أشهر الفواتير')}>
              {invoiceMonths.map(key => <button type="button" role="tab" key={key} aria-selected={invoiceMonth === key} className={invoiceMonth === key ? 'active' : ''} onClick={() => setInvoiceMonth(key)}>{monthLabel(lang, key)}</button>)}
            </div>
            {invoice.lines.length ? <div className="invoice-lines">
              {invoice.lines.map(entry => <div className="invoice-line" key={entry.id}>
                <span dir="ltr">{entry.service}</span>
                <span>{entry.selections.map(selection => selection.meal.name).join(' · ')}</span>
                <b>{money(t, entry.deduction)}</b>
              </div>)}
              <div className="invoice-line total"><span>{t('Total', 'الإجمالي')}</span><span>{invoice.count} {t('meals', 'وجبة')}</span><b>{money(t, invoice.deduction)}</b></div>
            </div> : <p className="app-fine">{t('No meals billed in this month.', 'لا توجد وجبات مفوترة في هذا الشهر.')}</p>}
            <div className="checkout-total"><span>{t('Deducted from payroll', 'يُخصم من الراتب')}<small>{monthLabel(lang, invoiceMonth)} · {companyName(t, company)}</small></span><b>{money(t, invoice.deduction)}</b></div>
            <button type="button" className="button outline block-button" onClick={() => { setStep(0); setName(''); setEmployeeId(''); setConsentAt(''); setAccepted(false); setSelected({}); setPlan([]); setDayIndex(0); setMode('standard'); setFlags({}); setBlocked(false); setNotice(''); setOrder(null); setInvoiceMonth(month) }}>{t('Start another employee flow', 'ابدأ رحلة موظف آخر')}</button>
          </div>}
          {step > 0 && step < 3 && <button type="button" className="app-back" onClick={() => setStep(step - 1)}><ArrowLeft size={15}/>{t('Back', 'رجوع')}</button>}
        </div>
      </div>
    </div>
  </div>
}

import { useMemo, useState } from 'react'
import { CalendarDays, CircleAlert, Clock3, MapPin, Minus, Plus, QrCode, Receipt, RotateCcw, ShieldCheck, Sparkles, UserRound, Utensils, X } from 'lucide-react'
import QRCode from 'qrcode'
import { FitShiftMark } from './FitShiftLogo'
import { baseMeals, companies, companyName, employeeInvoice, employeeName, formatDate, grossPrice, kitchenFor, kitchenService, lateBatch, mealKitchen, mealName, mealState, money, monthLabel, monthsBack, net, roundMoney, schedule, slotName, slots, slotTime, tierName, walletOf } from '../model'
import type { CompanyCaps, Employee, Invite, KitchenState, Lang, Meal, Order, Selection, Tier, Translate } from '../model'

type Props = {
  t: Translate; lang: Lang; invite: Invite; meals: Meal[]; orders: Order[]; month: string
  employees: Employee[]; caps: CompanyCaps; kitchens: KitchenState[]
  delivery: ReturnType<typeof schedule>; addOrder: (order: Order) => void
}
type Area = 'menu' | 'orders' | 'invoices'
type Risk = 'diabetes' | 'pressure' | 'allergy'
const riskFlags: Risk[] = ['diabetes', 'pressure', 'allergy']
const digitalTime = (seconds: number) => [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60].map(n => String(n).padStart(2, '0')).join(':')

function QRLabel({ order, selection, t }: { order: Order; selection: Selection; t: Translate }) {
  const { meal } = selection
  const matrix = useMemo(() => QRCode.create('FitShift|' + order.id + '|' + companies[order.company].code + '|' + order.service + '|' + meal.id, { errorCorrectionLevel: 'M' }).modules, [order, meal.id])
  const dots = useMemo(() => Array.from(matrix.data, (dark, i) => dark ? 'M' + (i % matrix.size) + ' ' + Math.floor(i / matrix.size) + 'h1v1h-1z' : '').join(''), [matrix])
  return <div className="qr-label">
    <svg role="img" aria-label={mealName(t, meal) + ' QR'} viewBox={`-4 -4 ${matrix.size + 8} ${matrix.size + 8}`} shapeRendering="crispEdges"><rect x="-4" y="-4" width={matrix.size + 8} height={matrix.size + 8} fill="#fff"/><path d={dots} fill="#0F172A"/></svg>
    <strong>{mealName(t, meal)}</strong><small>{slotName(t, meal.slot)}</small>
  </div>
}

export default function EmployeeMobileJourney({ t, lang, invite, meals, orders, month, employees, caps, kitchens, delivery, addOrder }: Props) {
  const { company, policy } = invite
  const [joined, setJoined] = useState(false)
  const [area, setArea] = useState<Area>('menu')
  const [name, setName] = useState('')
  const [employeeId, setEmployeeId] = useState('')
  const [consentAt, setConsentAt] = useState('')
  const [accepted, setAccepted] = useState(false)
  const [profile, setProfile] = useState(false)
  const [cart, setCart] = useState<Record<string, number>>({})
  const [mode, setMode] = useState<'standard' | 'health'>('standard')
  const [flags, setFlags] = useState<Partial<Record<Risk, string>>>({})
  const [plan, setPlan] = useState<{ breakfast: Selection; lunch: Selection }[]>([])
  const [dayIndex, setDayIndex] = useState(0)
  const [blocked, setBlocked] = useState(false)
  const [notice, setNotice] = useState('')
  const [openQr, setOpenQr] = useState<string | null>(null)
  const [askedMonth, setAskedMonth] = useState('')
  const [freshOrder, setFreshOrder] = useState<Order | null>(null)

  const normalizedEmployee = employeeId.trim().toUpperCase()
  const record = employees.find(employee => employee.company === company && employee.id === normalizedEmployee)
  const tier: Tier = record?.tier ?? 'Balanced'
  const ceilings = caps[company][tier]
  const allowed = meals.filter(meal => meal.tier === tier && (meal.price ?? 0) <= ceilings[meal.slot])
  const mine = orders.filter(order => order.company === company && order.employeeId === normalizedEmployee)
  const toDate = walletOf(orders, company, normalizedEmployee, month, policy.subsidy, policy.limit)
  const walletBalance = toDate.balance
  const used = toDate.gross
  const available = walletBalance
  /* Edge states: a benefit that ended mid-month, a month whose credit is used
     up, and kitchens that are closed or sold out of an item. */
  const leftOn = record?.left ?? ''
  const benefitEnded = !!leftOn && leftOn < delivery.today
  const openPrices = allowed.filter(meal => mealState(kitchens, meal) === 'open').map(meal => meal.price ?? 0)
  const cheapest = openPrices.length ? Math.min(...openPrices) : 0
  const capReached = available <= 0 || (openPrices.length > 0 && available < cheapest)

  const cartItems: Selection[] = Object.entries(cart)
    .map(([id, portion]) => ({ meal: allowed.find(meal => meal.id === id)!, portion }))
    .filter(entry => entry.meal && entry.portion > 0)
  const gross = grossPrice(cartItems)
  const deduction = net(gross, policy.subsidy)
  const cartCount = cartItems.reduce((sum, entry) => sum + entry.portion, 0)
  const now = new Date()
  /* Each kitchen sets its own cut-off, so the cart lands on the latest
     delivery among its kitchens. */
  const cartService = cartItems.reduce((latest, entry) => {
    const kitchen = kitchenFor(kitchens, entry.meal)
    const service = kitchen ? kitchenService(kitchen, now) : delivery.service
    return service > latest ? service : latest
  }, delivery.service)
  const ordered = mine.some(order => order.service === delivery.service || order.service === cartService)
  const cartBlocked = cartItems.some(entry => mealState(kitchens, entry.meal) !== 'open')

  const upcoming = mine.filter(order => order.service >= delivery.today).sort((a, b) => a.service.localeCompare(b.service))
  const past = mine.filter(order => order.service < delivery.today).sort((a, b) => b.service.localeCompare(a.service)).slice(0, 6)
  const askMonths = monthsBack(month, 6)
  const asked = askedMonth ? employeeInvoice(orders, company, normalizedEmployee, askedMonth, policy.subsidy) : null

  const initials = name.trim().split(/\s+/).slice(0, 2).map(part => part[0] ?? '').join('').toUpperCase() || 'FS'
  const demoIds = employees.filter(employee => employee.company === company).slice(0, 2)
  const day = plan[dayIndex]

  function add(meal: Meal) {
    setCart(current => ({ ...current, [meal.id]: (current[meal.id] ?? 0) + 1 }))
  }
  function remove(meal: Meal) {
    setCart(current => {
      const next = { ...current }
      const count = (next[meal.id] ?? 0) - 1
      if (count > 0) next[meal.id] = count
      else delete next[meal.id]
      return next
    })
  }
  function confirm() {
    if (!cartItems.length || ordered || gross > available || capReached || benefitEnded || cartBlocked) return
    if (kitchens.some(kitchen => kitchenService(kitchen, new Date()) !== cartService && cartItems.some(entry => mealKitchen(entry.meal) === kitchen.name))) {
      setNotice(t('The cutoff has passed. Check the updated service date and confirm again.', 'انتهى موعد الطلب. راجع تاريخ الخدمة الجديد وأكّد مجددًا.'))
      return
    }
    const next: Order = { id: crypto.randomUUID().slice(0, 8).toUpperCase(), company, name: name.trim(), employeeId: normalizedEmployee, consentAt, service: cartService, selections: cartItems, gross, deduction }
    addOrder(next); setFreshOrder(next); setCart({}); setNotice(''); setOpenQr(next.id); setArea('orders')
  }
  function macroSwap() {
    const choices = baseMeals.filter(meal => meal.tier === tier && meal.slot === 'lunch')
    if (!day || choices.length < 2) return
    const nextMeal = choices[(choices.findIndex(meal => meal.id === day.lunch.meal.id) + 1) % choices.length]
    const portion = Math.round(day.lunch.meal.calories * day.lunch.portion / nextMeal.calories * 100) / 100
    setPlan(entries => entries.map((entry, index) => index === dayIndex ? { ...entry, lunch: { meal: nextMeal, portion } } : entry))
  }
  function reset() {
    setJoined(false); setName(''); setEmployeeId(''); setConsentAt(''); setAccepted(false); setCart({})
    setPlan([]); setDayIndex(0); setMode('standard'); setFlags({}); setBlocked(false); setNotice('')
    setOpenQr(null); setFreshOrder(null); setAskedMonth(''); setArea('menu'); setProfile(false)
  }

  if (!joined) return <div className="employee-background">
    <div className="phone">
      <div className="phone-top"><span/><i/><span/></div>
      <div className="phone-inner">
        <div className="phone-brand"><FitShiftMark size={28}/><b>FitShift</b><span>{companyName(t, company)}</span></div>
        <div className="app-body">
          <form className="form-stack" onSubmit={event => {
            event.preventDefault()
            if (!name.trim() || !employeeId.trim() || !accepted) return
            setConsentAt(new Date().toISOString()); setJoined(true)
          }}>
            <h4>{t('Join your company', 'انضم إلى شركتك')}</h4>
            <div className="app-notice"><ShieldCheck size={18}/><span>{t('Monthly deduction cap', 'سقف الخصم الشهري')}<b>{money(t, policy.limit)}</b></span></div>
            <label>{t('Employee name', 'اسم الموظف')}<input required maxLength={60} value={name} onChange={event => setName(event.target.value)} placeholder={t('e.g. Nour Ali', 'مثل نور علي')}/></label>
            <label>{t('Employee ID', 'رقم الموظف')}<input required maxLength={32} value={employeeId} onChange={event => setEmployeeId(event.target.value)} placeholder="e.g. EMP-014"/></label>
            <div className="chip-row">{demoIds.map(employee => <button type="button" key={employee.id} className="chip" onClick={() => { setName(employee.name); setEmployeeId(employee.id) }}>{t('Use', 'استخدم')} {employee.id}</button>)}</div>
            <label className="consent"><input type="checkbox" required checked={accepted} onChange={event => { setAccepted(event.target.checked); setConsentAt('') }}/><span><strong>{t('Digital Payroll Deduction Consent', 'الموافقة الرقمية على خصم الراتب')}</strong>{t('I agree to monthly deductions for confirmed orders up to the stated cap.', 'أوافق على الخصم الشهري للطلبات المؤكدة في حدود السقف المذكور.')}</span></label>
            <button className="button primary block-button" type="submit">{t('Continue to my menu', 'تابع إلى قائمتي')}</button>
            <p className="app-fine">{t('Your tier comes from the HR record for this ID. Unknown IDs fall back to the company default.', 'فئتك تأتي من سجل الموارد البشرية لهذا الرقم. الأرقام غير المسجلة تأخذ الفئة الافتراضية.')}</p>
          </form>
        </div>
      </div>
    </div>
  </div>

  return <div className="employee-background">
    <div className="phone">
      <div className="phone-top"><span/><i/><span/></div>
      <div className="phone-inner app-shell">
        <header className="app-head">
          <button type="button" className="avatar" onClick={() => setProfile(value => !value)} aria-expanded={profile} aria-label={t('Open profile', 'افتح الملف الشخصي')}>{initials}</button>
          <div className="who">
            <strong>{record ? employeeName(t, record) : name.trim() || t('Employee', 'موظف')}</strong>
            <span className="tier-pill">{tierName(t, tier)}</span>
          </div>
          <button type="button" className="spent" onClick={() => { setArea('invoices'); setProfile(false) }}>
            <small>{capReached ? t('Wallet used up', 'انتهت المحفظة') : t('Wallet balance', 'رصيد المحفظة')}</small>
            <b dir="ltr">{money(t, walletBalance)}</b>
          </button>
          <button type="button" className="profile-link" onClick={() => setProfile(value => !value)} aria-label={t('Profile', 'الملف الشخصي')}><UserRound size={17}/></button>
        </header>

        {profile && <div className="profile-sheet">
          <div className="profile-head"><strong>{record ? employeeName(t, record) : name.trim()}</strong><button type="button" className="icon-button" onClick={() => setProfile(false)} aria-label={t('Close profile', 'إغلاق')}><X size={15}/></button></div>
          <dl>
            <div><dt>{t('Employee ID', 'رقم الموظف')}</dt><dd dir="ltr">{normalizedEmployee}</dd></div>
            <div><dt>{t('Company', 'الشركة')}</dt><dd>{companyName(t, company)}</dd></div>
            <div><dt>{t('Tier', 'الفئة')}</dt><dd>{tierName(t, tier)}</dd></div>
            <div><dt>{t('Max breakfast', 'أقصى إفطار')}</dt><dd>{money(t, ceilings.breakfast)}</dd></div>
            <div><dt>{t('Max lunch', 'أقصى غداء')}</dt><dd>{money(t, ceilings.lunch)}</dd></div>
            <div><dt>{t('Company support', 'دعم الشركة')}</dt><dd dir="ltr">{policy.subsidy}%</dd></div>
            <div><dt>{t('Monthly ceiling', 'السقف الشهري')}</dt><dd>{money(t, policy.limit)}</dd></div>
            <div><dt>{t('Spent this month', 'المصروف هذا الشهر')}</dt><dd>{money(t, toDate.gross)}</dd></div>
            <div><dt>{t('Wallet balance', 'رصيد المحفظة')}</dt><dd>{money(t, walletBalance)}</dd></div>
            <div><dt>{t('Consent signed', 'توقيع الموافقة')}</dt><dd dir="ltr">{consentAt ? consentAt.slice(0, 10) : '—'}</dd></div>
          </dl>
          <p className="app-fine">{record ? t('Tier set by HR. Ask them to change it.', 'الفئة تحددها الموارد البشرية. اطلب منهم تغييرها.') : t('No HR record for this ID, so the company default applies.', 'لا يوجد سجل لهذا الرقم، لذلك تُطبق الفئة الافتراضية.')}</p>
          <button type="button" className="button outline block-button" onClick={reset}>{t('Sign out of this demo', 'خروج من هذا العرض')}</button>
        </div>}

        <div className="app-body" key={area}>
          {benefitEnded && <div className="warning" role="status"><CircleAlert size={18}/><span>{t('This benefit ended on', 'انتهت هذه الميزة في')} <b>{formatDate(leftOn, lang)}</b>. {t('No new orders can be placed. Your final invoice covers the meals up to that date and goes out once, in the final payroll run.', 'لا يمكن تقديم طلبات جديدة. فاتورتك النهائية تغطي الوجبات حتى ذلك التاريخ وتُخصم مرة واحدة في مسير الراتب الأخير.')}</span></div>}
          {area === 'menu' && <div className="form-stack">
            <div className="cutoff"><Clock3 size={17}/><span>{t('Each kitchen sets its own cut-off', 'كل مطبخ يحدد موعد إغلاقه')}<small>{t('Your order lands on the latest delivery in the cart', 'طلبك يصل مع آخر موعد تسليم في السلة')} · {formatDate(cartService, lang)}</small></span><b dir="ltr">{digitalTime(delivery.remaining)}</b></div>
            <div className="cutoff-strip">{kitchens.map(kitchen => <span className={kitchen.open ? 'cutoff-chip' : 'cutoff-chip shut'} key={kitchen.name}>
              <b>{kitchen.name}</b>
              <small><span dir="ltr">{kitchen.cutoff}</span> · {formatDate(kitchenService(kitchen, now), lang)}</small>
            </span>)}</div>
            {capReached && !benefitEnded && <div className="warning" role="status"><CircleAlert size={18}/><span>{t('Wallet used up:', 'انتهت المحفظة:')} <b dir="ltr">{money(t, used)}</b> {t('of', 'من')} <b dir="ltr">{money(t, policy.limit)}</b> {t('spent. It reloads on the 1st with the company support and your payroll share, and nothing is charged beyond the ceiling.', 'مصروفة. تُشحن في أول الشهر بدعم الشركة وحصتك من الراتب، ولا يُخصم شيء فوق السقف.')}</span></div>}
            <div className="mode-toggle" role="group" aria-label={t('Menu mode', 'وضع القائمة')}>
              <button type="button" aria-pressed={mode === 'standard'} onClick={() => setMode('standard')}><Utensils size={14}/>{t('My tier menu', 'قائمة فئتي')}</button>
              <button type="button" aria-pressed={mode === 'health'} onClick={() => setMode('health')}><Sparkles size={14}/>{t('AI Health Mode', 'التغذية الذكية')}</button>
            </div>
            {mode === 'standard' ? <>
              {slots.map(slot => <div className="menu-group" key={slot}>
                <h5>{slotName(t, slot)} <small dir="ltr">{slotTime[slot]} · max {money(t, ceilings[slot])}</small></h5>
                {allowed.filter(meal => meal.slot === slot).map(meal => {
                  const state = mealState(kitchens, meal)
                  return <div className={state === 'open' ? 'meal-row' : 'meal-row off'} key={meal.id}>
                    <span><strong>{mealName(t, meal)}</strong><small>{meal.calories ? meal.calories + ' ' + t('kcal', 'ك.س') + ' · ' + meal.weight + ' ' + t('g', 'جم') + ' · ' : t('Nutrition pending', 'بانتظار القيم الغذائية') + ' · '}{mealKitchen(meal)}</small></span>
                    <b>{money(t, meal.price ?? 0)}</b>
                    {state !== 'open' ? <span className={state === 'closed' ? 'stock-pill closed' : 'stock-pill'}>{state === 'closed' ? t('Kitchen closed', 'المطبخ مغلق') : t('Sold out', 'نفد')}</span>
                      : cart[meal.id] ? <span className="qty">
                        <button type="button" onClick={() => remove(meal)} aria-label={t('Remove one', 'احذف واحد')}><Minus size={13}/></button>
                        <b dir="ltr">{cart[meal.id]}</b>
                        <button type="button" onClick={() => add(meal)} aria-label={t('Add one', 'أضف واحد')}><Plus size={13}/></button>
                      </span> : <button type="button" className="add-meal" onClick={() => add(meal)}><Plus size={13}/>{t('Add', 'أضف')}</button>}
                  </div>
                })}
                {!allowed.some(meal => meal.slot === slot) && <p className="app-fine">{t('Nothing in your tier fits this window today.', 'لا يوجد صنف في فئتك لهذا الموعد اليوم.')}</p>}
              </div>)}
              <p className="app-fine">{t('Only items inside your tier and under its ceilings appear here.', 'تظهر هنا فقط أصناف فئتك وداخل سقوفها.')}</p>
            </> : <div className="form-stack">
              <form className="health-form form-stack" onInput={() => { setPlan([]); setBlocked(false) }} onSubmit={event => {
                event.preventDefault()
                if (riskFlags.some(flag => flags[flag] === 'yes')) { setBlocked(true); setPlan([]); return }
                const form = new FormData(event.currentTarget)
                const level = String(form.get('level'))
                const breakfast = baseMeals.find(meal => meal.tier === tier && meal.slot === 'breakfast')
                const lunch = baseMeals.filter(meal => meal.tier === tier && meal.slot === 'lunch').sort((a, b) => a.calories - b.calories)
                if (!breakfast || !lunch.length) return
                const cadence = level === 'mild' ? 3 : level === 'intensive' ? 1 : 2
                setPlan(Array.from({ length: 30 }, (_, index) => ({
                  breakfast: { meal: breakfast, portion: 1 },
                  lunch: { meal: lunch[(level === 'mild' ? Number(index % cadence !== 0) : level === 'intensive' ? Number(index % 5 === 4) : index % cadence) % lunch.length], portion: 1 },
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
                <div className="macro-grid" aria-live="polite">{['calories', 'protein', 'carbs', 'fat'].map((key, i) => <span key={key}><b>{Math.round([day.breakfast, day.lunch].reduce((sum, entry) => sum + (entry.meal as unknown as Record<string, number>)[key] * entry.portion, 0))}</b>{[t('kcal', 'ك.س'), t('Protein g', 'بروتين جم'), t('Carbs g', 'كربوهيدرات جم'), t('Fat g', 'دهون جم')][i]}</span>)}</div>
                <div className="button-row">
                  <button className="button outline" type="button" onClick={macroSwap}><RotateCcw size={15}/>{t('Smart Macro-Swap', 'التبديل الذكي')}</button>
                  <button className="button primary" type="button" onClick={() => { setCart({ [day.breakfast.meal.id]: 1, [day.lunch.meal.id]: 1 }); setMode('standard') }}>{t('Add day to my order', 'أضف اليوم لطلبي')}</button>
                </div>
                <p className="app-fine">{t('Lunch portion adjusts to preserve approximate meal calories. Macros update with the new dish.', 'تتغير حصة الغداء للحفاظ على السعرات تقريبًا وتتحدث المغذيات حسب الطبق الجديد.')}</p>
              </div>}
            </div>}
            {notice && <p className="warning" role="status">{notice}</p>}
            {ordered && <p className="warning">{t('You already have an order for this service date.', 'لديك طلب لهذا التاريخ بالفعل.')}</p>}
            {gross > available && <p className="warning">{t('This order is larger than the wallet balance left.', 'هذا الطلب أكبر من رصيد المحفظة المتبقي.')}</p>}
            {cartBlocked && <p className="warning">{t('A kitchen on this order is closed or sold out. Remove that item to confirm.', 'مطبخ في هذا الطلب مغلق أو صنفه نفد. احذف الصنف للتأكيد.')}</p>}
            <div className="cart-bar">
              <span><strong>{cartCount} {cartCount === 1 ? t('item', 'صنف') : t('items', 'أصناف')}</strong><small>{t('Spent from your wallet', 'يُخصم من محفظتك')}</small></span>
              <b dir="ltr">{money(t, gross)}</b>
              <button type="button" className="button primary" disabled={!cartItems.length || ordered || gross > available || capReached || benefitEnded || cartBlocked} onClick={confirm}>{t('Confirm', 'تأكيد')}<QrCode size={15}/></button>
            </div>
          </div>}

          {area === 'orders' && <div className="form-stack">
            <div className="pickup-card">
              <span className="role-icon"><MapPin size={18}/></span>
              <div><strong>{t('Company pickup point', 'نقطة استلام الشركة')}</strong><small>{t('One drop-off, batched twice a day, a QR per meal.', 'نقطة واحدة، دفعتان يوميًا، ورمز لكل وجبة.')}</small></div>
            </div>
            <div className="batch-card">
              <div className="batch-head"><strong>{t('Today’s batches', 'دفعات اليوم')}</strong><span>{formatDate(delivery.today, lang)}</span></div>
              <div className="batch-row"><span>{slotName(t, 'breakfast')} · <span dir="ltr">{slotTime.breakfast}</span></span><b className="ok">{t('Delivered on time', 'سُلّمت في الموعد')}</b></div>
              <div className="batch-row late"><span>{slotName(t, lateBatch.slot)} · <span dir="ltr">{slotTime[lateBatch.slot]}</span></span><b>{t('Running late', 'متأخرة')} +{lateBatch.minutes} {t('min', 'دقيقة')}</b></div>
              <small>{t('The kitchen confirmed the delay and the site pickup moved to', 'أكد المطبخ التأخير وتحرك الاستلام في الموقع إلى')} <b dir="ltr">{lateBatch.pickup}</b>. {t('Every order in that batch sees the same new time.', 'كل طلب في تلك الدفعة يرى نفس الموعد الجديد.')}</small>
            </div>
            {upcoming.length ? upcoming.map(order => <div className="order-card" key={order.id}>
              <div className="order-head">
                <div><strong>{formatDate(order.service, lang)}</strong><small>{t('Order', 'طلب')} <span dir="ltr">#{order.id}</span> · {money(t, net(order.gross, policy.subsidy))}</small></div>
                <span className="status-pill">{order.id === freshOrder?.id ? t('Confirmed', 'مؤكد') : t('Scheduled', 'مجدول')}</span>
              </div>
              <ul className="order-items">{order.selections.map((selection, index) => <li key={index}><span>{mealName(t, selection.meal)}{selection.portion > 1 && <b dir="ltr"> ×{selection.portion}</b>}</span><small>{slotName(t, selection.meal.slot)} · {slotTime[selection.meal.slot]}</small></li>)}</ul>
              <button type="button" className="button outline block-button" onClick={() => setOpenQr(openQr === order.id ? null : order.id)}><QrCode size={15}/>{openQr === order.id ? t('Hide pickup codes', 'إخفاء رموز الاستلام') : t('Show pickup codes', 'اعرض رموز الاستلام')}</button>
              {openQr === order.id && <div className="qr-grid">{order.selections.map((selection, index) => <QRLabel key={index} order={order} selection={selection} t={t}/>)}</div>}
            </div>) : <p className="app-fine">{t('No order yet for the next delivery. Build one from the menu.', 'لا يوجد طلب للتسليم القادم. اطلب من القائمة.')}</p>}
            <h5 className="area-title">{t('Earlier orders', 'طلبات سابقة')}</h5>
            {past.length ? <div className="invoice-lines">{past.map(order => <div className="invoice-line" key={order.id}>
              <span dir="ltr">{order.service}</span>
              <span>{order.selections.map(selection => mealName(t, selection.meal)).join(' · ')}</span>
              <b>{money(t, net(order.gross, policy.subsidy))}</b>
            </div>)}</div> : <p className="app-fine">{t('No earlier orders in this demo.', 'لا توجد طلبات سابقة في هذا العرض.')}</p>}
          </div>}

          {area === 'invoices' && <div className="form-stack">
            <div className="invoice-card">
              <div className="invoice-card-head"><span><Receipt size={16}/>{t('This month to date', 'الشهر حتى اليوم')}</span><strong>{monthLabel(lang, month)}</strong></div>
              <dl>
                <div><dt>{t('Meals', 'الوجبات')}</dt><dd dir="ltr">{toDate.count}</dd></div>
                <div><dt>{t('Spent from the wallet', 'المصروف من المحفظة')}</dt><dd dir="ltr">{money(t, toDate.gross)}</dd></div>
                <div><dt>{t('Funded by the company', 'الممول من الشركة')} · {policy.subsidy}%</dt><dd dir="ltr">{money(t, toDate.support)}</dd></div>
                <div><dt>{t('Funded by your payroll share', 'الممول من حصتك')}</dt><dd dir="ltr">{money(t, toDate.share)}</dd></div>
                <div className="strong"><dt>{t('Wallet balance left', 'رصيد المحفظة المتبقي')}</dt><dd dir="ltr">{money(t, toDate.balance)}</dd></div>
              </dl>
              <small>{t('Loaded on the 1st and spent down. This is a record of what you spent, not a future charge.', 'تُشحن أول الشهر وتُصرف. هذا سجل لما أنفقته، وليس خصمًا مستقبليًا.')}</small>
            </div>
            <div className="inquire">
              <h5 className="area-title"><CalendarDays size={15}/>{t('Ask about another month', 'اسأل عن شهر آخر')}</h5>
              <div className="inquire-row">
                <select value={askedMonth} onChange={event => setAskedMonth(event.target.value)} aria-label={t('Month', 'الشهر')}>
                  <option value="">{t('Choose a month', 'اختر شهرًا')}</option>
                  {askMonths.map(key => <option key={key} value={key}>{monthLabel(lang, key)}</option>)}
                </select>
                <button type="button" className="button primary" onClick={() => setAskedMonth(askedMonth || month)}>{t('Inquire', 'استعلام')}</button>
              </div>
              {asked && (asked.lines.length ? <div className="invoice-lines">
                {asked.lines.map(entry => <div className="invoice-line" key={entry.order.id}>
                  <span dir="ltr">{entry.order.service}</span>
                  <span>{entry.order.selections.map(selection => mealName(t, selection.meal)).join(' · ')}</span>
                  <b>{money(t, entry.deduction)}</b>
                </div>)}
                <div className="invoice-line total"><span>{monthLabel(lang, askedMonth)}</span><span>{asked.count} {t('meals', 'وجبة')}</span><b>{money(t, asked.deduction)}</b></div>
              </div> : <p className="app-fine">{t('No meals billed in this month.', 'لا توجد وجبات مفوترة في هذا الشهر.')}</p>)}
              {asked && <div className="checkout-total"><span>{t('Deducted from payroll', 'يُخصم من الراتب')}<small>{monthLabel(lang, askedMonth)} · {companyName(t, company)}</small></span><b>{money(t, asked.deduction)}</b></div>}
            </div>
            <p className="app-fine">{t('If your company does not take the up-front payroll deduction, you top up your own wallet instead; the company support is still collected at the start of the month. Every figure here is fictional demo data stored in this browser.', 'إذا لم تعتمد شركتك الخصم المقدم من الراتب، تشحن محفظتك بنفسك، ويبقى دعم الشركة محصلًا في بداية الشهر. كل رقم هنا بيانات تجريبية وهمية محفوظة في هذا المتصفح.')}</p>
          </div>}
        </div>

        <nav className="app-nav" aria-label={t('Employee app sections', 'أقسام تطبيق الموظف')}>
          <button type="button" aria-selected={area === 'menu'} className={area === 'menu' ? 'active' : ''} onClick={() => { setArea('menu'); setProfile(false) }}><Utensils size={17}/>{t('Menu', 'القائمة')}</button>
          <button type="button" aria-selected={area === 'orders'} className={area === 'orders' ? 'active' : ''} onClick={() => { setArea('orders'); setProfile(false) }}><QrCode size={17}/>{t('Orders', 'الطلبات')}</button>
          <button type="button" aria-selected={area === 'invoices'} className={area === 'invoices' ? 'active' : ''} onClick={() => { setArea('invoices'); setProfile(false) }}><Receipt size={17}/>{t('Invoices', 'الفواتير')}</button>
        </nav>
      </div>
    </div>
  </div>
}

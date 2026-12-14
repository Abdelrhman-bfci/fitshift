import { useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import { CalendarDays, CircleAlert, Clock3, Lock, MapPin, Minus, Monitor, Plus, QrCode, Receipt, RotateCcw, ShieldCheck, Smartphone, Sparkles, UserRound, Utensils, X } from 'lucide-react'
import QRCode from 'qrcode'
import { FitShiftMark } from './FitShiftLogo'
import { addDays, baseMeals, companies, companyName, employeeInvoice, employeeName, formatDate, grossPrice, kitchenFor, kitchenService, lateBatch, mealKitchen, mealName, mealState, modeFee, money, monthLabel, monthsBack, net, riskFlags, riskName, roundMoney, schedule, slotClock, slotName, slots, slotTime, tierName, walletOf } from '../model'
import type { CompanyCaps, Employee, Invite, KitchenState, Lang, Meal, Order, Risk, Selection, Tier, Translate } from '../model'

type Props = {
  t: Translate; lang: Lang; invite: Invite; meals: Meal[]; orders: Order[]; month: string
  employees: Employee[]; caps: CompanyCaps; kitchens: KitchenState[]
  delivery: ReturnType<typeof schedule>; addOrder: (order: Order) => void
}
type Area = 'menu' | 'orders' | 'invoices'
const digitalTime = (seconds: number) => [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60].map(n => String(n).padStart(2, '0')).join(':')

function QRLabel({ order, selection, t }: { order: Order; selection: Selection; t: Translate }) {
  const { meal } = selection
  const matrix = useMemo(() => QRCode.create('FitShift|' + order.id + '|' + companies[order.company].code + '|' + order.service + '|' + meal.id, { errorCorrectionLevel: 'M' }).modules, [order, meal.id])
  const dots = useMemo(() => Array.from(matrix.data, (dark, i) => dark ? 'M' + (i % matrix.size) + ' ' + Math.floor(i / matrix.size) + 'h1v1h-1z' : '').join(''), [matrix])
  return <div className="qr-label">
    <svg role="img" aria-label={mealName(t, meal) + ' QR'} viewBox={`-4 -4 ${matrix.size + 8} ${matrix.size + 8}`} shapeRendering="crispEdges"><rect x="-4" y="-4" width={matrix.size + 8} height={matrix.size + 8} fill="#fff"/><path d={dots} fill="#1B1146"/></svg>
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
  const [mode, setMode] = useState<'standard' | 'check' | 'blocked' | 'health'>('standard')
  /* The nutrition mode asks the three safety questions before it opens, once
     per session. clear means it opened, blocked means it never will. */
  const [eligibility, setEligibility] = useState<'unknown' | 'clear' | 'blocked'>('unknown')
  const [flags, setFlags] = useState<Partial<Record<Risk, string>>>({})
  const [level, setLevel] = useState('moderate')
  const [plan, setPlan] = useState<{ date: string; breakfast: Selection; lunch: Selection }[]>([])
  /* Day 1 of the plan is the day the mode was switched on, and a plan-based
     order carries the mode fee on top of the meals. */
  const [subscribedOn, setSubscribedOn] = useState('')
  const [fromMode, setFromMode] = useState(false)
  const [dayIndex, setDayIndex] = useState(0)
  const [notice, setNotice] = useState('')
  const [openQr, setOpenQr] = useState<string | null>(null)
  const [askedMonth, setAskedMonth] = useState('')
  const [freshOrder, setFreshOrder] = useState<Order | null>(null)
  const [frame, setFrame] = useState<'mobile' | 'web'>('mobile')
  const [healthNote, setHealthNote] = useState('')

  const normalizedEmployee = employeeId.trim().toUpperCase()
  const record = employees.find(employee => employee.company === company && employee.id === normalizedEmployee)
  const yesConditions = riskFlags.filter(flag => flags[flag] === 'yes')
  /* The safety step is unanswered until the employee answers all three. */
  const answeredAll = riskFlags.every(flag => flags[flag] === 'yes' || flags[flag] === 'no')
  const tier: Tier = record?.tier ?? 'Balanced'
  const ceilings = caps[company][tier]
  const allowed = meals.filter(meal => meal.tier === tier && (meal.price ?? 0) <= ceilings[meal.slot])
  /* The plan rotates through every dish in the tier that fits its ceilings,
     which is exactly the list the cart accepts. Today's stock is checked when
     a day goes into the cart, because a 30-day plan covers days ahead. */
  const planBreakfasts = allowed.filter(meal => meal.slot === 'breakfast')
  const planLunches = allowed.filter(meal => meal.slot === 'lunch')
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
  const mealValue = grossPrice(cartItems)
  const modeFeeAmount = fromMode ? roundMoney(mealValue * modeFee / 100) : 0
  const gross = roundMoney(mealValue + modeFeeAmount)
  const planMealValue = roundMoney(plan.reduce((sum, entry) => sum + (entry.breakfast.meal.price ?? 0) * entry.breakfast.portion + (entry.lunch.meal.price ?? 0) * entry.lunch.portion, 0))
  const planFee = roundMoney(planMealValue * modeFee / 100)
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
  const day = plan[dayIndex] ?? plan[plan.length - 1]

  function add(meal: Meal) {
    setFromMode(false)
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
    if (!day) return
    const choices = planLunches.filter(meal => meal.id !== day.lunch.meal.id && mealState(kitchens, meal) === 'open')
    if (!choices.length) {
      setHealthNote(t('No other lunch in your tier is open right now, so the swap keeps the dish you already have.', 'مفيش غداء تاني في فئتك متاح من مطبخ مفتوح دلوقتي، فالتبديل بيسيب الطبق اللي عندك زي ما هو.'))
      return
    }
    const nextMeal = choices[0]
    const portion = Math.round(day.lunch.meal.calories * day.lunch.portion / nextMeal.calories * 100) / 100
    setPlan(entries => entries.map((entry, index) => index === dayIndex ? { ...entry, lunch: { meal: nextMeal, portion } } : entry))
  }
  function reset() {
    setJoined(false); setName(''); setEmployeeId(''); setConsentAt(''); setAccepted(false); setCart({})
    setPlan([]); setDayIndex(0); setMode('standard'); setEligibility('unknown'); setFlags({}); setNotice('')
    setOpenQr(null); setFreshOrder(null); setAskedMonth(''); setArea('menu'); setProfile(false); setHealthNote('')
    setSubscribedOn(''); setFromMode(false)
  }

  /* One switch, two frames. The screen the employee is on lives in this
     component's state, so flipping between web and mobile keeps the same
     screen, cart and plan instead of starting over at the menu. */
  const frameSwitch = <div className="frame-switch" role="group" aria-label={t('App view', 'عرض التطبيق')}>
    <button type="button" aria-pressed={frame === 'mobile'} onClick={() => setFrame('mobile')}><Smartphone size={13}/>{t('Mobile', 'موبايل')}</button>
    <button type="button" aria-pressed={frame === 'web'} onClick={() => setFrame('web')}><Monitor size={13}/>{t('Web', 'ويب')}</button>
  </div>
  const framed = (inner: ReactNode) => <div className={'employee-background' + (frame === 'web' ? ' web' : '')}>
    {frameSwitch}
    {frame === 'mobile'
      ? <div className="phone"><div className="phone-top"><span/><i/><span/></div><div className="phone-inner">{inner}</div></div>
      : <div className="web-window"><div className="web-bar"><i/><i/><i/><span>{t('FitShift · employee app', 'FitShift · تطبيق الموظف')}</span></div><div className="web-inner">{inner}</div></div>}
  </div>

  if (!joined) return framed(<>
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
  </>)

  return framed(<div className="app-shell">
        <header className="app-head">
          <button type="button" className="avatar" onClick={() => setProfile(value => !value)} aria-expanded={profile} aria-label={t('Open profile', 'افتح الملف الشخصي')}>{initials}</button>
          <div className="who">
            <strong>{record ? employeeName(t, record) : name.trim() || t('Employee', 'موظف')}</strong>
            <span className="tier-pill">{tierName(t, tier)}</span>
          </div>
          <button type="button" className="spent" onClick={() => { setArea('invoices'); setProfile(false) }}>
            <small>{capReached ? t('Credit used up', 'انتهى الرصيد') : t('Credit left this month', 'المتبقي من رصيد الشهر')}</small>
            <b dir="ltr">{money(t, walletBalance)}</b>
          </button>
          <button type="button" className="profile-link" onClick={() => setProfile(value => !value)} aria-label={t('Profile', 'الملف الشخصي')}><UserRound size={17}/></button>
          <div className="meal-times" aria-label={t('Meal times', 'مواعيد الوجبات')}>
            {slots.map(slot => <span key={slot}>{slotName(t, slot)}<b dir="ltr">{slotClock[slot]}</b></span>)}
          </div>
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
            <div><dt>{t('Credit left this month', 'المتبقي من رصيد الشهر')}</dt><dd>{money(t, walletBalance)}</dd></div>
            <div><dt>{t('Consent signed', 'توقيع الموافقة')}</dt><dd dir="ltr">{consentAt ? consentAt.slice(0, 10) : '—'}</dd></div>
          </dl>
          <p className="app-fine">{record ? t('Tier set by HR. Ask them to change it.', 'الفئة تحددها الموارد البشرية. اطلب منهم تغييرها.') : t('No HR record for this ID, so the company default applies.', 'لا يوجد سجل لهذا الرقم، لذلك تُطبق الفئة الافتراضية.')}</p>
          <button type="button" className="button outline block-button" onClick={reset}>{t('Sign out of this demo', 'خروج من هذا العرض')}</button>
        </div>}

        <div className="app-body" key={area}>
          {benefitEnded && <div className="warning" role="status"><CircleAlert size={18}/><span>{t('This benefit ended on', 'انتهت هذه الميزة في')} <b>{formatDate(leftOn, lang)}</b>. {t('No new orders can be placed. Your final invoice covers the meals up to that date and goes out once, in the final payroll run.', 'لا يمكن تقديم طلبات جديدة. فاتورتك النهائية تغطي الوجبات حتى ذلك التاريخ وتُخصم مرة واحدة في مسير الراتب الأخير.')}</span></div>}
          {area === 'menu' && <div className="form-stack">
            <div className="cutoff-strip">{kitchens.map(kitchen => <span className={kitchen.open ? 'cutoff-chip' : 'cutoff-chip shut'} key={kitchen.name}>
              <b>{kitchen.name}</b>
              <small><span dir="ltr">{kitchen.cutoff}</span> · {formatDate(kitchenService(kitchen, now), lang)}</small>
            </span>)}</div>
            {capReached && !benefitEnded && <div className="warning" role="status"><CircleAlert size={18}/><span>{t('Credit used up:', 'انتهى الرصيد:')} <b dir="ltr">{money(t, used)}</b> {t('of', 'من')} <b dir="ltr">{money(t, policy.limit)}</b> {t('used of your monthly credit. It resets next month, and nothing is charged beyond the ceiling.', 'مستخدمة من رصيد الشهر. يتجدد الشهر القادم، ولا يُخصم شيء فوق السقف.')}</span></div>}
            <div className="mode-toggle" role="group" aria-label={t('Menu mode', 'وضع القائمة')}>
              <button type="button" aria-pressed={mode === 'standard'} onClick={() => setMode('standard')}><Utensils size={14}/>{t('My tier menu', 'قائمة فئتي')}</button>
              <button type="button" aria-pressed={mode !== 'standard'} onClick={() => setMode(eligibility === 'clear' ? 'health' : eligibility === 'blocked' ? 'blocked' : 'check')}>{eligibility === 'blocked' ? <Lock size={14}/> : <Sparkles size={14}/>}{t('AI Health Mode', 'التغذية الذكية')}</button>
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
            </> : mode === 'check' ? <div className="form-stack">
              <form className="eligibility-form form-stack" onSubmit={event => {
                event.preventDefault()
                if (!answeredAll) return
                if (riskFlags.some(flag => flags[flag] === 'yes')) { setEligibility('blocked'); setMode('blocked'); setPlan([]); setHealthNote(''); return }
                setEligibility('clear'); setSubscribedOn(delivery.today); setMode('health'); setHealthNote('')
              }}>
                <h5><ShieldCheck size={15}/>{t('Before the nutrition mode opens', 'قبل ما يفتح وضع التغذية الذكية')}</h5>
                <p className="app-fine">{t('The mode builds an automatic meal plan, so it checks three conditions first. Answer all three: it opens only if none of them applies to you.', 'الوضع بيبني خطة وجبات آلية، فبيتأكد من تلات حالات الأول. جاوب على التلاتة: بيفتح بس لو مفيش ولا واحدة فيهم.')}</p>
                <fieldset><legend>{t('Medical safety checks', 'فحوص السلامة الطبية')}</legend>
                  {riskFlags.map(flag => {
                    const value = flags[flag]
                    return <div className={'switch-row' + (value === 'yes' ? ' on' : '')} key={flag}>
                      <span>{riskName(t, flag)}</span>
                      <span className="answer-pair" role="group" aria-label={riskName(t, flag)}>
                        <button type="button" aria-pressed={value === 'no'} onClick={() => setFlags(current => ({ ...current, [flag]: 'no' }))}>{t('No', 'لا')}</button>
                        <button type="button" aria-pressed={value === 'yes'} onClick={() => setFlags(current => ({ ...current, [flag]: 'yes' }))}>{t('Yes', 'نعم')}</button>
                      </span>
                    </div>
                  })}
                </fieldset>
                {!answeredAll && <p className="app-fine" role="status">{t('Answer all three above to check.', 'جاوب على التلاتة فوق عشان نتحقق.')}</p>}
                <button type="submit" className="button primary block-button" disabled={!answeredAll}><ShieldCheck size={16}/>{t('Check and open the mode', 'اتحقق وافتح الوضع')}</button>
                <button type="button" className="button outline block-button" onClick={() => setMode('standard')}>{t('Not now', 'مش دلوقتي')}</button>
              </form>
            </div> : mode === 'blocked' ? <div className="health-block" role="status">
              <span className="lock-badge"><Lock size={17}/></span>
              <div>
                <strong>{t('The nutrition mode stays closed', 'وضع التغذية الذكية مقفول لحسابك')}</strong>
                <p>{t('You answered yes to', 'جاوبت بـ«نعم» على')} <b>{yesConditions.map(condition => riskName(t, condition)).join(' · ')}</b>. {t('An automatic meal plan is not offered with a condition like this, because a qualified dietitian has to review it first, and this demo cannot replace that review.', 'الخطة الآلية مش بتفتح مع حالة زي دي، لأن اختصاصي تغذية لازم يراجعها الأول، والعرض التجريبي مش بديل عن المراجعة دي.')}</p>
                <p>{t('Nothing else changes. Your tier menu, orders, pickup codes and invoices all work as usual.', 'مفيش حاجة تانية اتغيرت. قائمة فئتك والطلبات ورموز الاستلام والفواتير كلها شغالة عادي.')}</p>
                <button type="button" className="button outline block-button" onClick={() => setMode('standard')}><Utensils size={15}/>{t('Back to my tier menu', 'رجوع لقائمة فئتي')}</button>
              </div>
            </div> : <div className="form-stack">
              <form className="health-form form-stack" onInput={() => { setPlan([]); setHealthNote('') }} onSubmit={event => {
                event.preventDefault()
                if (!planBreakfasts.length || !planLunches.length) {
                  setPlan([])
                  setHealthNote(t('No dish in your tier is available from an open kitchen today, so no plan can be built. The tier menu shows what is left.', 'مفيش صنف متاح في فئتك من مطبخ مفتوح النهارده، فمش ممكن نبني خطة. قائمة فئتك بتوضح المتاح.'))
                  return
                }
                const cadence = level === 'mild' ? 3 : level === 'intensive' ? 1 : 2
                const start = subscribedOn || delivery.today
                /* The plan is dated from the subscription day and any day that
                   has already passed drops out of the count. Breakfast changes
                   every `cadence` days and lunch changes daily, so no two
                   neighbouring days read the same unless the tier only has one
                   dish for that slot. */
                const days = Array.from({ length: 30 }, (_, index) => addDays(start, index)).filter(date => date >= delivery.today)
                setPlan(days.map((date, index) => ({
                  date,
                  breakfast: { meal: planBreakfasts[Math.floor(index / cadence) % planBreakfasts.length], portion: 1 },
                  lunch: { meal: planLunches[index % planLunches.length], portion: 1 },
                })))
                setDayIndex(0); setHealthNote('')
              }}>
                <h5><Sparkles size={15}/>{t('AI Health & Weight-Loss Mode', 'وضع التغذية الذكية وإدارة الوزن')}</h5>
                <p className="app-fine">{t('Simulated work-meal plan. Use sample measurements. Clinical review is required before real-world use.', 'خطة وجبات عمل تجريبية. استخدم قياسات وهمية. الاستخدام الفعلي يتطلب مراجعة مختص.')}</p>
                <div className="field-grid"><label>{t('Weight (kg)', 'الوزن (كجم)')}<input name="weight" type="number" min="20" max="400" required/></label><label>{t('Height (cm)', 'الطول (سم)')}<input name="height" type="number" min="80" max="250" required/></label></div>
                <div className="field-label">{t('Plan level', 'مستوى الخطة')}</div>
                <div className="level-pick" role="group" aria-label={t('Plan level', 'مستوى الخطة')}>
                  {([['mild', t('Mild', 'خفيف')], ['moderate', t('Moderate', 'متوسط')], ['intensive', t('Faster pace', 'أسرع وتيرة')]] as const).map(([value, label]) => <button type="button" key={value} aria-pressed={level === value} onClick={() => { setLevel(value); setPlan([]); setHealthNote('') }}>{label}</button>)}
                </div>
                <button type="submit" className="button outline block-button"><Sparkles size={16}/>{t('Generate 30-day sample plan', 'أنشئ خطة تجريبية لـ٣٠ يومًا')}</button>
              </form>
              {healthNote && <p className="warning" role="status">{healthNote}</p>}
              {plan.length > 0 && <div className="health-summary form-stack">
                <div className="plan-head">
                  <strong>{t('Your full plan', 'خطتك كاملة')}</strong>
                  <small>{t('Starts', 'تبدأ')} <b>{formatDate(plan[0].date, lang)}</b> · {plan.length} {t('days', 'يوم')}</small>
                  <small className="plan-fee">{t('AI nutrition mode fee', 'رسوم وضع التغذية الذكية')} +{modeFee}% · {t('adds', 'بتضيف')} <b dir="ltr">{money(t, planFee)}</b> {t('over the whole plan', 'على الخطة كلها')}</small>
                </div>
                <p className="app-fine plan-note">{t('Demo example only: not medical advice, not a health clearance, and not a dietitian review. A real plan is reviewed by a qualified dietitian.', 'دي خطة تجريبية للعرض فقط: مش نصيحة طبية، ولا موافقة صحية، ولا مراجعة من اختصاصي تغذية. أي خطة حقيقية بيراجعها اختصاصي تغذية مؤهل.')}</p>
                <div className="plan-list" role="table" aria-label={t('Full meal plan', 'الخطة الكاملة')}>
                  {plan.map((entry, index) => {
                    const kcal = Math.round([entry.breakfast, entry.lunch].reduce((sum, item) => sum + item.meal.calories * item.portion, 0))
                    const protein = Math.round([entry.breakfast, entry.lunch].reduce((sum, item) => sum + item.meal.protein * item.portion, 0))
                    return <div className={'plan-row' + (index === dayIndex ? ' current' : '')} role="row" key={entry.date}>
                      <span className="plan-date"><b>{formatDate(entry.date, lang)}</b><small>{t('Day', 'يوم')} {index + 1}</small></span>
                      <span className="plan-meals">
                        <span><small>{slotName(t, 'breakfast')}</small>{mealName(t, entry.breakfast.meal)} <b dir="ltr">{money(t, (entry.breakfast.meal.price ?? 0) * entry.breakfast.portion)}</b></span>
                        <span><small>{slotName(t, 'lunch')}</small>{mealName(t, entry.lunch.meal)} <b dir="ltr">{money(t, (entry.lunch.meal.price ?? 0) * entry.lunch.portion)}</b></span>
                      </span>
                      <span className="plan-macros"><b dir="ltr">{kcal}</b>{t('kcal', 'ك.س')}<small dir="ltr">{protein} g</small></span>
                    </div>
                  })}
                </div>
                <label>{t('Jump to a day', 'روح ليوم')}<select value={dayIndex} onChange={event => setDayIndex(Number(event.target.value))}>{plan.map((entry, index) => <option value={index} key={entry.date}>{t('Day', 'يوم')} {index + 1} · {formatDate(entry.date, lang)}</option>)}</select></label>
                {day && <div className="macro-grid" aria-live="polite">{['calories', 'protein', 'carbs', 'fat'].map((key, i) => <span key={key}><b>{Math.round([day.breakfast, day.lunch].reduce((sum, entry) => sum + (entry.meal as unknown as Record<string, number>)[key] * entry.portion, 0))}</b>{[t('kcal', 'ك.س'), t('Protein g', 'بروتين جم'), t('Carbs g', 'كربوهيدرات جم'), t('Fat g', 'دهون جم')][i]}</span>)}</div>}
                <div className="button-row">
                  <button className="button outline" type="button" onClick={macroSwap}><RotateCcw size={15}/>{t('Smart Macro-Swap', 'التبديل الذكي')}</button>
                  <button className="button primary" type="button" onClick={() => {
                    if (!day) return
                    /* A dish the kitchen has sold out today is swapped for the
                       other dish in the same window rather than blocking the day. */
                    const openIn = (meal: Meal) => mealState(kitchens, meal) === 'open' ? meal : allowed.find(entry => entry.slot === meal.slot && mealState(kitchens, entry) === 'open')
                    const breakfast = openIn(day.breakfast.meal)
                    const lunch = openIn(day.lunch.meal)
                    if (!breakfast || !lunch) { setHealthNote(t('No dish in this window is available from an open kitchen right now, so the day was not added.', 'مفيش صنف متاح في الميعاد ده من مطبخ مفتوح دلوقتي، فاليوم ما اتضافش.')); return }
                    const swapped = breakfast.id !== day.breakfast.meal.id || lunch.id !== day.lunch.meal.id
                    setCart({ [breakfast.id]: 1, [lunch.id]: 1 }); setFromMode(true); setMode('standard'); setHealthNote('')
                    setNotice(swapped ? t('One dish on that day is sold out today, so it was swapped for another dish in the same window. The plan keeps the dish and the order carries the swap.', 'صنف في اليوم ده نفد النهارده، فاتبدل بصنف تاني في نفس الميعاد. الخطة زي ما هي والطلب فيه البديل.') : '')
                  }}>{t('Add day to my order', 'أضف اليوم لطلبي')}</button>
                </div>
                <p className="app-fine">{t('The plan starts on the day the mode was switched on, so nothing is counted before it. The mode fee is added on the meal value when the plan goes into the cart.', 'الخطة بتبدأ من يوم ما فعّلت الوضع، فمفيش أيام بتتحسب قبله. ورسوم الوضع بتتضاف على قيمة الوجبات لما الخطة تدخل السلة.')}</p>
              </div>}
            </div>}
            {notice && <p className="warning" role="status">{notice}</p>}
            {ordered && <p className="warning">{t('You already have an order for this service date.', 'لديك طلب لهذا التاريخ بالفعل.')}</p>}
            {gross > available && <p className="warning">{t('This order is larger than the wallet balance left.', 'هذا الطلب أكبر من رصيد المحفظة المتبقي.')}</p>}
            {cartBlocked && <p className="warning">{t('A kitchen on this order is closed or sold out. Remove that item to confirm.', 'مطبخ في هذا الطلب مغلق أو صنفه نفد. احذف الصنف للتأكيد.')}</p>}
            {fromMode && <div className="fee-break">
              <span>{t('Meal value', 'قيمة الوجبات')}<b dir="ltr">{money(t, mealValue)}</b></span>
              <span>{t('AI nutrition mode fee', 'رسوم وضع التغذية الذكية')} +{modeFee}%<b dir="ltr">{money(t, modeFeeAmount)}</b></span>
              <span className="fee-total">{t('Total before confirm', 'الإجمالي قبل التأكيد')}<b dir="ltr">{money(t, gross)}</b></span>
            </div>}
            <div className="cart-bar">
              <span><strong>{cartCount} {cartCount === 1 ? t('item', 'صنف') : t('items', 'أصناف')}</strong><small>{t('Deducted from salary at month end', 'يُخصم من الراتب نهاية الشهر')}</small></span>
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
                <div><dt>{t('Meal value this month', 'قيمة وجبات الشهر')}</dt><dd dir="ltr">{money(t, toDate.gross)}</dd></div>
                <div><dt>{t('Funded by the company', 'الممول من الشركة')} · {policy.subsidy}%</dt><dd dir="ltr">{money(t, toDate.support)}</dd></div>
                <div><dt>{t('Deducted from your salary at month end', 'يُخصم من راتبك نهاية الشهر')}</dt><dd dir="ltr">{money(t, toDate.share)}</dd></div>
                <div className="strong"><dt>{t('Credit left this month', 'المتبقي من رصيد الشهر')}</dt><dd dir="ltr">{money(t, toDate.balance)}</dd></div>
              </dl>
              <small>{t('Your share is deducted from your salary at the end of the month. Nothing is paid in advance.', 'تُخصم حصتك من راتبك في نهاية الشهر. لا يُدفع شيء مقدمًا.')}</small>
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
            <p className="app-fine">{t('Your credit is what you can order this month. Whatever you spend is deducted from your salary at month end, never in advance. Every figure here is fictional demo data stored in this browser.', 'رصيدك هو ما يمكنك طلبه هذا الشهر. ما تنفقه يُخصم من راتبك في نهاية الشهر، وليس مقدمًا. كل رقم هنا بيانات تجريبية وهمية محفوظة في هذا المتصفح.')}</p>
          </div>}
        </div>

        <nav className="app-nav" aria-label={t('Employee app sections', 'أقسام تطبيق الموظف')}>
          <button type="button" aria-selected={area === 'menu'} className={area === 'menu' ? 'active' : ''} onClick={() => { setArea('menu'); setProfile(false) }}><Utensils size={17}/>{t('Menu', 'القائمة')}</button>
          <button type="button" aria-selected={area === 'orders'} className={area === 'orders' ? 'active' : ''} onClick={() => { setArea('orders'); setProfile(false) }}><QrCode size={17}/>{t('Orders', 'الطلبات')}</button>
          <button type="button" aria-selected={area === 'invoices'} className={area === 'invoices' ? 'active' : ''} onClick={() => { setArea('invoices'); setProfile(false) }}><Receipt size={17}/>{t('Invoices', 'الفواتير')}</button>
        </nav>
  </div>)
}

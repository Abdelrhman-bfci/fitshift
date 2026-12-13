import { useState } from 'react'
import { ArrowRight, Building2, Check, ChevronRight, ClipboardCheck, Copy, Download, LayoutDashboard, Link2, LogOut, ShieldCheck, Smartphone, Store, UserMinus, Users, Wallet } from 'lucide-react'
import { companies, companyName, companyInvoiceRows, employeeInvoice, exportCsv, formatDate, invitationUrl, invoiceAmount, mealKitchen, mealName, money, monthLabel, monthMoney, monthOf, roundMoney, tierName, tiers } from '../model'
import type { Commercial, Company, CompanyCaps, Employee, Invite, Lang, Order, Policies, Tier, Translate } from '../model'

type Props = {
  t: Translate; lang: Lang; policy: Policies; setPolicy: (value: Policies) => void
  caps: CompanyCaps; setCaps: (value: CompanyCaps) => void
  employees: Employee[]; setEmployees: (value: Employee[]) => void
  orders: Order[]; month: string; openInvite: (invite: Invite) => void
  commercial: Commercial; setCommercial: (value: Commercial) => void
}

type Tab = 'dashboard' | 'money' | 'employees' | 'tiers' | 'invoices' | 'invite'

export default function CompanyLoginPortal({ t, lang, policy, setPolicy, caps, setCaps, employees, setEmployees, orders, month, openInvite, commercial, setCommercial }: Props) {
  const [company, setCompany] = useState<Company | null>(null)
  const [tab, setTab] = useState<Tab>('dashboard')
  const [selected, setSelected] = useState<string[]>([])
  const [bulkTier, setBulkTier] = useState<Tier>('Balanced')
  const [invoiceMonth, setInvoiceMonth] = useState(month)
  const [invoiceEmployee, setInvoiceEmployee] = useState('')
  const [limit, setLimit] = useState('')
  const [subsidy, setSubsidy] = useState('')
  const [invite, setInvite] = useState<Invite | null>(null)
  const [copied, setCopied] = useState(false)
  const [notice, setNotice] = useState('')

  function login(id: Company) {
    setLimit(String(policy[id].limit)); setSubsidy(String(policy[id].subsidy)); setCompany(id)
    setInvite(null); setCopied(false); setSelected([]); setTab('dashboard'); setNotice('')
    setInvoiceMonth(month); setInvoiceEmployee(employees.find(employee => employee.company === id)?.id ?? '')
  }

  if (!company) return <div className="portal-panel login-panel">
    <div className="login-art"><span className="login-icon"><Building2 size={32}/></span>
      <h3>{t('A simpler meal benefit.', 'ميزة وجبات أبسط.')}</h3>
      <p>{t('Set each employee’s tier and caps, watch the subscriptions, and close the month with one invoice per employee.', 'حدد فئة كل موظف وسقوفه، وتابع الاشتراكات، وأقفل الشهر بفاتورة لكل موظف.')}</p>
      <div><ShieldCheck size={16}/>{t('Capped payroll deductions', 'خصومات بسقف محدد')}</div>
    </div>
    <div className="login-content">
      <h3>{t('Company HR Login', 'دخول الموارد البشرية')}</h3>
      <p>{t('Choose a demo company to open its dashboard.', 'اختر شركة تجريبية لفتح لوحة التحكم.')}</p>
      {(Object.keys(companies) as Company[]).map(id => <button type="button" className="company-choice" key={id} onClick={() => login(id)}>
        <span className="role-icon">{id === 'nile' ? <Building2 size={21}/> : <Wallet size={21}/>}</span>
        <span><strong>{companyName(t, id)}</strong><small>{t(companies[id].location, companies[id].locationAr)}</small></span><ChevronRight className="choice-arrow" size={19}/>
      </button>)}
    </div>
  </div>

  const staff = employees.filter(employee => employee.company === company)
  const active = staff.filter(employee => !employee.left)
  const leavers = staff.filter(employee => employee.left)
  const caps_ = caps[company]
  const monthRows = companyInvoiceRows(orders, employees, company, invoiceMonth, policy[company].subsidy)
  const monthTotals = {
    gross: roundMoney(monthRows.reduce((sum, row) => sum + row.gross, 0)),
    deduction: roundMoney(monthRows.reduce((sum, row) => sum + row.deduction, 0)),
    orders: monthRows.reduce((sum, row) => sum + row.count, 0),
  }
  const current = employeeInvoice(orders, company, invoiceEmployee, invoiceMonth, policy[company].subsidy)
  const chosen = employees.find(employee => employee.id === invoiceEmployee && employee.company === company)
  const url = invite ? invitationUrl(invite) : ''
  const allSelected = staff.length > 0 && selected.length === staff.length

  function toggleAll() {
    setSelected(allSelected ? [] : staff.map(employee => employee.id))
  }
  function toggle(id: string) {
    setSelected(selected.includes(id) ? selected.filter(entry => entry !== id) : [...selected, id])
  }
  function setTier(id: string, tier: Tier) {
    setEmployees(employees.map(employee => employee.id === id && employee.company === company ? { ...employee, tier } : employee))
  }
  function applyBulk() {
    setEmployees(employees.map(employee => selected.includes(employee.id) && employee.company === company ? { ...employee, tier: bulkTier } : employee))
    setNotice(t('Tier updated for ' + selected.length + ' employees.', 'تم تحديث الفئة لـ ' + selected.length + ' موظفًا.'))
    setSelected([])
  }
  function setCap(tier: Tier, slot: 'breakfast' | 'lunch', value: string) {
    const next = Math.max(0, Math.min(5000, Number(value) || 0))
    setCaps({ ...caps, [company!]: { ...caps_, [tier]: { ...caps_[tier], [slot]: roundMoney(next) } } })
  }

  const tierSplit = tiers.map(tier => ({ tier, count: active.filter(employee => employee.tier === tier).length }))
  const kitchens = new Map<string, number>()
  orders.filter(order => order.company === company && monthOf(order.service) === invoiceMonth).forEach(order => {
    order.selections.forEach(selection => {
      const name = mealKitchen(selection.meal)
      kitchens.set(name, roundMoney((kitchens.get(name) ?? 0) + selection.portion))
    })
  })
  const kitchenRows = [...kitchens.entries()].sort((a, b) => b[1] - a[1])
  const totalMeals = roundMoney(kitchenRows.reduce((sum, [, meals]) => sum + meals, 0))
  const busiest = kitchenRows[0]
  const average = active.length ? roundMoney(monthTotals.deduction / active.length) : 0
  const flow = monthMoney(orders, employees, company, invoiceMonth, policy[company].subsidy, commercial, policy[company].limit)
  const payoutRows = [...orders.filter(order => order.company === company && monthOf(order.service) === invoiceMonth)
    .flatMap(order => order.selections.map(selection => ({ kitchen: mealKitchen(selection.meal), value: invoiceAmount(selection.meal, selection.portion), portion: selection.portion })))
    .reduce((rows, entry) => {
      const row = rows.get(entry.kitchen) ?? { kitchen: entry.kitchen, meals: 0, value: 0 }
      row.meals = roundMoney(row.meals + entry.portion); row.value = roundMoney(row.value + entry.value)
      rows.set(entry.kitchen, row); return rows
    }, new Map<string, { kitchen: string; meals: number; value: number }>()).values()]
    .sort((a, b) => b.value - a.value)

  const tabs: [Tab, string, typeof Users][] = [
    ['dashboard', t('Dashboard', 'اللوحة'), LayoutDashboard],
    ['money', t('Money', 'المال'), Wallet],
    ['employees', t('Employees', 'الموظفون'), Users],
    ['tiers', t('Tiers & caps', 'الفئات والسقوف'), ShieldCheck],
    ['invoices', t('Invoices', 'الفواتير'), ClipboardCheck],
    ['invite', t('Invite link', 'رابط الدعوة'), Link2],
  ]

  return <div className="portal-panel dashboard">
    <div className="dashboard-title"><span className="role-icon"><Building2 size={24}/></span>
      <div><h3>{companyName(t, company)}</h3><p>{t('Company HR Dashboard · ' + staff.length + ' subscribed employees', 'لوحة الموارد البشرية · ' + staff.length + ' موظفًا مشتركًا')}</p></div>
      <button type="button" className="button outline" onClick={() => setCompany(null)}><LogOut size={17}/>{t('Switch company', 'بدّل الشركة')}</button>
    </div>

    <div className="hr-tabs" role="tablist" aria-label={t('HR sections', 'أقسام الموارد البشرية')}>
      {tabs.map(([id, label, Icon]) => <button type="button" role="tab" key={id} aria-selected={tab === id} className={tab === id ? 'active' : ''} onClick={() => { setTab(id); setNotice('') }}>
        <Icon size={16}/>{label}
      </button>)}
    </div>

    {tab === 'dashboard' && <div className="inner-panel">
      <div className="panel-title"><h4><LayoutDashboard size={18}/>{t('This month at a glance', 'نظرة على الشهر')}</h4>
        <input className="payroll-month" type="month" dir="ltr" aria-label={t('Dashboard month', 'شهر اللوحة')} value={invoiceMonth} onChange={event => setInvoiceMonth(event.target.value || month)}/>
      </div>
      <div className="stat-grid">
        <div className="stat-card"><small>{t('Subscribers', 'المشتركون')}</small><strong dir="ltr">{active.length}</strong><span>{leavers.length ? t(leavers.length + ' left this month', leavers.length + ' غادر هذا الشهر') : t('on the meal benefit', 'في ميزة الوجبات')}</span></div>
        <div className="stat-card"><small>{t('Orders', 'الطلبات')}</small><strong dir="ltr">{monthTotals.orders}</strong><span>{monthLabel(lang, invoiceMonth)}</span></div>
        <div className="stat-card"><small>{t('Pre-funded this month', 'ممول مقدمًا هذا الشهر')}</small><strong dir="ltr">{money(t, flow.collected)}</strong><span>{policy[company].subsidy}% {t('company support', 'دعم الشركة')}</span></div>
        <div className="stat-card"><small>{t('Average spent per employee', 'متوسط المصروف للموظف')}</small><strong dir="ltr">{money(t, active.length ? roundMoney(flow.spent / active.length) : 0)}</strong><span>{t('of', 'من')} {money(t, policy[company].limit)} {t('wallet', 'محفظة')}</span></div>
      </div>
      <div className="dash-split">
        <div className="dash-block">
          <h4><ShieldCheck size={16}/>{t('Tier split', 'توزيع الفئات')}</h4>
          {tierSplit.map(({ tier, count }) => <div className="split-row" key={tier}>
            <span>{tierName(t, tier)}</span>
            <div className="split-track"><i style={{ width: (staff.length ? Math.round(count / staff.length * 100) : 0) + '%' }}/></div>
            <b dir="ltr">{count}</b>
          </div>)}
        </div>
        <div className="dash-block">
          <h4><Store size={16}/>{t('Busiest kitchen', 'أكثر مطبخ طلبًا')}</h4>
          {busiest ? <>
            <strong className="dash-hero">{busiest[0]}</strong>
            <p>{t('busiest of', 'الأكثر طلبًا من')} {Number(totalMeals.toFixed(2))} {t('meals this month', 'وجبة هذا الشهر')}</p>
            {kitchenRows.map(([name, meals]) => {
              const share = totalMeals ? Math.round(meals / totalMeals * 100) : 0
              return <div className="split-row" key={name}>
                <span>{name}</span>
                <div className="split-track"><i style={{ width: Math.max(2, share) + '%' }}/></div>
                <b dir="ltr">{share}%</b>
              </div>
            })}
          </> : <p className="empty">{t('No meals billed in this month yet.', 'لا توجد وجبات مفوترة في هذا الشهر بعد.')}</p>}
          <p className="app-fine">{t('Every figure is fictional demo data stored in this browser.', 'كل الأرقام بيانات تجريبية وهمية محفوظة في هذا المتصفح.')}</p>
        </div>
      </div>
      <p className="app-fine">{t('Figures follow the month above and update the moment you change a tier or place an order.', 'الأرقام تتبع الشهر المحدد وتتحدث فور تغيير فئة أو تسجيل طلب.')}</p>
    </div>}

    {tab === 'money' && <div className="inner-panel">
      <div className="panel-title"><h4><Wallet size={18}/>{t('Money flow', 'حركة المال')}</h4>
        <input className="payroll-month" type="month" dir="ltr" aria-label={t('Money month', 'شهر المال')} value={invoiceMonth} onChange={event => setInvoiceMonth(event.target.value || month)}/>
      </div>
      <div className="stat-grid five">
        <div className="stat-card"><small>{t('Company pre-funds the month', 'الشركة تمول الشهر مقدمًا')}</small><strong dir="ltr">{money(t, flow.collected)}</strong><span>{t('support + employees’ expected share', 'الدعم + حصة الموظفين المتوقعة')}</span></div>
        <div className="stat-card"><small>{t('Company support', 'دعم الشركة')}</small><strong dir="ltr">{money(t, flow.support)}</strong><span>{policy[company].subsidy}% {t('paid by the company', 'تدفعها الشركة')}</span></div>
        <div className="stat-card"><small>{t('Employee top-ups', 'شحن الموظفين')}</small><strong dir="ltr">{money(t, flow.topUp)}</strong><span>{roundMoney(100 - policy[company].subsidy)}% {t('from payroll on the 1st', 'من الراتب في أول الشهر')}</span></div>
        <div className="stat-card"><small>{t('Spent by employees', 'مصروف الموظفين')}</small><strong dir="ltr">{money(t, flow.spent)}</strong><span>{monthTotals.orders} {t('orders billed', 'طلبًا مفوترًا')}</span></div>
        <div className="stat-card"><small>{t('Unspent at settlement', 'غير مصروف عند التسوية')}</small><strong dir="ltr">{money(t, flow.unspent)}</strong><span>{t('returned when the month closes', 'يُرد عند إقفال الشهر')}</span></div>
      </div>
      <div className="dash-split">
        <div className="dash-block">
          <h4><Store size={16}/>{t('What each kitchen is paid', 'ما يُدفع لكل مطبخ')}</h4>
          {payoutRows.length ? <div className="settle-table">
            <div className="settle-head"><span>{t('Kitchen', 'المطبخ')}</span><span>{t('Meals', 'الوجبات')}</span><span>{t('Meal value', 'قيمة الوجبات')}</span><span>{t('Paid', 'المدفوع')}</span></div>
            {payoutRows.map(row => <div className="settle-row" key={row.kitchen}>
              <span>{row.kitchen}</span><b dir="ltr">{Number(row.meals.toFixed(2))}</b><b dir="ltr">{money(t, row.value)}</b><b dir="ltr">{money(t, roundMoney(row.value * (100 - commercial.commission) / 100))}</b>
            </div>)}
            <div className="settle-row total"><span>{t('Total', 'الإجمالي')}</span><b dir="ltr">{Number(payoutRows.reduce((sum, row) => sum + row.meals, 0).toFixed(2))}</b><b dir="ltr">{money(t, flow.spent)}</b><b dir="ltr">{money(t, flow.kitchenNet)}</b></div>
          </div> : <p className="empty">{t('No meals billed in this month yet.', 'لا توجد وجبات مفوترة في هذا الشهر بعد.')}</p>}
          <p className="app-fine">{t('Kitchens are paid weekly, net of commission. With the company pre-funding the month, that money is already in hand; without it, FitShift carries the gap until settlement.', 'تُدفع للمطابخ أسبوعيًا بعد العمولة. مع تمويل الشركة المسبق يكون المال متاحًا، وبدونه تتحمل FitShift الفرق حتى التسوية.')}</p>
          <div className="carry-note"><strong>{t('If a company refuses to pre-fund', 'إذا رفضت الشركة التمويل المسبق')}</strong><span>{t('FitShift carries up to', 'تتحمل FitShift حتى')} <b dir="ltr">{money(t, flow.collected)}</b> {t('until the month-end settlement, when the employee share comes out of payroll and the company is invoiced.', 'حتى تسوية نهاية الشهر، حيث تُخصم حصة الموظف من الرواتب وتُفوتر الشركة.')}</span></div>
          <div className="revenue-line"><span>{t('FitShift revenue', 'إيراد FitShift')}</span><b dir="ltr">{money(t, flow.revenue)}</b><small>{money(t, flow.kitchenFee)} {t('commission +', 'عمولة +')} {money(t, flow.subscription)} {t('subscriptions', 'اشتراكات')}</small></div>
        </div>
        <div className="dash-block">
          <h4><Wallet size={16}/>{t('Commercial parameters', 'المعاملات التجارية')}</h4>
          <div className="param-row">
            <label>{t('Kitchen commission %', 'عمولة المطابخ %')}<input type="number" min="0" max="100" step="0.5" value={commercial.commission} onChange={event => setCommercial({ ...commercial, commission: Math.max(0, Math.min(100, Number(event.target.value) || 0)) })}/></label>
            <label>{t('Subscription per employee (EGP/month)', 'اشتراك لكل موظف (ج.م./شهر)')}<input type="number" min="0" max="5000" step="1" value={commercial.seatFee} onChange={event => setCommercial({ ...commercial, seatFee: Math.max(0, Math.min(5000, Number(event.target.value) || 0)) })}/></label>
            <label>{t('Company support % (set in Invite link)', 'دعم الشركة % (يُضبط في رابط الدعوة)')}<input type="number" value={policy[company].subsidy} readOnly/></label>
          </div>
          <p className="app-fine">{t('The meal value splits into company support and payroll deductions, and the kitchens are paid that value minus commission. FitShift earns the commission plus the subscription fee.', 'قيمة الوجبات تنقسم إلى دعم الشركة وخصومات الرواتب، وتُدفع للمطابخ هذه القيمة بعد العمولة. وتحقق FitShift العمولة مضافًا إليها رسوم الاشتراك.')}</p>
        </div>
      </div>
      <p className="app-fine">{t('Fictional demo data in this browser. No real invoice, payout or payroll file is created.', 'بيانات تجريبية وهمية في هذا المتصفح. لا تُنشأ فاتورة أو دفعة أو ملف رواتب حقيقي.')}</p>
    </div>}

    {tab === 'employees' && <div className="inner-panel">
      <div className="panel-title"><h4><Users size={18}/>{t('Subscribed employees', 'الموظفون المشتركون')}</h4><span>{t('Tier is set per employee', 'الفئة تُحدد لكل موظف')}</span></div>
      {selected.length > 0 && <div className="bulk-bar">
        <strong>{selected.length} {t('selected', 'محدد')}</strong>
        <label>{t('Change tier to', 'غيّر الفئة إلى')}<select value={bulkTier} onChange={event => setBulkTier(event.target.value as Tier)}>{tiers.map(tier => <option key={tier} value={tier}>{tierName(t, tier)}</option>)}</select></label>
        <button type="button" className="button primary" onClick={applyBulk}>{t('Apply to selected', 'طبّق على المحدد')}</button>
        <button type="button" className="button outline" onClick={() => setSelected([])}>{t('Clear', 'إلغاء التحديد')}</button>
      </div>}
      <div className="table-wrap"><table className="emp-table">
        <thead><tr>
          <th className="tick"><input type="checkbox" checked={allSelected} onChange={toggleAll} aria-label={t('Select all employees', 'تحديد كل الموظفين')}/></th>
          <th>{t('Employee', 'الموظف')}</th><th>{t('Tier', 'الفئة')}</th><th>{t('Joined', 'الانضمام')}</th><th>{t('This month', 'هذا الشهر')}</th>
        </tr></thead>
        <tbody>{staff.map(employee => {
          const invoice = employeeInvoice(orders, company, employee.id, month, policy[company].subsidy)
          return <tr key={employee.id} className={selected.includes(employee.id) ? 'picked' : ''}>
            <td className="tick"><input type="checkbox" checked={selected.includes(employee.id)} onChange={() => toggle(employee.id)} aria-label={employee.name}/></td>
            <td>{employee.name}<small dir="ltr">{employee.id}</small>{employee.left && <small className="left-pill">{t('Left', 'غادر')} {formatDate(employee.left, lang)}</small>}</td>
            <td><select value={employee.tier} aria-label={t('Tier for', 'فئة') + ' ' + employee.name} onChange={event => setTier(employee.id, event.target.value as Tier)}>{tiers.map(tier => <option key={tier} value={tier}>{tierName(t, tier)}</option>)}</select></td>
            <td><small>{formatDate(employee.joined, lang)}</small></td>
            <td>{money(t, invoice.deduction)}<small>{invoice.count} {t('meals', 'وجبة')}</small></td>
          </tr>
        })}</tbody>
      </table></div>
      {leavers.length > 0 && <div className="leaver-note">
        <strong><UserMinus size={16}/>{t('Left mid-month', 'غادر خلال الشهر')}</strong>
        {leavers.map(employee => {
          const invoice = employeeInvoice(orders, company, employee.id, month, policy[company].subsidy)
          return <p key={employee.id}><b>{employee.name}</b> · <span dir="ltr">{employee.id}</span> — {t('left on', 'غادر في')} {formatDate(employee.left!, lang)}. {t('Meals up to that date', 'الوجبات حتى ذلك التاريخ')}: {invoice.count} · <b>{money(t, invoice.deduction)}</b>. {t('Deducted once in the final payroll run. Nothing after that date is billed and the subscription is not renewed.', 'تُخصم مرة واحدة في مسير الراتب الأخير. لا شيء بعد ذلك التاريخ ولا يُجدد الاشتراك.')}</p>
        })}
      </div>}
      {notice && <p className="success-text" role="status">{notice}</p>}
    </div>}

    {tab === 'tiers' && <div className="inner-panel">
      <div className="panel-title"><h4><ShieldCheck size={18}/>{t('Tier ceilings', 'سقوف الفئات')}</h4><span>{t('Applies to every employee on that tier', 'تُطبق على كل موظف في الفئة')}</span></div>
      <div className="tier-rows">{tiers.map(tier => <div className="tier-row" key={tier}>
        <strong>{tierName(t, tier)}</strong>
        <label>{t('Max breakfast (EGP)', 'أقصى إفطار (ج.م.)')}<input type="number" min="0" max="5000" step="1" value={caps_[tier].breakfast} onChange={event => setCap(tier, 'breakfast', event.target.value)}/></label>
        <label>{t('Max lunch (EGP)', 'أقصى غداء (ج.م.)')}<input type="number" min="0" max="5000" step="1" value={caps_[tier].lunch} onChange={event => setCap(tier, 'lunch', event.target.value)}/></label>
        <span className="tier-count">{staff.filter(employee => employee.tier === tier).length} {t('employees', 'موظف')}</span>
      </div>)}</div>
      <p className="app-fine">{t('The employee menu only shows items inside their tier and under these ceilings. Changes apply immediately.', 'قائمة الموظف تعرض فقط أصناف فئته وداخل هذه السقوف. التغييرات تُطبق فورًا.')}</p>
    </div>}

    {tab === 'invoices' && <div className="inner-panel">
      <div className="panel-title"><h4><ClipboardCheck size={18}/>{t('Monthly invoices', 'الفواتير الشهرية')}</h4>
        <input className="payroll-month" type="month" dir="ltr" aria-label={t('Invoice month', 'شهر الفاتورة')} value={invoiceMonth} onChange={event => setInvoiceMonth(event.target.value || month)}/>
      </div>
      <div className="invoice-summary">
        <div><small>{t('Month', 'الشهر')}</small><strong>{monthLabel(lang, invoiceMonth)}</strong></div>
        <div><small>{t('Meals billed', 'وجبات مفوترة')}</small><strong>{monthTotals.orders}</strong></div>
        <div><small>{t('Gross', 'الإجمالي')}</small><strong>{money(t, monthTotals.gross)}</strong></div>
        <div><small>{t('Payroll deduction', 'خصم الرواتب')}</small><strong>{money(t, monthTotals.deduction)}</strong></div>
      </div>
      <div className="invoice-pick">
        <label>{t('Employee invoice', 'فاتورة موظف')}<select value={invoiceEmployee} onChange={event => setInvoiceEmployee(event.target.value)}>
          {staff.map(employee => <option key={employee.id} value={employee.id}>{employee.name} · {employee.id}</option>)}
        </select></label>
        <button className="button primary" type="button" onClick={() => exportCsv([
          ['Employee ID', 'Employee name', 'Tier', 'Meals', 'Gross (EGP)', 'Payroll deduction (EGP)', 'Month'],
          ...monthRows.map(row => [row.employee.id, row.employee.name, tierName(t, row.employee.tier), row.count, row.gross, row.deduction, invoiceMonth]),
        ], 'fitshift-invoices-' + companies[company].code + '-' + invoiceMonth + '.csv')}><Download size={16}/>{t('Export every invoice (CSV)', 'تصدير كل الفواتير (CSV)')}</button>
      </div>
      {chosen ? <div className="table-wrap"><table>
        <thead><tr><th>{t('Date', 'التاريخ')}</th><th>{t('Meals', 'الوجبات')}</th><th>{t('Gross', 'الإجمالي')}</th><th>{t('Deduction', 'الخصم')}</th></tr></thead>
        <tbody>
          {current.lines.length ? current.lines.map(line => <tr key={line.order.id}>
            <td dir="ltr">{line.order.service}</td>
            <td>{line.order.selections.map(selection => mealName(t, selection.meal)).join(' · ')}</td>
            <td>{money(t, line.order.gross)}</td><td>{money(t, line.deduction)}</td>
          </tr>) : <tr><td colSpan={4}>{t('No orders in this month for this employee.', 'لا توجد طلبات لهذا الموظف في هذا الشهر.')}</td></tr>}
          <tr className="total-row"><td colSpan={2}>{chosen.name} · {monthLabel(lang, invoiceMonth)}</td><td>{money(t, current.gross)}</td><td>{money(t, current.deduction)}</td></tr>
        </tbody>
      </table></div> : <p className="empty">{t('Choose an employee to open their invoice.', 'اختر موظفًا لعرض فاتورته.')}</p>}
    </div>}

    {tab === 'invite' && <div className="inner-panel form-stack">
      <h4><Link2 size={18}/>{t('Employee invitation', 'دعوة الموظفين')}</h4>
      <div className="field-grid">
        <label>{t('Monthly credit limit (EGP)', 'سقف الخصم الشهري (ج.م.)')}<input type="number" required min="1" max="100000" step="0.01" value={limit} onChange={event => { setLimit(event.target.value); setInvite(null) }}/></label>
        <label>{t('Company subsidy %', 'نسبة دعم الشركة %')}<input type="number" required min="0" max="100" step="0.01" value={subsidy} onChange={event => { setSubsidy(event.target.value); setInvite(null) }}/></label>
      </div>
      <div className="button-row">
        <button className="button primary" type="button" onClick={() => {
          const next = { limit: roundMoney(Number(limit)), subsidy: roundMoney(Number(subsidy)) }
          setPolicy({ ...policy, [company]: next }); setInvite({ company, policy: next }); setCopied(false)
        }}><Link2 size={17}/>{t('Generate invite link', 'أنشئ رابط الدعوة')}</button>
      </div>
      {invite && <div className="invite-box">
        <label>{t('Employee invite link', 'رابط دعوة الموظف')}<input dir="ltr" readOnly value={url} onFocus={event => event.currentTarget.select()}/></label>
        <div className="button-row"><button type="button" className="button outline" onClick={async () => {
          try { await navigator.clipboard.writeText(url); setCopied(true) }
          catch { const input = document.querySelector<HTMLInputElement>('.invite-box input'); input?.focus(); input?.select() }
        }}>{copied ? <Check size={16}/> : <Copy size={16}/>} {copied ? t('Copied', 'تم النسخ') : t('Copy', 'نسخ')}</button>
        <button className="button ink" type="button" onClick={() => openInvite(invite)}><Smartphone size={16}/>{t('Open the employee app', 'افتح تطبيق الموظف')}<ArrowRight size={16}/></button></div>
      </div>}
      <p className="app-fine">{t('Demo only. Every name, invoice and deduction on this page is fictional sample data stored in this browser.', 'عرض تجريبي فقط. كل الأسماء والفواتير والخصومات هنا بيانات وهمية محفوظة في هذا المتصفح.')}</p>
    </div>}
  </div>
}

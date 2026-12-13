import { useState } from 'react'
import { ArrowRight, Building2, ChartNoAxesCombined, Check, ChevronRight, ClipboardCheck, Copy, Download, Link2, LogOut, ShieldCheck, Smartphone } from 'lucide-react'
import { companies, companyName, exportCsv, invitationUrl, money, roundMoney } from '../model'
import type { Company, Invite, Order, Policies, Translate } from '../model'

type Props = {
  t: Translate; policy: Policies; setPolicy: (value: Policies) => void
  orders: Order[]; month: string; openInvite: (invite: Invite) => void
}

export default function CompanyLoginPortal({ t, policy, setPolicy, orders, month, openInvite }: Props) {
  const [company, setCompany] = useState<Company | null>(null)
  const [limit, setLimit] = useState('')
  const [subsidy, setSubsidy] = useState('')
  const [invite, setInvite] = useState<Invite | null>(null)
  const [copied, setCopied] = useState(false)
  const [payrollMonth, setPayrollMonth] = useState('')
  const selectedMonth = payrollMonth || month

  function login(id: Company) {
    setLimit(String(policy[id].limit)); setSubsidy(String(policy[id].subsidy)); setCompany(id)
    setInvite(null); setCopied(false)
  }

  if (!company) return <div className="portal-panel login-panel">
    <div className="login-art"><div className="login-pattern"/><span className="login-icon"><Building2 size={32}/></span>
      <h3>{t('A simpler meal benefit.', 'ميزة وجبات أبسط.')}</h3>
      <p>{t('Set up a company meal policy, invite staff, and see deductions in one place.', 'اضبط سياسة الوجبات، وادعُ الموظفين، واعرض الخصومات من مكان واحد.')}</p>
      <div><ShieldCheck size={16}/>{t('Capped payroll deductions', 'خصومات بسقف محدد')}</div>
    </div>
    <div className="login-content">
      <h3>{t('Company HR Login', 'دخول الموارد البشرية')}</h3>
      <p>{t('Choose a demo company to open its dashboard.', 'اختر شركة تجريبية لفتح لوحة التحكم.')}</p>
      {(Object.keys(companies) as Company[]).map(id => <button type="button" className="company-choice" key={id} onClick={() => login(id)}>
        <span className="role-icon">{id === 'nile' ? <Building2 size={21}/> : <ChartNoAxesCombined size={21}/>}</span>
        <span><strong>{companyName(t, id)}</strong><small>{t(companies[id].location, companies[id].locationAr)}</small></span><ChevronRight className="choice-arrow" size={19}/>
      </button>)}
    </div>
  </div>

  const totals = new Map<string, { name: string; count: number; gross: number; deduction: number }>()
  orders.filter(order => order.company === company && order.service.startsWith(selectedMonth)).forEach(order => {
    const row = totals.get(order.employeeId) ?? { name: order.name, count: 0, gross: 0, deduction: 0 }
    row.count += 1
    row.gross = roundMoney(row.gross + order.gross)
    row.deduction = roundMoney(row.deduction + order.deduction)
    totals.set(order.employeeId, row)
  })
  const checkedCompany = company
  const url = invite ? invitationUrl(invite) : ''

  return <div className="portal-panel dashboard">
    <div className="dashboard-title"><span className="role-icon"><Building2 size={24}/></span>
      <div><h3>{companyName(t, company)}</h3><p>{t('Company HR Dashboard', 'لوحة الموارد البشرية')}</p></div>
      <button type="button" className="button outline" onClick={() => setCompany(null)}><LogOut size={17}/>{t('Switch company', 'بدّل الشركة')}</button>
    </div>
    <div className="dashboard-grid">
      <form className="inner-panel form-stack" onSubmit={event => {
        event.preventDefault()
        const next = { limit: roundMoney(Number(limit)), subsidy: roundMoney(Number(subsidy)) }
        setPolicy({ ...policy, [checkedCompany]: next }); setInvite({ company: checkedCompany, policy: next }); setCopied(false)
      }}>
        <h4><Link2 size={17}/>{t('Employee invitation', 'دعوة الموظفين')}</h4>
        <div className="field-grid">
          <label>{t('Monthly Credit Limit (EGP)', 'سقف الخصم الشهري (ج.م.)')}<input type="number" required min="1" max="100000" step="0.01" value={limit} onChange={event => { setLimit(event.target.value); setInvite(null) }}/></label>
          <label>{t('Company Subsidy %', 'نسبة دعم الشركة %')}<input type="number" required min="0" max="100" step="0.01" value={subsidy} onChange={event => { setSubsidy(event.target.value); setInvite(null) }}/></label>
        </div>
        <button className="button primary" type="submit"><Link2 size={17}/>{t('Generate Employee Invite Link', 'أنشئ رابط دعوة الموظفين')}</button>
        {invite && <div className="invite-box">
          <label>{t('Employee invite link', 'رابط دعوة الموظف')}<input dir="ltr" readOnly value={url} onFocus={event => event.currentTarget.select()}/></label>
          <div className="button-row"><button type="button" className="button outline" onClick={async () => {
            try { await navigator.clipboard.writeText(url); setCopied(true) }
            catch { const input = document.querySelector<HTMLInputElement>('.invite-box input'); input?.focus(); input?.select() }
          }}>{copied ? <Check size={16}/> : <Copy size={16}/>} {copied ? t('Copied', 'تم النسخ') : t('Copy', 'نسخ')}</button>
          <button className="button ink" type="button" onClick={() => openInvite(invite)}><Smartphone size={16}/>{t('Open Employee App Flow', 'افتح رحلة الموظف')}<ArrowRight size={16}/></button></div>
        </div>}
      </form>
      <div className="inner-panel payroll-panel"><div className="panel-title"><h4><ClipboardCheck size={18}/>{t('Monthly meal invoices', 'فواتير الوجبات الشهرية')}</h4><input className="payroll-month" type="month" dir="ltr" aria-label={t('Payroll month', 'شهر الرواتب')} value={selectedMonth} onChange={event => setPayrollMonth(event.target.value)}/></div>
        <div className="table-wrap"><table><thead><tr><th>{t('Employee', 'الموظف')}</th><th>{t('Orders', 'الطلبات')}</th><th>{t('Invoice total', 'إجمالي الفاتورة')}</th></tr></thead><tbody>
          {totals.size ? Array.from(totals, ([id, row]) => <tr key={id}><td>{row.name}<small>{id}</small></td><td>{row.count}</td><td>{money(t, row.deduction)}</td></tr>) : <tr><td colSpan={3}>{t('Orders for this payroll month appear here.', 'تظهر هنا طلبات شهر الرواتب الحالي.')}</td></tr>}
        </tbody></table></div>
        <button className="button outline" type="button" onClick={() => exportCsv([
          ['Employee ID', 'Employee name', 'Orders', 'Gross (EGP)', 'Payroll deduction (EGP)'],
          ...Array.from(totals, ([id, row]) => [id, row.name, row.count, row.gross, row.deduction]),
        ], 'fitshift-invoices-' + companies[checkedCompany].code + '-' + selectedMonth + '.csv')}><Download size={16}/>{t('Export invoices CSV', 'تنزيل الفواتير CSV')}</button>
      </div>
    </div>
  </div>
}

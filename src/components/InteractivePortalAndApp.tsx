import { useEffect, useState } from 'react'
import { Building2, ChefHat, Smartphone } from 'lucide-react'
import CompanyLoginPortal from './CompanyLoginPortal'
import EmployeeMobileJourney from './EmployeeMobileJourney'
import RestaurantPortal from './RestaurantPortal'
import { baseMeals, companyName, defaultCaps, defaultCommercial, inviteFromPath, policies, schedule, seedEmployees, seedKitchens, seedOrders, useStored } from '../model'
import type { Commercial, Company, CompanyCaps, Employee, Invite, KitchenState, Lang, Meal, Order, Policies, Policy, Tier, Translate } from '../model'
import { employeeSignIn, hashPassword, inviteCodeFromPath, invitationLink, invitationState, newInvitation, newSalt, nextEmployeeId, seedAccounts, sessionOf } from '../auth'
import type { EmployeeAccount, EmployeeSession, HrSession, Invitation } from '../auth'
import type { AuthResult } from './EmployeeAuth'
import { ProductMode } from './ProductSignIn'

export default function InteractivePortalAndApp({ lang, t, focus, product = false }: { lang: Lang; t: Translate; focus: 'demo' | 'hr' | 'employee' | null; product?: boolean }) {
  const [sharedInvite] = useState(inviteFromPath)
  const [role, setRole] = useState(focus === 'hr' ? 0 : focus === 'employee' || sharedInvite ? 1 : 0)
  const [policy, setPolicy] = useStored('policies', policies)
  const [customMeals, setCustomMeals] = useStored<Meal[]>('meals', [])
  const [caps, setCaps] = useStored<CompanyCaps>('caps', defaultCaps)
  const [employees, setEmployees] = useStored<Employee[]>('employees', seedEmployees)
  const [orders, setOrders] = useStored<Order[]>('orders', seedOrders)
  const [kitchens, setKitchens] = useStored<KitchenState[]>('kitchens', seedKitchens)
  const [commercial, setCommercial] = useStored<Commercial>('commercial', defaultCommercial)
  const [invite, setInvite] = useState<Invite | null>(sharedInvite)
  const [journey, setJourney] = useState(0)
  const [now, setNow] = useState(() => new Date())
  /* Sign-in state. Both sessions and every invitation live in this browser. */
  const [hrSession, setHrSession] = useStored<HrSession | null>(product ? 'productHrSession' : 'hrSession', null)
  const [empSession, setEmpSession] = useStored<EmployeeSession | null>(product ? 'productEmployeeSession' : 'employeeSession', null)
  const [accounts, setAccounts] = useStored<EmployeeAccount[]>('accounts', [])
  const [invitations, setInvitations] = useStored<Invitation[]>('invitations', [])
  const [joinCode, setJoinCode] = useState(() => inviteCodeFromPath())

  useEffect(() => {
    const tick = setInterval(() => setNow(new Date()), 1000)
    return () => clearInterval(tick)
  }, [])
  /* Two staff accounts exist from the first load so the employee app can be
     opened without issuing an invitation first. */
  useEffect(() => {
    if (accounts.length) return
    let cancelled = false
    seedAccounts(employees).then(seeded => { if (!cancelled && seeded.length) setAccounts(seeded) })
    return () => { cancelled = true }
  }, [accounts.length, employees, setAccounts])
  useEffect(() => {
    if (sharedInvite || focus) requestAnimationFrame(() => document.getElementById('portal')?.scrollIntoView())
  }, [sharedInvite, focus])

  const invitation = invitationState(invitations, joinCode)
  /* A pending invitation link belongs to the person it names. If someone else
     is signed in on this browser, the link opens their registration rather
     than dropping the visitor into another employee's app. */
  useEffect(() => {
    const pending = invitation.invitation
    if (invitation.state !== 'ok' || !pending || !empSession) return
    if (empSession.email.toLowerCase() !== pending.contact.trim().toLowerCase()) setEmpSession(null)
  }, [invitation.state, invitation.invitation?.code, empSession?.email])
  const inviteForApp: Invite = empSession
    ? { company: empSession.company, policy: policy[empSession.company] }
    : invite ?? { company: 'nile', policy: policy.nile }
  const delivery = schedule(now)

  /* ------------------------------------------------------------- sign-in */
  function signInHr(session: HrSession) {
    setHrSession(session)
    setInvite({ company: session.company, policy: policy[session.company] })
  }
  function signOutHr() { setHrSession(null) }
  async function signInEmployee(identifier: string, password: string): Promise<AuthResult> {
    const result = await employeeSignIn(accounts, identifier, password)
    if (result.session) setEmpSession(result.session)
    return { ok: !!result.session, error: result.error }
  }
  async function registerEmployee(input: { code: string; name: string; email: string; password: string; consent: boolean }): Promise<AuthResult> {
    const record = invitations.find(entry => entry.code === input.code)
    if (!record) return { ok: false, error: 'invalid' }
    if (record.status === 'accepted') return { ok: false, error: 'used' }
    if (accounts.some(account => account.email.toLowerCase() === input.email.trim().toLowerCase())) return { ok: false, error: 'taken' }
    const salt = newSalt()
    const hash = await hashPassword(input.password, salt)
    const employeeId = nextEmployeeId(employees, record.company)
    const now = new Date().toISOString()
    const employee: Employee = { id: employeeId, name: input.name, ar: input.name, company: record.company, tier: record.tier, joined: now.slice(0, 10) }
    const account: EmployeeAccount = {
      employeeId, company: record.company, name: input.name, email: input.email, salt, hash,
      consentAt: input.consent ? now : '', createdAt: now, invitation: record.code,
    }
    setEmployees([...employees, employee])
    setAccounts([...accounts, account])
    setInvitations(invitations.map(entry => entry.code === record.code
      ? { ...entry, status: 'accepted' as const, acceptedAt: now, acceptedName: input.name, employeeId }
      : entry))
    setEmpSession(sessionOf(account))
    return { ok: true }
  }

  /* ------------------------------------------------------------ invites */
  function issueInvite(input: { company: Company; tier: Tier; contact: string; policy: Policy }) {
    const created = newInvitation(invitations, input)
    setInvitations([created, ...invitations])
    setPolicy({ ...policy, [input.company]: input.policy })
    return created
  }
  function openEmployeeApp(next: Invite, code: string) {
    /* On the standalone pages the invitation opens as its own link, the way
       HR would send it. On the landing page the tour stays in place. */
    if (focus) { location.assign(invitationLink(code, product)); return }
    setInvite(next)
    setJoinCode(code)
    setJourney(value => value + 1)
    setRole(1)
    requestAnimationFrame(() => document.querySelector('.roles')?.scrollIntoView({ block: 'start' }))
  }

  const tabs = [
    [Building2, t('Company HR Portal', 'بوابة الشركة'), t('Policy & payroll', 'السياسة والرواتب')],
    [Smartphone, t('Employee App', 'تطبيق الموظف'), t('Menu, orders & invoices', 'القائمة والطلبات والفواتير')],
    [ChefHat, t('Restaurant Portal', 'بوابة المطعم'), t('Menus & batch orders', 'القوائم والطلبات المجمّعة')],
  ] as const

  const showTabs = !product && (focus === 'demo' || focus === null)
  /* The product page drops the explainer and the role tabs. The landing keeps
     the full interactive section it always had, and /demo keeps its own. */
  const intro = focus === 'hr' || focus === 'employee'
    ? <div className="section-intro centered">
      <span className="eyebrow">{focus === 'hr' ? t('COMPANY PORTAL', 'بوابة الشركة') : t('EMPLOYEE APP', 'تطبيق الموظف')}</span>
      <h2>{focus === 'hr'
        ? hrSession ? t('Company HR portal', 'بوابة الموارد البشرية') : t('Company HR sign-in', 'دخول الموارد البشرية')
        : empSession ? t('Your employee app', 'تطبيقك') : t('Employee sign-in and registration', 'دخول وتسجيل الموظفين')}</h2>
      <p>{focus === 'hr'
        ? hrSession
          ? t('Signed in as ' + hrSession.name + ' · ' + companyName(t, hrSession.company) + '. The invitation tab issues the link an employee registers with.', 'الدخول باسم ' + hrSession.name + ' · ' + companyName(t, hrSession.company) + '. قسم الدعوات بيعمل الرابط اللي الموظف بيسجل بيه.')
          : t('The HR portal opens with a company account. Sign in, then invite employees from the invitation tab.', 'بوابة الموارد البشرية تفتح بحساب الشركة. ادخل، وبعدها ابعت دعوات الموظفين من قسم الدعوات.')
        : empSession
          ? t('Signed in as ' + empSession.name + '. Menu, orders and invoices are this account\'s own.', 'الدخول باسم ' + empSession.name + '. القائمة والطلبات والفواتير بتاعة الحساب ده.')
          : t('Employees register with the invitation HR sent them, then sign in with their own password.', 'الموظف بيسجل بالدعوة اللي بعتها الموارد البشرية، وبعدها بيدخل بكلمة المرور بتاعته.')}</p>
    </div>
    : <div className="section-intro centered"><span className="eyebrow">{t('INTERACTIVE MVP', 'نموذج أولي تفاعلي')}</span>
      <h2>{t('One platform. Three perspectives.', 'منصة واحدة. ثلاث وجهات نظر.')}</h2>
      <p>{t('One working demo, from the HR invite and consent to payroll export and QR pickup, with the policy rules, the nutrition screen and the AI portion maths in the same flow. Set a policy, place an order, then see it reach the kitchen.', 'عرض تجريبي كامل، من دعوة الشركة والموافقة إلى تصدير الرواتب والاستلام بالرمز، مع منطق السياسات وفحص التغذية وحساب الحصص في نفس المسار. اضبط السياسة، وقدّم الطلب، وشاهد وصوله إلى المطبخ.')}</p>
    </div>

  return <ProductMode.Provider value={product}>
    <section className={'section portal-section' + (product ? ' product-section' : '')} id="portal"><div className="shell">
      {!product && intro}
      {showTabs && <div className="roles" role="group" aria-label={t('Choose a role', 'اختر دورًا')}>
        {tabs.map(([Icon, title, desc], i) => <button type="button" key={i} aria-pressed={role === i} onClick={() => setRole(i)}><span className="role-icon"><Icon size={22}/></span><span><strong>{title}</strong><small>{desc}</small></span></button>)}
      </div>}
      <div hidden={role !== 0}><CompanyLoginPortal t={t} lang={lang} policy={policy} setPolicy={setPolicy} caps={caps} setCaps={setCaps} employees={employees} setEmployees={setEmployees} orders={orders} month={delivery.month} commercial={commercial} setCommercial={setCommercial}
        session={hrSession} onSignedIn={signInHr} onSignOut={signOutHr}
        invitations={invitations} issueInvite={issueInvite}
        openInvite={openEmployeeApp}/></div>
      <div hidden={role !== 1}><EmployeeMobileJourney key={journey} t={t} lang={lang} invite={inviteForApp} meals={[...baseMeals, ...customMeals]} orders={orders} month={delivery.month} employees={employees} caps={caps} kitchens={kitchens} delivery={delivery}
        session={empSession} joinCode={joinCode} invitation={invitation.invitation} invitationState={invitation.state}
        onRegister={registerEmployee} onSignIn={signInEmployee} onUseCode={code => setJoinCode(code.trim().toUpperCase())} onSignOut={() => setEmpSession(null)}
        addOrder={order => setOrders(old => [...old, order])}/></div>
      <div hidden={role !== 2}><RestaurantPortal t={t} lang={lang} meals={customMeals} setMeals={setCustomMeals} kitchens={kitchens} setKitchens={setKitchens}/></div>
      {!product && <p className="demo-note">{t('Sandbox · Use sample details. Sign-in, invitations, changes and orders stay in this browser.', 'بيئة تجريبية · استخدم بيانات وهمية. الدخول والدعوات والتغييرات والطلبات تُحفظ في هذا المتصفح.')}</p>}
    </div></section>
  </ProductMode.Provider>
}

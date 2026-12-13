import { useEffect, useState } from 'react'
import { Building2, ChefHat, Smartphone } from 'lucide-react'
import CompanyLoginPortal from './CompanyLoginPortal'
import EmployeeMobileJourney from './EmployeeMobileJourney'
import RestaurantPortal from './RestaurantPortal'
import { baseMeals, defaultCaps, defaultCommercial, inviteFromPath, policies, schedule, seedEmployees, seedKitchens, seedOrders, useStored } from '../model'
import type { Commercial, CompanyCaps, Employee, Invite, KitchenState, Lang, Meal, Order, Translate } from '../model'

export default function InteractivePortalAndApp({ lang, t }: { lang: Lang; t: Translate }) {
  const [sharedInvite] = useState(inviteFromPath)
  const [role, setRole] = useState(sharedInvite ? 1 : 0)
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
  useEffect(() => {
    const tick = setInterval(() => setNow(new Date()), 1000)
    return () => clearInterval(tick)
  }, [])
  useEffect(() => {
    if (sharedInvite) requestAnimationFrame(() => document.getElementById('portal')?.scrollIntoView())
  }, [sharedInvite])
  const effectiveInvite = invite ?? { company: 'nile', policy: policy.nile }
  const delivery = schedule(now)
  const tabs = [
    [Building2, t('Company HR Portal', 'بوابة الشركة'), t('Policy & payroll', 'السياسة والرواتب')],
    [Smartphone, t('Employee App', 'تطبيق الموظف'), t('Menu, orders & invoices', 'القائمة والطلبات والفواتير')],
    [ChefHat, t('Restaurant Portal', 'بوابة المطعم'), t('Menus & batch orders', 'القوائم والطلبات المجمّعة')],
  ] as const

  return <section className="section portal-section" id="portal"><div className="shell">
    <div className="section-intro centered"><span className="eyebrow">{t('INTERACTIVE MVP', 'نموذج أولي تفاعلي')}</span>
      <h2>{t('One platform. Three perspectives.', 'منصة واحدة. ثلاث وجهات نظر.')}</h2>
      <p>{t('One working demo, from the HR invite and consent to payroll export and QR pickup, with the policy rules, the nutrition screen and the AI portion maths in the same flow. Set a policy, place an order, then see it reach the kitchen.', 'عرض تجريبي كامل، من دعوة الشركة والموافقة إلى تصدير الرواتب والاستلام بالرمز، مع منطق السياسات وفحص التغذية وحساب الحصص في نفس المسار. اضبط السياسة، وقدّم الطلب، وشاهد وصوله إلى المطبخ.')}</p>
    </div>
    <div className="roles" role="group" aria-label={t('Choose a role', 'اختر دورًا')}>
      {tabs.map(([Icon, title, desc], i) => <button type="button" key={i} aria-pressed={role === i} onClick={() => setRole(i)}><span className="role-icon"><Icon size={22}/></span><span><strong>{title}</strong><small>{desc}</small></span></button>)}
    </div>
    <div hidden={role !== 0}><CompanyLoginPortal t={t} lang={lang} policy={policy} setPolicy={setPolicy} caps={caps} setCaps={setCaps} employees={employees} setEmployees={setEmployees} orders={orders} month={delivery.month} commercial={commercial} setCommercial={setCommercial} openInvite={next => {
      setInvite(next); setJourney(value => value + 1); setRole(1)
      requestAnimationFrame(() => document.querySelector('.roles')?.scrollIntoView({ block: 'start' }))
    }}/></div>
    <div hidden={role !== 1}><EmployeeMobileJourney key={journey} t={t} lang={lang} invite={effectiveInvite} meals={[...baseMeals, ...customMeals]} orders={orders} month={delivery.month} employees={employees} caps={caps} kitchens={kitchens} delivery={delivery}
      addOrder={order => setOrders(old => [...old, order])}/></div>
    <div hidden={role !== 2}><RestaurantPortal t={t} lang={lang} meals={customMeals} setMeals={setCustomMeals} kitchens={kitchens} setKitchens={setKitchens}/></div>
    <p className="demo-note">{t('Sandbox · Use sample details. Changes and orders stay in this browser.', 'بيئة تجريبية · استخدم بيانات وهمية. تُحفظ التغييرات والطلبات في هذا المتصفح.')}</p>
  </div></section>
}

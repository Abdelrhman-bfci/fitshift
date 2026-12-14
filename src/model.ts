import { useEffect, useState } from 'react'

export type Lang = 'en' | 'ar'
export type Translate = (en: string, ar: string) => string
export const companies = {
  nile: { name: 'Nile Engineering Factory', ar: 'مصنع النيل للهندسة', location: '10th of Ramadan', locationAr: 'العاشر من رمضان', code: 'NILE-2026', limit: 1800, subsidy: 50 },
  tech: { name: 'TechEgypt Corp', ar: 'تك إيجيبت', location: 'New Cairo', locationAr: 'القاهرة الجديدة', code: 'TECH-2026', limit: 2400, subsidy: 50 },
} as const
export type Company = keyof typeof companies
export type Policy = { limit: number; subsidy: number }
export type Policies = Record<Company, Policy>
export type Invite = { company: Company; policy: Policy }
export const tiers = ['Essential', 'Balanced', 'Gourmet'] as const
export type Tier = (typeof tiers)[number]
export type Slot = 'breakfast' | 'lunch'
export type Meal = {
  id: string; name: string; ar?: string; tier: Tier; slot: Slot
  weight: number; calories: number; protein: number; carbs: number; fat: number; price?: number
  kitchen?: string
}
export type Selection = { meal: Meal; portion: number }
export type Order = {
  id: string; company: Company; name: string; employeeId: string; consentAt: string
  service: string; selections: Selection[]; gross: number; deduction: number
}
export const policies: Policies = {
  nile: { limit: companies.nile.limit, subsidy: companies.nile.subsidy },
  tech: { limit: companies.tech.limit, subsidy: companies.tech.subsidy },
}
/* Commercial parameters. Neither is a hidden constant: HR sets both on the
   money screen, so the demo can carry the real numbers when they are fixed. */
export type Commercial = { commission: number; seatFee: number }
export const defaultCommercial: Commercial = { commission: 10, seatFee: 30 }
/* Both funding sources are collected at the start of the month: the company's
   support and the employee's payroll share are loaded as his wallet, and he
   spends it down. Nothing is financed: the kitchens are paid out of money
   already collected, and what is left over stays in the wallets.          */
export function walletOf(orders: Order[], company: Company, employeeId: string, month: string, subsidy: number, ceiling: number) {
  const invoice = employeeInvoice(orders, company, employeeId, month, subsidy)
  return {
    ...invoice,
    ceiling,
    support: roundMoney(invoice.gross * subsidy / 100),
    share: roundMoney(invoice.gross * (100 - subsidy) / 100),
    balance: roundMoney(Math.max(0, ceiling - invoice.gross)),
  }
}
export function monthMoney(orders: Order[], employees: Employee[], company: Company, month: string, subsidy: number, commercial: Commercial, ceiling: number) {
  const rows = companyInvoiceRows(orders, employees, company, month, subsidy)
  const spent = roundMoney(rows.reduce((sum, row) => sum + row.gross, 0))
  const seats = employees.filter(employee => employee.company === company && !employee.left).length
  const collected = roundMoney(seats * ceiling)
  const support = roundMoney(collected * subsidy / 100)
  const topUp = roundMoney(collected - support)
  const kitchenFee = roundMoney(spent * commercial.commission / 100)
  const subscription = roundMoney(seats * commercial.seatFee)
  return {
    spent, seats, collected, support, topUp,
    kitchenFee, kitchenNet: roundMoney(spent - kitchenFee),
    subscription, revenue: roundMoney(kitchenFee + subscription),
    unspent: roundMoney(Math.max(0, collected - spent)),
  }
}
export const baseMeals: Meal[] = [
  { id: 'foul', name: 'Baladi Ful & Egg', ar: 'فول بلدي وبيض', tier: 'Essential', slot: 'breakfast', weight: 290, calories: 440, protein: 23, carbs: 55, fat: 14, price: 48, kitchen: 'Balad Kitchen' },
  { id: 'kofta', name: 'Kofta & Rice Bowl', ar: 'كفتة مع الأرز', tier: 'Essential', slot: 'lunch', weight: 370, calories: 660, protein: 33, carbs: 75, fat: 25, price: 78, kitchen: 'Balad Kitchen' },
  { id: 'tilapia', name: 'Grilled Tilapia & Rice', ar: 'بلطي مشوي وأرز', tier: 'Essential', slot: 'lunch', weight: 340, calories: 520, protein: 38, carbs: 61, fat: 14, price: 78, kitchen: 'Cairo Bowl' },
  { id: 'labneh', name: 'Labneh & Egg Wrap', ar: 'لفائف اللبنة والبيض', tier: 'Balanced', slot: 'breakfast', weight: 310, calories: 490, protein: 26, carbs: 56, fat: 18, price: 60, kitchen: 'Cairo Bowl' },
  { id: 'chicken', name: 'Grilled Chicken & Freekeh', ar: 'دجاج مشوي وفريك', tier: 'Balanced', slot: 'lunch', weight: 420, calories: 680, protein: 52, carbs: 64, fat: 23, price: 105, kitchen: 'Cairo Bowl' },
  { id: 'fish', name: 'Grilled Fish & Herb Rice', ar: 'سمك مشوي وأرز بالأعشاب', tier: 'Balanced', slot: 'lunch', weight: 370, calories: 575, protein: 46, carbs: 62, fat: 16, price: 105, kitchen: 'Nile Grill' },
  { id: 'toast', name: 'Avocado & Feta Toast', ar: 'توست الأفوكادو والفيتا', tier: 'Gourmet', slot: 'breakfast', weight: 310, calories: 510, protein: 22, carbs: 55, fat: 23, price: 78, kitchen: 'Nile Grill' },
  { id: 'salmon', name: 'Lemon Salmon & Quinoa', ar: 'سلمون بالليمون وكينوا', tier: 'Gourmet', slot: 'lunch', weight: 410, calories: 710, protein: 48, carbs: 65, fat: 29, price: 142, kitchen: 'Nile Grill' },
  { id: 'beef', name: 'Herb Beef & Wild Rice', ar: 'لحم بالأعشاب وأرز بري', tier: 'Gourmet', slot: 'lunch', weight: 395, calories: 660, protein: 45, carbs: 67, fat: 23, price: 142, kitchen: 'Nile Grill' },
]

export const companyName = (t: Translate, company: Company) => t(companies[company].name, companies[company].ar)
export const mealName = (t: Translate, meal: Meal) => t(meal.name, meal.ar ?? meal.name)
export const mealKitchen = (meal: Meal) => meal.kitchen ?? 'Partner kitchen'
export const tierName = (t: Translate, tier: Tier) => t(tier === 'Essential' ? 'Economy' : tier, { Essential: 'اقتصادي', Balanced: 'متوازن', Gourmet: 'مميز' }[tier])
export const slotName = (t: Translate, slot: Slot) => slot === 'breakfast' ? t('Breakfast', 'الإفطار') : t('Lunch', 'الغداء')
export const slotTime = { breakfast: '9:30 AM', lunch: '1:30 PM' }
/* 24-hour clock shown in the employee app header. */
export const slotClock = { breakfast: '9:30', lunch: '13:30' }
export const roundMoney = (amount: number) => Math.round((amount + Number.EPSILON) * 100) / 100
export const net = (amount: number, subsidy: number) => roundMoney(amount * (100 - subsidy) / 100)
export const money = (t: Translate, amount: number) => t('EGP', 'ج.م.') + ' ' + amount.toLocaleString('en-EG', { maximumFractionDigits: 2 })
export const mealCaps: Record<Tier, Record<Slot, number>> = {
  Essential: { breakfast: 60, lunch: 120 },
  Balanced: { breakfast: 80, lunch: 160 },
  Gourmet: { breakfast: 100, lunch: 200 },
}

// A demo estimate for the month-end invoice. Individual requests stay within their tier cap.
export const invoiceAmount = (meal: Meal, portion: number) => {
  const cap = mealCaps[meal.tier][meal.slot]
  return roundMoney(Math.min(cap, (meal.price ?? cap * .75) * portion))
}
export const grossPrice = (items: Selection[]) => roundMoney(items.reduce((sum, { meal, portion }) => sum + invoiceAmount(meal, portion), 0))

export function useStored<T>(key: string, fallback: T) {
  const [value, setValue] = useState<T>(() => {
    try {
      const stored = localStorage.getItem('fitshift:v3:' + key)
      return stored ? JSON.parse(stored) as T : fallback
    } catch { return fallback }
  })
  useEffect(() => {
    try { localStorage.setItem('fitshift:v3:' + key, JSON.stringify(value)) } catch { /* Storage is optional. */ }
  }, [key, value])
  return [value, setValue] as const
}

const cairo = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Africa/Cairo', year: 'numeric', month: '2-digit', day: '2-digit',
  hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23',
})

function cairoParts(date: Date) {
  const { year, month, day, hour, minute, second } = Object.fromEntries(cairo.formatToParts(date).map(part => [part.type, Number(part.value)]))
  return { year, month, day, hour, minute, wallTime: Date.UTC(year, month - 1, day, hour, minute, second) }
}

export function schedule(now: Date) {
  const parts = cairoParts(now)
  const afterCutoff = parts.hour >= 20
  const cutoffWall = Date.UTC(parts.year, parts.month - 1, parts.day + (afterCutoff ? 1 : 0), 20)
  const cutoffInstant = cutoffWall * 2 - cairoParts(new Date(cutoffWall)).wallTime
  const today = new Date(parts.wallTime).toISOString().slice(0, 10)
  const service = new Date(Date.UTC(parts.year, parts.month - 1, parts.day + (afterCutoff ? 2 : 1))).toISOString().slice(0, 10)
  return { service, today, remaining: Math.ceil((cutoffInstant - now.getTime()) / 1000), afterCutoff, month: today.slice(0, 7) }
}

export function formatDate(date: string, lang: Lang) {
  return new Intl.DateTimeFormat(lang === 'ar' ? 'ar-EG-u-nu-latn' : 'en-GB', { timeZone: 'UTC', day: 'numeric', month: 'short' }).format(new Date(date))
}

export function inviteFromPath(): Invite | null {
  const match = location.pathname.match(/^\/join\/([A-Z0-9-]+)\/?$/)
  const company = (Object.keys(companies) as Company[]).find(id => companies[id].code === match?.[1])
  if (!company) return null
  const query = new URLSearchParams(location.search)
  const limit = Number(query.get('limit') ?? companies[company].limit)
  const subsidy = Number(query.get('subsidy') ?? companies[company].subsidy)
  const policy = Number.isFinite(limit) && limit > 0 && limit <= 100000 && Number.isFinite(subsidy) && subsidy >= 0 && subsidy <= 100
    ? { limit: roundMoney(limit), subsidy: roundMoney(subsidy) }
    : policies[company]
  return { company, policy }
}

export function invitationUrl({ company, policy }: Invite) {
  const url = new URL('/join/' + companies[company].code, location.origin)
  url.searchParams.set('limit', String(policy.limit))
  url.searchParams.set('subsidy', String(policy.subsidy))
  return url.href
}

export function exportCsv(rows: (string | number)[][], filename: string) {
  const blob = new Blob(['\uFEFF', rows.map(row => row.map(value => {
    const safe = typeof value === 'string' && /^[\s=+\-@]/.test(value) ? "'" + value : String(value)
    return '"' + safe.replaceAll('"', '""') + '"'
  }).join(',')).join('\r\n')], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export const slots = ['breakfast', 'lunch'] as const

/* ---------------------------------------------------------------- tier caps
   HR sets the ceiling price for breakfast and lunch inside each tier. The
   employee menu is filtered by both the tier and these ceilings.            */
export type TierCaps = Record<Tier, Record<Slot, number>>
export type CompanyCaps = Record<Company, TierCaps>
const freshCaps = (): TierCaps => ({
  Essential: { ...mealCaps.Essential },
  Balanced: { ...mealCaps.Balanced },
  Gourmet: { ...mealCaps.Gourmet },
})
export const defaultCaps: CompanyCaps = { nile: freshCaps(), tech: freshCaps() }

/* ---------------------------------------------------------------- employees
   Fictional demo staff. No real payroll, health answers or QR transactions. */
/* The three conditions the AI nutrition mode screens for before it opens. */
export type Risk = 'diabetes' | 'pressure' | 'allergy'
export const riskFlags: Risk[] = ['diabetes', 'pressure', 'allergy']
export const riskName = (t: Translate, risk: Risk) => t(
  { diabetes: 'Diabetes', pressure: 'Blood pressure concern', allergy: 'Food allergies' }[risk],
  { diabetes: 'السكري', pressure: 'مشكلات ضغط الدم', allergy: 'حساسية الطعام' }[risk])
export type Employee = { id: string; name: string; ar: string; company: Company; tier: Tier; joined: string; left?: string }
export const seedEmployees: Employee[] = [
  { id: 'EMP-014', name: 'Nour Ali', ar: 'نور علي', company: 'nile', tier: 'Balanced', joined: '2026-09-14' },
  { id: 'EMP-021', name: 'Mahmoud Sabry', ar: 'محمود صبري', company: 'nile', tier: 'Essential', joined: '2026-09-16' },
  { id: 'EMP-033', name: 'Salma Fathy', ar: 'سلمى فتحي', company: 'nile', tier: 'Gourmet', joined: '2026-09-22' },
  { id: 'EMP-040', name: 'Karim Adel', ar: 'كريم عادل', company: 'nile', tier: 'Essential', joined: '2026-10-02' },
  { id: 'EMP-052', name: 'Hana Youssef', ar: 'هنا يوسف', company: 'nile', tier: 'Balanced', joined: '2026-10-11' },
  { id: 'EMP-061', name: 'Tarek Nabil', ar: 'طارق نبيل', company: 'nile', tier: 'Essential', joined: '2026-10-19', left: '2026-12-09' },
  { id: 'EMP-078', name: 'Aya Mostafa', ar: 'آية مصطفى', company: 'nile', tier: 'Balanced', joined: '2026-11-03' },
  { id: 'EMP-085', name: 'Omar Hesham', ar: 'عمر هشام', company: 'nile', tier: 'Gourmet', joined: '2026-11-10' },
  { id: 'EMP-102', name: 'Dina Raafat', ar: 'دينا رأفت', company: 'tech', tier: 'Balanced', joined: '2026-09-21' },
  { id: 'EMP-118', name: 'Youssef Amin', ar: 'يوسف أمين', company: 'tech', tier: 'Gourmet', joined: '2026-09-28' },
  { id: 'EMP-126', name: 'Mai Sherif', ar: 'مي شريف', company: 'tech', tier: 'Essential', joined: '2026-10-06' },
  { id: 'EMP-139', name: 'Ramy Tawfik', ar: 'رامي توفيق', company: 'tech', tier: 'Balanced', joined: '2026-10-15' },
  { id: 'EMP-144', name: 'Farida Galal', ar: 'فريدة جلال', company: 'tech', tier: 'Balanced', joined: '2026-11-02' },
  { id: 'EMP-157', name: 'Hassan Emad', ar: 'حسن عماد', company: 'tech', tier: 'Gourmet', joined: '2026-11-17' },
]
export const employeeName = (t: Translate, employee: Employee) => t(employee.name, employee.ar)

/* The nutrition mode carries a higher fee. One number drives the plan header
   and the cart surcharge line, so it changes in one place. */
export const modeFee = 10
export function addDays(date: string, days: number) {
  const [year, month, day] = date.split('-').map(Number)
  return new Date(Date.UTC(year, month - 1, day + days)).toISOString().slice(0, 10)
}

/* ----------------------------------------------------------------- invoices */
export const monthOf = (service: string) => service.slice(0, 7)
export function monthsBack(current: string, count = 4) {
  const [year, month] = current.split('-').map(Number)
  return Array.from({ length: count }, (_, index) => new Date(Date.UTC(year, month - 1 - index, 1)).toISOString().slice(0, 7))
}
export function monthLabel(lang: Lang, month: string) {
  return new Intl.DateTimeFormat(lang === 'ar' ? 'ar-EG-u-nu-latn' : 'en-GB', { timeZone: 'UTC', month: 'long', year: 'numeric' }).format(new Date(month + '-01T00:00:00Z'))
}
/* The company support rate is a parameter, never a constant: every line is
   priced with the rate in force, so 0% means the employee carries the full
   meal value and 100% means the company carries it.                       */
export type InvoiceLine = { order: Order; deduction: number }
export function employeeInvoice(orders: Order[], company: Company, employeeId: string, month: string, subsidy: number) {
  const lines = orders
    .filter(order => order.company === company && order.employeeId === employeeId && monthOf(order.service) === month)
    .sort((a, b) => a.service.localeCompare(b.service))
    .map(order => ({ order, deduction: net(order.gross, subsidy) }))
  return {
    lines,
    count: lines.length,
    gross: roundMoney(lines.reduce((sum, line) => sum + line.order.gross, 0)),
    deduction: roundMoney(lines.reduce((sum, line) => sum + line.deduction, 0)),
    support: roundMoney(lines.reduce((sum, line) => sum + (line.order.gross - line.deduction), 0)),
  }
}
export function companyInvoiceRows(orders: Order[], employees: Employee[], company: Company, month: string, subsidy: number) {
  return employees.filter(employee => employee.company === company).map(employee => ({
    employee,
    ...employeeInvoice(orders, company, employee.id, month, subsidy),
  }))
}

/* ---------------------------------------------------------------- kitchens
   Each kitchen carries its own state. A closed kitchen and a sold-out item
   stay visible in the employee menu, so the reason is never hidden.        */
export type KitchenState = { name: string; open: boolean; cutoff: string; soldOut: string[] }
export const seedKitchens: KitchenState[] = [
  { name: 'Balad Kitchen', open: false, cutoff: '20:00', soldOut: [] },
  { name: 'Cairo Bowl', open: true, cutoff: '19:30', soldOut: ['chicken'] },
  { name: 'Nile Grill', open: true, cutoff: '18:00', soldOut: ['salmon'] },
]
export const kitchenFor = (kitchens: KitchenState[], meal: Meal) => kitchens.find(entry => entry.name === mealKitchen(meal))
export type MealState = 'open' | 'closed' | 'soldout'
export function mealState(kitchens: KitchenState[], meal: Meal): MealState {
  const kitchen = kitchenFor(kitchens, meal)
  if (!kitchen || !kitchen.open) return 'closed'
  return kitchen.soldOut.includes(meal.id) ? 'soldout' : 'open'
}
export const cairoMinutes = (now: Date) => { const parts = cairoParts(now); return parts.hour * 60 + parts.minute }
export const cutoffMinutes = (cutoff: string) => { const [hours, minutes] = cutoff.split(':').map(Number); return (hours || 0) * 60 + (minutes || 0) }
/* Each kitchen's own cut-off decides which delivery its order lands on: before
   the cut-off it goes on the next delivery, after it on the one behind.    */
export function kitchenService(kitchen: KitchenState, now: Date) {
  const passed = cairoMinutes(now) >= cutoffMinutes(kitchen.cutoff)
  const { today } = schedule(now)
  const [year, monthNumber, day] = today.split('-').map(Number)
  return new Date(Date.UTC(year, monthNumber - 1, day + (passed ? 2 : 1))).toISOString().slice(0, 10)
}
export const lateBatch = { slot: 'lunch' as Slot, minutes: 25, pickup: '1:55 PM' }

/* ------------------------------------------------------- fictional demo data */
function buildSeedOrders(): Order[] {
  const current = schedule(new Date())
  const months = monthsBack(current.month, 3)
  const orders: Order[] = []
  seedEmployees.forEach((employee, employeeIndex) => {
    const subsidy = policies[employee.company].subsidy
    const menu = baseMeals.filter(meal => meal.tier === employee.tier)
    const breakfast = menu.find(meal => meal.slot === 'breakfast') ?? baseMeals[0]
    const lunches = menu.filter(meal => meal.slot === 'lunch')
    /* A realistic month: the employee orders on most working days until most
       of the wallet is spent, leaving a sensible remainder.                  */
    const target = roundMoney(policies[employee.company].limit * (0.82 + (employeeIndex % 5) * 0.03))
    months.forEach((month, monthIndex) => {
      let spent = 0
      const daysInMonth = new Date(Date.UTC(Number(month.slice(0, 4)), Number(month.slice(5, 7)), 0)).getUTCDate()
      for (let day = 1; day <= daysInMonth; day += 1) {
        const service = month + '-' + String(day).padStart(2, '0')
        if (service > current.today) break
        if (employee.left && service > employee.left) break
        if ((day + employeeIndex + monthIndex) % 7 === 0) continue
        const lunch = lunches.length ? lunches[(employeeIndex + day) % lunches.length] : baseMeals[1]
        const selections = [{ meal: breakfast, portion: 1 }, { meal: lunch, portion: 1 }]
        const gross = grossPrice(selections)
        if (roundMoney(spent + gross) > target) break
        spent = roundMoney(spent + gross)
        orders.push({
          id: 'SEED-' + employee.id + '-' + service,
          company: employee.company, name: employee.name, employeeId: employee.id,
          consentAt: employee.joined + 'T09:00:00.000Z', service, selections, gross,
          deduction: net(gross, subsidy),
        })
      }
    })
  })
  return orders
}
/* One demo employee keeps ordering until the month's credit runs out, so the
   cap state in the app is a real cap and not a mock screen.               */
function capFill(orders: Order[]) {
  const capped = seedEmployees.find(employee => employee.id === 'EMP-085')
  if (!capped) return orders
  const { subsidy, limit } = policies[capped.company]
  const { month, today } = schedule(new Date())
  const used = () => roundMoney(orders.filter(order => order.employeeId === capped.id && monthOf(order.service) === month).reduce((sum, order) => sum + order.gross, 0))
  const taken = new Set(orders.filter(order => order.employeeId === capped.id).map(order => order.service))
  const menu = baseMeals.filter(meal => meal.tier === capped.tier)
  const breakfast = menu.find(meal => meal.slot === 'breakfast')
  const lunches = menu.filter(meal => meal.slot === 'lunch')
  if (!lunches.length) return orders
  for (let day = 1; day <= Number(today.slice(8, 10)); day += 1) {
    const service = month + '-' + String(day).padStart(2, '0')
    if (taken.has(service)) continue
    const lunch = lunches[(day - 1) % lunches.length]
    const options: Selection[][] = [
      [...(breakfast ? [{ meal: breakfast, portion: 1 }] : []), { meal: lunch, portion: 1 }],
      [{ meal: lunch, portion: 1 }],
      ...(breakfast ? [[{ meal: breakfast, portion: 1 }]] : []),
    ]
    for (const selections of options) {
      const gross = grossPrice(selections)
      const deduction = net(gross, subsidy)
      if (roundMoney(used() + gross) > limit) continue
      orders.push({ id: 'CAP-' + capped.id + '-' + service, company: capped.company, name: capped.name, employeeId: capped.id, consentAt: capped.joined + 'T09:00:00.000Z', service, selections, gross, deduction })
      break
    }
  }
  return orders
}
/* Trim each month so most of the wallet is spent and a sensible remainder is
   left, whatever the day pattern produced.                                 */
function trimToTarget(orders: Order[]) {
  const kept: Order[] = []
  seedEmployees.forEach((employee, index) => {
    const ceiling = policies[employee.company].limit
    const target = roundMoney(ceiling * (0.80 + (index % 4) * 0.03))
    const mine = orders.filter(order => order.employeeId === employee.id)
    const months = new Set(mine.map(order => monthOf(order.service)))
    months.forEach(month => {
      let spent = 0
      mine.filter(order => monthOf(order.service) === month).sort((a, b) => a.service.localeCompare(b.service)).forEach(order => {
        if (employee.id === 'EMP-085') { kept.push(order); spent = roundMoney(spent + order.gross); return }
        if (roundMoney(spent + order.gross) > target) return
        spent = roundMoney(spent + order.gross)
        kept.push(order)
      })
    })
  })
  return kept
}
export const seedOrders: Order[] = capFill(trimToTarget(buildSeedOrders()))

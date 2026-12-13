import { useEffect, useState } from 'react'

export type Lang = 'en' | 'ar'
export type Translate = (en: string, ar: string) => string
export const companies = {
  nile: { name: 'Nile Engineering Factory', ar: 'مصنع النيل للهندسة', location: '10th of Ramadan', locationAr: 'العاشر من رمضان', code: 'NILE-2026', limit: 1800, subsidy: 30 },
  tech: { name: 'TechEgypt Corp', ar: 'تك إيجيبت', location: 'New Cairo', locationAr: 'القاهرة الجديدة', code: 'TECH-2026', limit: 2400, subsidy: 25 },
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
export const baseMeals: Meal[] = [
  { id: 'foul', name: 'Baladi Ful & Egg', ar: 'فول بلدي وبيض', tier: 'Essential', slot: 'breakfast', weight: 290, calories: 440, protein: 23, carbs: 55, fat: 14, price: 48 },
  { id: 'kofta', name: 'Kofta & Rice Bowl', ar: 'كفتة مع الأرز', tier: 'Essential', slot: 'lunch', weight: 370, calories: 660, protein: 33, carbs: 75, fat: 25, price: 78 },
  { id: 'tilapia', name: 'Grilled Tilapia & Rice', ar: 'بلطي مشوي وأرز', tier: 'Essential', slot: 'lunch', weight: 340, calories: 520, protein: 38, carbs: 61, fat: 14, price: 78 },
  { id: 'labneh', name: 'Labneh & Egg Wrap', ar: 'لفائف اللبنة والبيض', tier: 'Balanced', slot: 'breakfast', weight: 310, calories: 490, protein: 26, carbs: 56, fat: 18, price: 60 },
  { id: 'chicken', name: 'Grilled Chicken & Freekeh', ar: 'دجاج مشوي وفريك', tier: 'Balanced', slot: 'lunch', weight: 420, calories: 680, protein: 52, carbs: 64, fat: 23, price: 105 },
  { id: 'fish', name: 'Grilled Fish & Herb Rice', ar: 'سمك مشوي وأرز بالأعشاب', tier: 'Balanced', slot: 'lunch', weight: 370, calories: 575, protein: 46, carbs: 62, fat: 16, price: 105 },
  { id: 'toast', name: 'Avocado & Feta Toast', ar: 'توست الأفوكادو والفيتا', tier: 'Gourmet', slot: 'breakfast', weight: 310, calories: 510, protein: 22, carbs: 55, fat: 23, price: 78 },
  { id: 'salmon', name: 'Lemon Salmon & Quinoa', ar: 'سلمون بالليمون وكينوا', tier: 'Gourmet', slot: 'lunch', weight: 410, calories: 710, protein: 48, carbs: 65, fat: 29, price: 142 },
  { id: 'beef', name: 'Herb Beef & Wild Rice', ar: 'لحم بالأعشاب وأرز بري', tier: 'Gourmet', slot: 'lunch', weight: 395, calories: 660, protein: 45, carbs: 67, fat: 23, price: 142 },
]

export const companyName = (t: Translate, company: Company) => t(companies[company].name, companies[company].ar)
export const mealName = (t: Translate, meal: Meal) => t(meal.name, meal.ar ?? meal.name)
export const tierName = (t: Translate, tier: Tier) => t(tier === 'Essential' ? 'Economy' : tier, { Essential: 'اقتصادي', Balanced: 'متوازن', Gourmet: 'مميز' }[tier])
export const slotName = (t: Translate, slot: Slot) => slot === 'breakfast' ? t('Breakfast', 'الإفطار') : t('Lunch', 'الغداء')
export const slotTime = { breakfast: '9:30 AM', lunch: '1:30 PM' }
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
      const stored = localStorage.getItem('fitshift:v1:' + key)
      return stored ? JSON.parse(stored) as T : fallback
    } catch { return fallback }
  })
  useEffect(() => {
    try { localStorage.setItem('fitshift:v1:' + key, JSON.stringify(value)) } catch { /* Storage is optional. */ }
  }, [key, value])
  return [value, setValue] as const
}

const cairo = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Africa/Cairo', year: 'numeric', month: '2-digit', day: '2-digit',
  hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23',
})

function cairoParts(date: Date) {
  const { year, month, day, hour, minute, second } = Object.fromEntries(cairo.formatToParts(date).map(part => [part.type, Number(part.value)]))
  return { year, month, day, hour, wallTime: Date.UTC(year, month - 1, day, hour, minute, second) }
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
  return new Intl.DateTimeFormat(lang === 'ar' ? 'ar-EG' : 'en-GB', { timeZone: 'UTC', day: 'numeric', month: 'short' }).format(new Date(date))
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

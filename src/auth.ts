/* ------------------------------------------------------------------- auth
   Demo accounts and invitations, all in the browser.

   There is no backend. The company accounts below are sample records that
   ship with the demo, employee passwords are hashed with SHA-256 before they
   reach localStorage, and an invitation is a record in the same store. That
   means an invitation is only valid in the browser that issued it, and the
   sign-in is a local check, not a server session.                           */
import type { Company, Employee, Policy, Tier } from './model'

/* ------------------------------------------------------- company accounts */
export type HrAccount = { company: Company; name: string; email: string; password: string; role: string; roleAr: string }
export const hrAccounts: HrAccount[] = [
  { company: 'nile', name: 'Mona Kamal', email: 'hr@nile.example', password: 'Nile-HR-2026', role: 'HR Manager', roleAr: 'مديرة الموارد البشرية' },
  { company: 'tech', name: 'Sherif Adel', email: 'hr@techegypt.example', password: 'Tech-HR-2026', role: 'People Ops Lead', roleAr: 'مسؤول شؤون الموظفين' },
]
export type HrSession = { company: Company; name: string; email: string; role: string; roleAr: string; signedInAt: string }
export type AuthError =
  | 'empty' | 'credentials' | 'name' | 'contact' | 'password' | 'match'
  | 'consent' | 'invalid' | 'used' | 'taken'

export function hrSignIn(email: string, password: string): { session?: HrSession; error?: AuthError } {
  const trimmed = email.trim().toLowerCase()
  if (!trimmed || !password) return { error: 'empty' }
  const account = hrAccounts.find(entry => entry.email.toLowerCase() === trimmed)
  if (!account || account.password !== password) return { error: 'credentials' }
  return { session: { company: account.company, name: account.name, email: account.email, role: account.role, roleAr: account.roleAr, signedInAt: new Date().toISOString() } }
}

/* ------------------------------------------------------- employee accounts */
export type EmployeeAccount = {
  employeeId: string; company: Company; name: string; email: string
  salt: string; hash: string; consentAt: string; createdAt: string; invitation: string
}
export type EmployeeSession = { employeeId: string; company: Company; name: string; email: string; consentAt: string; signedInAt: string }

/* Two staff accounts exist from the start so the employee app can be opened
   without issuing an invitation first. Their passwords are printed on the
   sign-in screen on purpose: this is a demo.                               */
export const demoEmployees = [
  { employeeId: 'EMP-014', email: 'nour@nile.example', password: 'Nour-2026' },
  { employeeId: 'EMP-102', email: 'dina@techegypt.example', password: 'Dina-2026' },
]

const encoder = new TextEncoder()
export const newSalt = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36)

/* SHA-256 where the browser offers it (https or localhost). A short local
   hash is the fallback so the demo still signs in on a plain http host.    */
export async function hashPassword(password: string, salt: string) {
  const bytes = encoder.encode(salt + ':' + password)
  if (globalThis.crypto?.subtle) {
    const digest = await crypto.subtle.digest('SHA-256', bytes)
    return Array.from(new Uint8Array(digest)).map(byte => byte.toString(16).padStart(2, '0')).join('')
  }
  let hash = 0x811c9dc5
  bytes.forEach(byte => { hash ^= byte; hash = Math.imul(hash, 0x01000193) >>> 0 })
  return 'fnv' + hash.toString(16)
}

export async function seedAccounts(employees: Employee[]): Promise<EmployeeAccount[]> {
  const seeded: EmployeeAccount[] = []
  for (const demo of demoEmployees) {
    const record = employees.find(employee => employee.id === demo.employeeId)
    if (!record) continue
    const salt = newSalt()
    seeded.push({
      employeeId: record.id, company: record.company, name: record.name, email: demo.email,
      salt, hash: await hashPassword(demo.password, salt),
      consentAt: record.joined + 'T09:00:00.000Z', createdAt: record.joined + 'T09:00:00.000Z', invitation: '',
    })
  }
  return seeded
}

export const sessionOf = (account: EmployeeAccount): EmployeeSession => ({
  employeeId: account.employeeId, company: account.company, name: account.name,
  email: account.email, consentAt: account.consentAt, signedInAt: new Date().toISOString(),
})

export async function employeeSignIn(accounts: EmployeeAccount[], identifier: string, password: string): Promise<{ session?: EmployeeSession; error?: AuthError }> {
  const key = identifier.trim().toLowerCase()
  if (!key || !password) return { error: 'empty' }
  const account = accounts.find(entry => entry.email.toLowerCase() === key)
  if (!account) return { error: 'credentials' }
  if (await hashPassword(password, account.salt) !== account.hash) return { error: 'credentials' }
  return { session: sessionOf(account) }
}

/* ------------------------------------------------------------ invitations */
export type Invitation = {
  code: string; company: Company; tier: Tier; contact: string; policy: Policy
  createdAt: string; status: 'pending' | 'accepted'
  acceptedAt?: string; acceptedName?: string; employeeId?: string
}
const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
const randomCode = (length: number) => Array.from({ length }, () => alphabet[Math.floor(Math.random() * alphabet.length)]).join('')

export function newInvitation(existing: Invitation[], input: { company: Company; tier: Tier; contact: string; policy: Policy }): Invitation {
  const prefix = input.company === 'nile' ? 'NILE' : 'TECH'
  let code = ''
  do { code = prefix + '-' + randomCode(5) } while (existing.some(entry => entry.code === code))
  return { code, company: input.company, tier: input.tier, contact: input.contact.trim(), policy: input.policy, createdAt: new Date().toISOString(), status: 'pending' }
}

export const invitationLink = (code: string, product = false) => new URL((product ? '/portal/join/' : '/join/') + code, location.origin).href
export const normalizeCode = (value: string) => value.trim().toUpperCase()
export function inviteCodeFromPath() {
  const match = location.pathname.match(/^(?:\/portal)?\/join\/([A-Za-z0-9-]+)\/?$/)
  return match ? normalizeCode(match[1]) : ''
}
export function invitationState(invitations: Invitation[], code: string): { invitation: Invitation | null; state: 'ok' | 'used' | 'unknown' } {
  if (!code) return { invitation: null, state: 'unknown' }
  const invitation = invitations.find(entry => entry.code === normalizeCode(code)) ?? null
  if (!invitation) return { invitation: null, state: 'unknown' }
  return { invitation, state: invitation.status === 'accepted' ? 'used' : 'ok' }
}

/* ------------------------------------------------------------ validation */
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/
const phonePattern = /^\+?\d{8,15}$/
export const validContact = (value: string) => emailPattern.test(value.trim()) || phonePattern.test(value.replace(/[\s-]/g, ''))

export function nextEmployeeId(employees: Employee[], company: Company) {
  const numbers = employees
    .filter(employee => employee.company === company)
    .map(employee => Number(employee.id.replace(/\D/g, '')))
    .filter(number => Number.isFinite(number))
  return 'EMP-' + String((numbers.length ? Math.max(...numbers) : 100) + 1).padStart(3, '0')
}

import { createContext, useContext, useState } from 'react'
import { KeyRound, LogIn } from 'lucide-react'
import { FitShiftMark } from './FitShiftLogo'
import { hrAccounts, hrSignIn } from '../auth'
import type { AuthError, HrSession } from '../auth'
import { companyName } from '../model'
import type { Translate } from '../model'

/* True inside the product page (/portal). There the demo furniture is hidden,
   so the same build reads as the product itself: no explainer, no sandbox
   notes, no sample accounts printed on the screen. */
export const ProductMode = createContext(false)
export const useProduct = () => useContext(ProductMode)

/* The first screen of the product: a plain company sign-in. The demo accounts
   are not printed on it, they sit behind the small "demo credentials" link so
   the page can still be opened by someone without an account. */
export function ProductSignIn({ t, onSignedIn }: { t: Translate; onSignedIn: (session: HrSession) => void }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<AuthError | null>(null)

  function submit(event: React.FormEvent) {
    event.preventDefault()
    const result = hrSignIn(email, password)
    if (result.session) { setError(null); onSignedIn(result.session); return }
    setError(result.error ?? 'credentials')
  }
  const message = error === 'empty'
    ? t('Enter your company email and password.', 'اكتب إيميل الشركة وكلمة المرور.')
    : t('That email and password do not match an account.', 'الإيميل أو كلمة المرور مش مطابقين لحساب.')

  return <div className="product-signin">
    <div className="product-signin-card">
      <div className="product-signin-head"><FitShiftMark size={30}/><b>{t('FitShift', 'فت شفت')}</b></div>
      <h1>{t('Sign in', 'تسجيل الدخول')}</h1>
      <p>{t('Use your company account to open the HR portal.', 'ادخل بحساب الشركة عشان تفتح بوابة الموارد البشرية.')}</p>
      <form className="form-stack auth-form" onSubmit={submit} noValidate>
        <label>{t('Company email', 'إيميل الشركة')}
          <input type="email" dir="ltr" autoComplete="username" autoFocus value={email} aria-invalid={!!error} onChange={event => { setEmail(event.target.value); setError(null) }} placeholder="you@company.com"/>
        </label>
        <label>{t('Password', 'كلمة المرور')}
          <input type="password" dir="ltr" autoComplete="current-password" value={password} aria-invalid={!!error} onChange={event => { setPassword(event.target.value); setError(null) }}/>
        </label>
        {error && <p className="auth-error" role="alert"><KeyRound size={15}/>{message}</p>}
        <button type="submit" className="button primary block-button"><LogIn size={16}/>{t('Sign in', 'دخول')}</button>
      </form>
      <details className="product-creds">
        <summary>{t('Demo credentials', 'بيانات تجريبية')}</summary>
        {hrAccounts.map(account => <div className="product-cred" key={account.email}>
          <span><b>{companyName(t, account.company)}</b><small>{account.name}</small></span>
          <code dir="ltr">{account.email}</code>
          <code dir="ltr">{account.password}</code>
          <button type="button" className="chip" onClick={() => { setEmail(account.email); setPassword(account.password); setError(null) }}>{t('Use', 'استخدم')}</button>
        </div>)}
      </details>
    </div>
  </div>
}

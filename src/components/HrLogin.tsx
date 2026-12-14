import { useState } from 'react'
import { Building2, KeyRound, LogIn, ShieldCheck, UserRound } from 'lucide-react'
import { hrAccounts, hrSignIn } from '../auth'
import type { AuthError, HrSession } from '../auth'
import { companyName } from '../model'
import type { Translate } from '../model'

/* The company sign-in form. It is the first screen of the HR portal and the
   only way into the dashboard, so the demo shows a real form with a real
   wrong-password state rather than a company picker.                       */
export default function HrLogin({ t, onSignedIn }: { t: Translate; onSignedIn: (session: HrSession) => void }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<AuthError | null>(null)

  function submit(nextEmail = email, nextPassword = password) {
    const result = hrSignIn(nextEmail, nextPassword)
    if (result.session) { setError(null); onSignedIn(result.session); return }
    setError(result.error ?? 'credentials')
  }
  const message = error === 'empty'
    ? t('Enter the company email and the password.', 'اكتب إيميل الشركة وكلمة المرور.')
    : t('That email and password do not match a company account. Use a demo account below.', 'الإيميل وكلمة المرور مش مطابقين لحساب شركة. استخدم حساب تجريبي من تحت.')

  return <div className="portal-panel login-panel">
    <div className="login-art"><span className="login-icon"><Building2 size={32}/></span>
      <h3>{t('Company HR portal', 'بوابة الموارد البشرية')}</h3>
      <p>{t('Sign in with the company HR account to set tiers and caps, invite employees, and close the month.', 'ادخل بحساب الموارد البشرية لتحديد الفئات والسقوف، ودعوة الموظفين، وإقفال الشهر.')}</p>
      <div><ShieldCheck size={16}/>{t('One account per company', 'حساب واحد لكل شركة')}</div>
    </div>
    <div className="login-content">
      <h3>{t('Sign in', 'تسجيل الدخول')}</h3>
      <p>{t('Company email and password.', 'إيميل الشركة وكلمة المرور.')}</p>
      <form className="form-stack auth-form" onSubmit={event => { event.preventDefault(); submit() }} noValidate>
        <label>{t('Company email', 'إيميل الشركة')}
          <input type="email" dir="ltr" autoComplete="username" value={email} aria-invalid={error === 'credentials' || error === 'empty'} onChange={event => { setEmail(event.target.value); setError(null) }} placeholder="hr@company.example"/>
        </label>
        <label>{t('Password', 'كلمة المرور')}
          <input type="password" dir="ltr" autoComplete="current-password" value={password} aria-invalid={error === 'credentials' || error === 'empty'} onChange={event => { setPassword(event.target.value); setError(null) }} placeholder="••••••••"/>
        </label>
        {error && <p className="auth-error" role="alert"><KeyRound size={15}/>{message}</p>}
        <button type="submit" className="button primary block-button"><LogIn size={16}/>{t('Sign in', 'دخول')}</button>
      </form>
      <div className="demo-accounts">
        <strong><UserRound size={14}/>{t('Demo company accounts', 'حسابات الشركات التجريبية')}</strong>
        {hrAccounts.map(account => <div className="demo-account" key={account.email}>
          <span><b>{companyName(t, account.company)}</b><small>{account.name} · {t(account.role, account.roleAr)}</small></span>
          <code dir="ltr">{account.email}</code>
          <code dir="ltr">{account.password}</code>
          <button type="button" className="chip" onClick={() => { setEmail(account.email); setPassword(account.password); setError(null) }}>{t('Use', 'استخدم')}</button>
        </div>)}
        <p className="app-fine">{t('Demo build: these two accounts are sample records in this browser. Nothing is checked against a server.', 'نسخة تجريبية: الحسابان دول سجلات وهمية في المتصفح ده. مفيش تحقق من سيرفر.')}</p>
      </div>
    </div>
  </div>
}

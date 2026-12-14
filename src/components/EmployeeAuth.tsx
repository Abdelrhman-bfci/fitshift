import { useState } from 'react'
import { ArrowRight, Building2, Check, KeyRound, LogIn, Mail, ShieldCheck, Smartphone, UserPlus } from 'lucide-react'
import { FitShiftMark } from './FitShiftLogo'
import { demoEmployees, validContact } from '../auth'
import { useProduct } from './ProductSignIn'
import type { AuthError, Invitation } from '../auth'
import { companyName, formatDate, money, tierName } from '../model'
import type { Translate } from '../model'

export type AuthResult = { ok: boolean; error?: AuthError }

type Props = {
  t: Translate
  code: string
  invitation: Invitation | null
  state: 'ok' | 'used' | 'unknown'
  onRegister: (input: { code: string; name: string; email: string; password: string; consent: boolean }) => Promise<AuthResult>
  onSignIn: (identifier: string, password: string) => Promise<AuthResult>
  onUseCode: (code: string) => void
}

function errorText(t: Translate, error: AuthError | null, product = false) {
  switch (error) {
    case 'empty': return t('Enter your email and password.', 'اكتب إيميلك وكلمة المرور.')
    case 'credentials': return product
      ? t('That email and password are not right.', 'الإيميل أو كلمة المرور مش صح.')
      : t('That email and password are not right. Check them, or use a demo account below.', 'الإيميل أو كلمة المرور مش صح. راجعهم أو استخدم حساب تجريبي من تحت.')
    case 'name': return t('Write your full name (two letters at least).', 'اكتب اسمك بالكامل (حرفين على الأقل).')
    case 'contact': return t('Write an email address or a phone number we can reach you on.', 'اكتب إيميل أو رقم موبايل نوصلك عليه.')
    case 'password': return t('The password needs at least 8 characters.', 'كلمة المرور لازم ٨ حروف على الأقل.')
    case 'match': return t('The two passwords are not the same.', 'كلمتا المرور مش متطابقتين.')
    case 'consent': return t('Tick the payroll deduction consent to continue.', 'وافق على خصم الراتب عشان تكمل.')
    case 'used': return t('This invitation has already been used. Sign in with the account it created.', 'الدعوة دي اتستخدمت قبل كده. ادخل بالحساب اللي اتعمل بيها.')
    case 'taken': return t('There is already an account with this email. Sign in instead.', 'في حساب بنفس الإيميل ده بالفعل. ادخل بيه بدل ما تعمل حساب جديد.')
    case 'invalid': return t('This invitation code is not valid.', 'كود الدعوة ده مش صحيح.')
    default: return ''
  }
}

/* The employee side of the door: sign in with an account, or register with the
   invitation HR issued. Rendered inside the phone or the web frame, so the
   same screens work in both.                                              */
export default function EmployeeAuth({ t, code, invitation, state, onRegister, onSignIn, onUseCode }: Props) {
  const product = useProduct()
  const [mode, setMode] = useState<'auto' | 'signin'>('auto')
  const [name, setName] = useState('')
  const [email, setEmail] = useState(invitation?.contact?.includes('@') ? invitation.contact : '')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [consent, setConsent] = useState(false)
  const [error, setError] = useState<AuthError | null>(null)
  const [contact, setContact] = useState('')
  const [pass, setPass] = useState('')
  const [signInError, setSignInError] = useState<AuthError | null>(null)
  const [codeInput, setCodeInput] = useState('')
  const [busy, setBusy] = useState(false)

  const brand = <div className="phone-brand"><FitShiftMark size={28}/><b>FitShift</b><span>{invitation ? companyName(t, invitation.company) : t('Employee app', 'تطبيق الموظف')}</span></div>

  async function register(event: React.FormEvent) {
    event.preventDefault()
    if (!invitation) return
    if (name.trim().length < 2) { setError('name'); return }
    if (!validContact(email)) { setError('contact'); return }
    if (password.length < 8) { setError('password'); return }
    if (password !== confirm) { setError('match'); return }
    if (!consent) { setError('consent'); return }
    setError(null); setBusy(true)
    const result = await onRegister({ code: invitation.code, name: name.trim(), email: email.trim(), password, consent })
    setBusy(false)
    if (!result.ok) setError(result.error ?? 'invalid')
  }
  async function signIn(event: React.FormEvent) {
    event.preventDefault()
    if (!contact.trim() || !pass) { setSignInError('empty'); return }
    setSignInError(null); setBusy(true)
    const result = await onSignIn(contact, pass)
    setBusy(false)
    if (!result.ok) setSignInError(result.error ?? 'credentials')
  }

  /* ------------------------------------------------------------- register */
  if (state === 'ok' && invitation && mode === 'auto') return <>
    {brand}
    <div className="app-body">
      <form className="form-stack" onSubmit={register} noValidate>
        <h4>{t('You are invited', 'عندك دعوة')}</h4>
        <p className="auth-lead">{t('Create your account for', 'اعمل حسابك في')} <b>{companyName(t, invitation.company)}</b>. {t('HR set your tier and your monthly credit.', 'الموارد البشرية حددت فئتك ورصيدك الشهري.')}</p>
        <div className="app-notice"><ShieldCheck size={18}/><span>{t('Your invitation', 'دعوتك')}<b>{tierName(t, invitation.tier)} · {money(t, invitation.policy.limit)}</b></span></div>
        <div className="invite-code-line"><small>{t('Invitation code', 'كود الدعوة')}</small><code dir="ltr">{invitation.code}</code></div>
        <label>{t('Full name', 'الاسم بالكامل')}<input required maxLength={60} value={name} aria-invalid={error === 'name'} onChange={event => { setName(event.target.value); setError(null) }} placeholder={t('e.g. Nour Ali', 'مثل نور علي')}/></label>
        <label>{t('Email or phone', 'الإيميل أو الموبايل')}<input required dir="ltr" value={email} aria-invalid={error === 'contact'} onChange={event => { setEmail(event.target.value); setError(null) }} placeholder="you@company.example"/></label>
        <div className="field-grid">
          <label>{t('Password', 'كلمة المرور')}<input type="password" required dir="ltr" autoComplete="new-password" value={password} aria-invalid={error === 'password'} onChange={event => { setPassword(event.target.value); setError(null) }} placeholder={t('8+ characters', '٨ حروف أو أكثر')}/></label>
          <label>{t('Repeat password', 'أعد كلمة المرور')}<input type="password" required dir="ltr" autoComplete="new-password" value={confirm} aria-invalid={error === 'match'} onChange={event => { setConfirm(event.target.value); setError(null) }}/></label>
        </div>
        <label className="consent"><input type="checkbox" checked={consent} onChange={event => { setConsent(event.target.checked); setError(null) }}/><span><strong>{t('Digital Payroll Deduction Consent', 'الموافقة الرقمية على خصم الراتب')}</strong>{t('I agree to monthly deductions for confirmed orders up to the stated cap.', 'أوافق على الخصم الشهري للطلبات المؤكدة في حدود السقف المذكور.')}</span></label>
        {error && <p className="auth-error" role="alert"><KeyRound size={15}/>{errorText(t, error, product)}</p>}
        <button className="button primary block-button" type="submit" disabled={busy}><UserPlus size={16}/>{t('Create my account', 'اعمل حسابي')}</button>
        <button className="button outline block-button" type="button" onClick={() => setMode('signin')}><LogIn size={15}/>{t('I already have an account', 'عندي حساب بالفعل')}</button>
        {!product && <p className="app-fine">{t('Demo build: the account and the invitation are stored in this browser only. No email is sent and no server holds the password.', 'نسخة تجريبية: الحساب والدعوة محفوظين في المتصفح ده بس. مفيش إيميل بيتبعت ومفيش سيرفر بيحفظ كلمة المرور.')}</p>}
      </form>
    </div>
  </>

  /* ----------------------------------------------------------- used invite */
  if (state === 'used' && mode === 'auto') return <>
    {brand}
    <div className="app-body">
      <div className="auth-state">
        <span className="lock-badge"><Check size={17}/></span>
        <h4>{t('This invitation was already used', 'الدعوة دي اتستخدمت بالفعل')}</h4>
        <p>{invitation?.acceptedName ? <>{t('It registered', 'اتعمل بيها حساب')} <b>{invitation.acceptedName}</b>{invitation.acceptedAt ? <> {t('on', 'في')} <b>{formatDate(invitation.acceptedAt.slice(0, 10), 'en')}</b></> : null}. </> : null}{t('Each invitation registers one employee. Ask HR for a new invitation, or sign in with the account it created.', 'كل دعوة بتسجل موظف واحد. اطلب دعوة جديدة من الموارد البشرية، أو ادخل بالحساب اللي اتعمل بيها.')}</p>
        <code dir="ltr" className="dead-code">{invitation?.code}</code>
        <button className="button primary block-button" type="button" onClick={() => setMode('signin')}><LogIn size={16}/>{t('Sign in', 'تسجيل الدخول')}</button>
      </div>
    </div>
  </>

  /* -------------------------------------------------------- invalid invite */
  if (state === 'unknown' && code && mode === 'auto') return <>
    {brand}
    <div className="app-body">
      <div className="auth-state">
        <span className="lock-badge"><KeyRound size={17}/></span>
        <h4>{t('This invitation link is not valid', 'رابط الدعوة ده مش صحيح')}</h4>
        <p>{t('No invitation with the code below was issued in this browser. Check the link, or ask HR to send a new invitation.', 'مفيش دعوة بالكود ده اتطلعت من المتصفح ده. راجع الرابط، أو اطلب دعوة جديدة من الموارد البشرية.')}</p>
        <code dir="ltr" className="dead-code">{code}</code>
        <button className="button primary block-button" type="button" onClick={() => setMode('signin')}><LogIn size={16}/>{t('Sign in', 'تسجيل الدخول')}</button>
      </div>
    </div>
  </>

  /* -------------------------------------------------------------- sign in */
  return <>
    {brand}
    <div className="app-body">
      <form className="form-stack" onSubmit={signIn} noValidate>
        <h4>{t('Sign in to your app', 'ادخل على تطبيقك')}</h4>
        <p className="auth-lead">{t('Use the email and password you registered with.', 'ادخل بالإيميل وكلمة المرور اللي سجلت بيهم.')}</p>
        <label>{t('Email or phone', 'الإيميل أو الموبايل')}<input required dir="ltr" autoComplete="username" value={contact} aria-invalid={!!signInError} onChange={event => { setContact(event.target.value); setSignInError(null) }} placeholder="you@company.example"/></label>
        <label>{t('Password', 'كلمة المرور')}<input type="password" required dir="ltr" autoComplete="current-password" value={pass} aria-invalid={!!signInError} onChange={event => { setPass(event.target.value); setSignInError(null) }}/></label>
        {signInError && <p className="auth-error" role="alert"><KeyRound size={15}/>{errorText(t, signInError, product)}</p>}
        <button className="button primary block-button" type="submit" disabled={busy}><LogIn size={16}/>{t('Sign in', 'دخول')}</button>
      </form>
      <form className="code-entry" onSubmit={event => { event.preventDefault(); if (codeInput.trim()) onUseCode(codeInput) }}>
        <label>{t('Got an invitation code?', 'معاك كود دعوة؟')}<input dir="ltr" value={codeInput} onChange={event => setCodeInput(event.target.value)} placeholder="NILE-XXXXX"/></label>
        <button className="button outline" type="submit" disabled={!codeInput.trim()}><ArrowRight size={15}/>{t('Use it', 'استخدمه')}</button>
      </form>
      {!product && <div className="demo-accounts compact">
        <strong><Mail size={13}/>{t('Demo staff accounts', 'حسابات موظفين تجريبية')}</strong>
        {demoEmployees.map(account => <div className="demo-account" key={account.email}>
          <span><b>{account.employeeId}</b><small>{account.email}</small></span>
          <code dir="ltr">{account.password}</code>
          <button type="button" className="chip" onClick={() => { setContact(account.email); setPass(account.password); setSignInError(null) }}>{t('Use', 'استخدم')}</button>
        </div>)}
      </div>}
      {!product && <p className="app-fine">{t('Demo build: accounts live in this browser. Sign-in is a local check, not a server session.', 'نسخة تجريبية: الحسابات محفوظة في المتصفح ده. الدخول تحقق محلي، مش جلسة على سيرفر.')}</p>}
      <div className="auth-foot"><Building2 size={13}/><span>{t('New here? Open the invitation link HR sent you.', 'أول مرة؟ افتح رابط الدعوة اللي بعته الموارد البشرية.')}</span><Smartphone size={13}/></div>
    </div>
  </>
}

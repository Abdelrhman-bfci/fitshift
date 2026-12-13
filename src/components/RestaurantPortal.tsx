import { useState } from 'react'
import { Check, ChefHat, Clock3, ImageUp, Loader2, Pencil, Plus, ScanLine, Trash2, Utensils } from 'lucide-react'
import { mealCaps, mealName, money, roundMoney, slotName, slots, tierName, tiers, useStored } from '../model'
import type { KitchenState, Lang, Meal, Slot, Tier, Translate } from '../model'

type Props = { t: Translate; lang: Lang; meals: Meal[]; setMeals: (value: Meal[]) => void; kitchens: KitchenState[]; setKitchens: (value: KitchenState[]) => void }
type Restaurant = { name: string; contact: string; phone: string; zone: string }
type Draft = { key: string; name: string; price: number; slot: Slot; tier: Tier }

const tierFor = (price: number, slot: Slot): Tier => tiers.find(tier => price <= mealCaps[tier][slot]) ?? 'Gourmet'

// Menu lines come out of a photo as "name ..... price". Keep only the lines
// that carry a believable price, and never invent one that is not there.
function parseMenu(text: string) {
  const rows: Draft[] = []
  text.split(/\r?\n/).forEach((raw, index) => {
    const line = raw.replace(/[|•·*]+/g, ' ').replace(/\s+/g, ' ').trim()
    if (line.length < 4) return
    const match = line.match(/(.+?)[\s.\-–:]*(\d{1,4})(?:[.,](\d{1,2}))?\s*(?:egp|le|ج\.م|جنيه)?\s*$/i)
    if (!match) return
    const price = Number(match[2] + (match[3] ? '.' + match[3] : ''))
    if (!price || price < 5 || price > 2000) return
    const name = match[1]
      .replace(/\s*(EGP|LE|L\.E\.?|ج\.م\.?|جنيه|ريال)\s*\.?$/i, '')
      .replace(/\s+\d{0,2}\s*[جم]\.?\s*م?\.?$/u, '')
      .replace(/[^\p{L}\p{N} &'’\-]/gu, ' ').replace(/\s+/g, ' ').trim()
    if (name.length < 3) return
    const slot: Slot = /فطار|فطور|breakfast|egg|فول|بيض|لبن|toast/i.test(line) ? 'breakfast' : 'lunch'
    rows.push({ key: 'd' + index, name, price: roundMoney(price), slot, tier: tierFor(price, slot) })
  })
  return rows
}

export default function RestaurantPortal({ t, lang, meals, setMeals, kitchens, setKitchens }: Props) {
  const [tab, setTab] = useState<'register' | 'upload' | 'edit'>('register')
  const [restaurant, setRestaurant] = useStored<Restaurant | null>('restaurant', null)
  const [draft, setDraft] = useState<Draft[]>([])
  const [busy, setBusy] = useState(false)
  const [progress, setProgress] = useState(0)
  const [stage, setStage] = useState('')
  const [confidence, setConfidence] = useState<number | null>(null)
  const [scanNote, setScanNote] = useState('')
  const [scanError, setScanError] = useState('')
  const [preview, setPreview] = useState('')
  const [scanLang, setScanLang] = useState<'eng' | 'ara'>('eng')
  const [notice, setNotice] = useState('')
  const [editing, setEditing] = useState<string | null>(null)

  async function scan(file: File) {
    setBusy(true); setScanError(''); setScanNote(''); setDraft([]); setConfidence(null); setProgress(0)
    setStage(t('Loading the reader…', 'جارٍ تحميل القارئ…'))
    if (preview) URL.revokeObjectURL(preview)
    setPreview(URL.createObjectURL(file))
    try {
      const { createWorker } = await import('tesseract.js')
      const worker = await createWorker(scanLang, 1, {
        logger: (message: { status?: string; progress?: number }) => {
          if (message.status === 'recognizing text') setStage(t('Reading the menu…', 'جارٍ قراءة القائمة…'))
          if (typeof message.progress === 'number') setProgress(Math.round(message.progress * 100))
        },
      })
      const result = await worker.recognize(file)
      await worker.terminate()
      const rows = parseMenu(result.data.text ?? '')
      setConfidence(Math.round(result.data.confidence ?? 0))
      setDraft(rows)
      if (!rows.length) setScanError(t('The reader returned text but no line with a price. Nothing was guessed. Add the items by hand below, or try a sharper photo.', 'أعاد القارئ نصًا لكن بدون سطر يحمل سعرًا. لم نخمّن شيئًا. أضف الأصناف يدويًا بالأسفل أو جرّب صورة أوضح.'))
      else setScanNote(t('Check every line before saving. A photo is never read perfectly.', 'راجع كل سطر قبل الحفظ. الصورة لا تُقرأ بدقة كاملة.'))
    } catch {
      setScanError(t('The in-browser reader could not run on this device. Nothing was uploaded anywhere. Add the items by hand below.', 'تعذر تشغيل القارئ داخل المتصفح على هذا الجهاز. لم يُرسل أي شيء لأي مكان. أضف الأصناف يدويًا بالأسفل.'))
    } finally { setBusy(false); setStage('') }
  }

  function saveDraft() {
    const valid = draft.filter(row => row.name.trim().length > 2 && row.price > 0 && row.price <= mealCaps[row.tier][row.slot])
    if (!valid.length) return
    setMeals([...meals, ...valid.map(row => ({
      id: crypto.randomUUID(), name: row.name.trim(), tier: row.tier, slot: row.slot,
      weight: 0, calories: 0, protein: 0, carbs: 0, fat: 0, price: row.price,
      kitchen: restaurant?.name ?? 'Partner kitchen',
    }))])
    setDraft([]); setPreview(''); setScanNote(''); setConfidence(null)
    setNotice(t(valid.length + ' items added to your menu.', 'أُضيف ' + valid.length + ' صنفًا إلى قائمتك.'))
    setTab('edit')
  }

  const myName = restaurant?.name ?? ''
  const myKitchen = kitchens.find(kitchen => kitchen.name === myName)
  function patchKitchen(patch: Partial<KitchenState>) {
    const name = myName || t('My kitchen', 'مطبخي')
    setKitchens(kitchens.some(kitchen => kitchen.name === name)
      ? kitchens.map(kitchen => kitchen.name === name ? { ...kitchen, ...patch } : kitchen)
      : [...kitchens, { name, open: true, cutoff: '20:00', soldOut: [], ...patch }])
  }

  function updateMeal(id: string, patch: Partial<Meal>) {
    setMeals(meals.map(meal => meal.id === id ? { ...meal, ...patch } : meal))
  }

  return <div className="portal-panel dashboard">
    <div className="dashboard-title"><span className="role-icon"><ChefHat size={24}/></span>
      <div><h3>{restaurant ? restaurant.name : t('Partner Restaurant Portal', 'بوابة المطعم الشريك')}</h3>
        <p>{restaurant ? t('Registered kitchen · ' + meals.length + ' menu items', 'مطبخ مسجل · ' + meals.length + ' صنفًا في القائمة') : t('Register, upload your menu, then edit the meals and prices.', 'سجّل، وارفع قائمتك، ثم عدّل الأصناف والأسعار.')}</p></div>
    </div>

    <div className="hr-tabs" role="tablist" aria-label={t('Restaurant sections', 'أقسام المطعم')}>
      <button type="button" role="tab" aria-selected={tab === 'register'} className={tab === 'register' ? 'active' : ''} onClick={() => setTab('register')}><ChefHat size={16}/>{t('Register', 'التسجيل')}</button>
      <button type="button" role="tab" aria-selected={tab === 'upload'} className={tab === 'upload' ? 'active' : ''} onClick={() => setTab('upload')}><ScanLine size={16}/>{t('Upload menu', 'رفع القائمة')}</button>
      <button type="button" role="tab" aria-selected={tab === 'edit'} className={tab === 'edit' ? 'active' : ''} onClick={() => setTab('edit')}><Utensils size={16}/>{t('Edit meals & prices', 'تعديل الأصناف والأسعار')}</button>
    </div>

    {tab === 'register' && <div className="inner-panel">
      {restaurant ? <div className="registered">
        <div className="confirmed-mark"><Check size={26}/></div>
        <div><h4>{restaurant.name}</h4>
          <p>{restaurant.contact} · <span dir="ltr">{restaurant.phone}</span> · {restaurant.zone}</p>
          <small>{t('Registered in this demo. Kitchen review and contracts are outside the prototype.', 'مسجل في هذا العرض التجريبي. مراجعة المطبخ والتعاقد خارج النطاق.')}</small></div>
        <button type="button" className="button outline" onClick={() => setRestaurant(null)}>{t('Edit details', 'تعديل البيانات')}</button>
      </div> : <form className="form-stack" onSubmit={event => {
        event.preventDefault()
        const data = new FormData(event.currentTarget)
        setRestaurant({
          name: String(data.get('name') ?? '').trim(), contact: String(data.get('contact') ?? '').trim(),
          phone: String(data.get('phone') ?? '').trim(), zone: String(data.get('zone') ?? ''),
        })
        setTab('upload')
      }}>
        <h4>{t('Register your kitchen', 'سجّل مطبخك')}</h4>
        <div className="field-grid">
          <label>{t('Kitchen name', 'اسم المطبخ')}<input name="name" required maxLength={60} placeholder={t('e.g. Balad Kitchen', 'مثل مطبخ البلد')}/></label>
          <label>{t('Contact person', 'مسؤول التواصل')}<input name="contact" required maxLength={60}/></label>
          <label>{t('Phone', 'الهاتف')}<input name="phone" required dir="ltr" maxLength={20} placeholder="01xxxxxxxxx"/></label>
          <label>{t('Delivery zone', 'منطقة التوصيل')}<select name="zone" defaultValue="10th of Ramadan">{t('10th of Ramadan', 'العاشر من رمضان')}</select></label>
        </div>
        <p className="app-fine">{t('Demo registration. Nothing is sent anywhere and no contract is created.', 'تسجيل تجريبي. لا يُرسل شيء لأي جهة ولا يُنشأ تعاقد.')}</p>
        <button className="button primary" type="submit"><Plus size={17}/>{t('Register and upload a menu', 'سجّل وارفع قائمة')}</button>
      </form>}
    </div>}

    {tab === 'upload' && <div className="inner-panel">
      <div className="panel-title"><h4><ScanLine size={18}/>{t('Scan your menu', 'امسح قائمتك')}</h4><span>{t('The photo is read inside the browser, then you correct it', 'تُقرأ الصورة داخل المتصفح ثم تصححها')}</span></div>
      <div className="scan-box">
        <label className="scan-drop">
          <ImageUp size={20}/>
          <span>{t('Upload a menu photo', 'ارفع صورة القائمة')}</span>
          <small>{t('JPG or PNG. Read inside the browser, never uploaded.', 'JPG أو PNG. تُقرأ داخل المتصفح ولا تُرفع.')}</small>
          <input type="file" accept="image/*" onChange={event => { const file = event.target.files?.[0]; if (file) scan(file) }}/>
        </label>
        <div className="scan-lang" role="group" aria-label={t('Menu language', 'لغة القائمة')}>
          <button type="button" aria-pressed={scanLang === 'eng'} onClick={() => setScanLang('eng')} disabled={busy}>English</button>
          <button type="button" aria-pressed={scanLang === 'ara'} onClick={() => setScanLang('ara')} disabled={busy}>عربي</button>
          <button type="button" className="sample" disabled={busy} onClick={async () => {
            try {
              const file = scanLang === 'ara' ? 'menu-ar.png' : 'menu-en.png'
              const response = await fetch('/demo/' + file)
              if (!response.ok) throw new Error('sample missing')
              const blob = await response.blob()
              await scan(new File([blob], file, { type: 'image/png' }))
            } catch {
              setScanError(t('The sample photo could not be loaded.', 'تعذر تحميل الصورة النموذجية.'))
            }
          }}>{t('Use the sample photo', 'استخدم الصورة النموذجية')}</button>
        </div>
        {preview && <img className="scan-preview" src={preview} alt={t('Menu photo preview', 'معاينة صورة القائمة')}/>}
        {busy && <p className="scan-status"><Loader2 className="spin" size={16}/>{stage} {progress}%</p>}
        {confidence !== null && !busy && <p className="scan-status">{t('Reader confidence', 'ثقة القارئ')}: <b dir="ltr">{confidence}%</b>{confidence < 65 && <span> · {t('low, check every line', 'منخفضة، راجع كل سطر')}</span>}</p>}
        {scanNote && <p className="app-fine">{scanNote}</p>}
        {scanError && <p className="warning" role="status">{scanError}</p>}
      </div>

      {draft.length > 0 ? <div className="draft-table">
        <div className="draft-head"><span>{t('Item', 'الصنف')}</span><span>{t('Price', 'السعر')}</span><span>{t('Window', 'الموعد')}</span><span>{t('Tier', 'الفئة')}</span><span/></div>
        {draft.map((row, index) => {
          const overCap = row.price > mealCaps[row.tier][row.slot]
          return <div className={overCap ? 'draft-row over' : 'draft-row'} key={row.key}>
            <input value={row.name} aria-label={t('Item name', 'اسم الصنف')} onChange={event => setDraft(draft.map((entry, i) => i === index ? { ...entry, name: event.target.value } : entry))}/>
            <input type="number" min="0" step="1" value={row.price} aria-label={t('Price', 'السعر')} onChange={event => setDraft(draft.map((entry, i) => i === index ? { ...entry, price: Number(event.target.value) } : entry))}/>
            <select value={row.slot} aria-label={t('Window', 'الموعد')} onChange={event => setDraft(draft.map((entry, i) => i === index ? { ...entry, slot: event.target.value as Slot } : entry))}>{slots.map(slot => <option key={slot} value={slot}>{slotName(t, slot)}</option>)}</select>
            <select value={row.tier} aria-label={t('Tier', 'الفئة')} onChange={event => setDraft(draft.map((entry, i) => i === index ? { ...entry, tier: event.target.value as Tier } : entry))}>{tiers.map(tier => <option key={tier} value={tier}>{tierName(t, tier)}</option>)}</select>
            <button type="button" className="icon-button" aria-label={t('Remove line', 'حذف السطر')} onClick={() => setDraft(draft.filter((_, i) => i !== index))}><Trash2 size={15}/></button>
            {overCap && <small className="over-note">{t('Above the', 'أعلى من سقف')} {tierName(t, row.tier)} {t('ceiling for this window', 'لهذا الموعد')}</small>}
          </div>
        })}
        <div className="button-row">
          <button className="button primary" type="button" onClick={saveDraft}>{t('Add these items to the menu', 'أضف هذه الأصناف للقائمة')}</button>
          <button className="button outline" type="button" onClick={() => { setDraft([]); setPreview(''); setScanNote(''); setConfidence(null) }}>{t('Discard', 'تجاهل')}</button>
        </div>
      </div> : <div className="manual-add">
        <h4><Plus size={17}/>{t('Add an item by hand', 'أضف صنفًا يدويًا')}</h4>
        <form className="draft-row" onSubmit={event => {
          event.preventDefault()
          const data = new FormData(event.currentTarget)
          const name = String(data.get('name') ?? '').trim()
          const price = roundMoney(Number(data.get('price')))
          if (name.length < 3 || !price) return
          setMeals([...meals, { id: crypto.randomUUID(), name, tier: String(data.get('tier')) as Tier, slot: String(data.get('slot')) as Slot, weight: 0, calories: 0, protein: 0, carbs: 0, fat: 0, price, kitchen: restaurant?.name ?? 'Partner kitchen' }])
          setNotice(t('Item added to your menu.', 'أُضيف الصنف إلى قائمتك.'))
          event.currentTarget.reset()
        }}>
          <input name="name" required maxLength={60} aria-label={t('Item name', 'اسم الصنف')} placeholder={t('Item name', 'اسم الصنف')}/>
          <input name="price" type="number" min="5" max="2000" required aria-label={t('Price', 'السعر')} placeholder={t('Price', 'السعر')}/>
          <select name="slot" aria-label={t('Window', 'الموعد')} defaultValue="lunch">{slots.map(slot => <option key={slot} value={slot}>{slotName(t, slot)}</option>)}</select>
          <select name="tier" aria-label={t('Tier', 'الفئة')} defaultValue="Balanced">{tiers.map(tier => <option key={tier} value={tier}>{tierName(t, tier)}</option>)}</select>
          <button type="submit" className="icon-button" aria-label={t('Add item', 'أضف الصنف')}><Plus size={15}/></button>
        </form>
        <p className="app-fine">{t('The reader only runs on a photo. Typing the items is always possible.', 'القارئ يعمل على صورة فقط، والكتابة اليدوية متاحة دائمًا.')}</p>
      </div>}
    </div>}

    {tab === 'edit' && <div className="inner-panel">
      <div className="kitchen-status">
        <div className="panel-title"><h4><Clock3 size={18}/>{t('Availability & cut-off', 'التوفر وموعد الإغلاق')}</h4><span>{t('Your own window, separate from the other kitchens', 'موعدك الخاص، منفصل عن بقية المطابخ')}</span></div>
        <div className="status-row">
          <button type="button" className={(myKitchen?.open ?? true) ? 'button primary' : 'button outline'} onClick={() => patchKitchen({ open: !(myKitchen?.open ?? true) })}>
            {(myKitchen?.open ?? true) ? t('Open for orders', 'مفتوح للطلبات') : t('Closed for orders', 'مغلق للطلبات')}
          </button>
          <label>{t('Order cut-off', 'موعد إغلاق الطلبات')}<input type="time" dir="ltr" value={myKitchen?.cutoff ?? '20:00'} onChange={event => patchKitchen({ cutoff: event.target.value || '20:00' })}/></label>
        </div>
        <p className="app-fine">{t('Employees see this on your items: closed items cannot be added, and the cut-off decides which delivery your orders land on.', 'يرى الموظفون هذه الحالة على أصنافك: الأصناف المغلقة لا تُضاف، وموعد الإغلاق يحدد أي تسليم يصل عليه طلبك.')}</p>
      </div>
      <div className="panel-title"><h4><Utensils size={18}/>{t('Your menu', 'قائمتك')}</h4><span>{t('Edit the meal name and its price', 'عدّل اسم الصنف وسعره')}</span></div>
      {meals.length ? <div className="menu-list">
        <div className="draft-head"><span>{t('Item', 'الصنف')}</span><span>{t('Price', 'السعر')}</span><span>{t('Window', 'الموعد')}</span><span>{t('Tier', 'الفئة')}</span><span/></div>
        {meals.map(meal => <div className="draft-row saved" key={meal.id}>
          {editing === meal.id ? <>
            <input defaultValue={meal.name} aria-label={t('Item name', 'اسم الصنف')} onBlur={event => updateMeal(meal.id, { name: event.target.value })}/>
            <input type="number" min="0" defaultValue={meal.price ?? 0} aria-label={t('Price', 'السعر')} onBlur={event => updateMeal(meal.id, { price: Number(event.target.value) })}/>
            <span>{slotName(t, meal.slot)}</span>
            <span>{tierName(t, meal.tier)}</span>
            <button type="button" className="icon-button" aria-label={t('Done editing', 'تم التعديل')} onClick={() => setEditing(null)}><Check size={15}/></button>
          </> : <>
            <span>{mealName(t, meal)}{!meal.calories && <small> · {t('nutrition pending', 'بانتظار القيم الغذائية')}</small>}</span>
            <span>{money(t, meal.price ?? 0)}</span>
            <span>{slotName(t, meal.slot)}</span>
            <span>{tierName(t, meal.tier)}</span>
            <span className="row-actions">
              <button type="button" className="icon-button" aria-label={t('Edit item', 'تعديل الصنف')} onClick={() => setEditing(meal.id)}><Pencil size={15}/></button>
              <button type="button" className="icon-button" aria-label={t('Delete item', 'حذف الصنف')} onClick={() => setMeals(meals.filter(entry => entry.id !== meal.id))}><Trash2 size={15}/></button>
            </span>
          </>}
        </div>)}
      </div> : <p className="empty">{t('No menu items yet. Upload a menu photo, or add one by hand in the upload tab.', 'لا توجد أصناف بعد. ارفع صورة قائمة أو أضف صنفًا يدويًا من تبويب الرفع.')}</p>}
      {notice && <p className="success-text" role="status">{notice}</p>}
      <p className="app-fine">{t('Prices above a tier ceiling are flagged at import. The employee menu only shows items inside their tier and under its ceilings.', 'الأسعار الأعلى من سقف الفئة تُنبَّه عند الاستيراد. قائمة الموظف تعرض فقط أصناف فئته وداخل سقوفها.')}</p>
    </div>}
  </div>
}

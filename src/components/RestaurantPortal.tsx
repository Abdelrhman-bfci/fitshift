import { useState } from 'react'
import { ChefHat, Plus, Truck } from 'lucide-react'
import { companyName, formatDate, mealName, slotName, slots, tierName, tiers } from '../model'
import type { Company, Lang, Meal, Order, Slot, Tier, Translate } from '../model'

type Props = { t: Translate; lang: Lang; batchDates: string[]; orders: Order[]; customMeals: Meal[]; addMeal: (meal: Meal) => void }

export default function RestaurantPortal({ t, lang, batchDates, orders, customMeals, addMeal }: Props) {
  const [notice, setNotice] = useState('')
  const [batchDate, setBatchDate] = useState('')
  const service = batchDates.includes(batchDate) ? batchDate : batchDates[0]
  const batches = new Map<Company, Map<string, { name: string; slot: Slot; units: number; labels: number }>>()
  orders.filter(order => order.service === service).forEach(order => {
    const company = batches.get(order.company) ?? new Map()
    order.selections.forEach(({ meal, portion }) => {
      const item = company.get(meal.id) ?? { name: mealName(t, meal), slot: meal.slot, units: 0, labels: 0 }
      item.units += portion
      item.labels += 1
      company.set(meal.id, item)
    })
    batches.set(order.company, company)
  })
  const fields = [
    ['weight', t('Weight (g)', 'الوزن (جم)'), '1', '3000'],
    ['calories', t('Energy (kcal)', 'السعرات (ك.س)'), '1', '4000'],
    ['protein', t('Protein (g)', 'البروتين (جم)'), '0', '500'],
    ['carbs', t('Carbs (g)', 'الكربوهيدرات (جم)'), '0', '500'],
    ['fat', t('Fat (g)', 'الدهون (جم)'), '0', '500'],
  ] as const
  return <div className="portal-panel dashboard">
    <div className="dashboard-title"><span className="role-icon"><ChefHat size={24}/></span><div><h3>{t('Partner Restaurant Portal', 'بوابة المطعم الشريك')}</h3><p>{t('Standardize your menu and prep by company drop-off.', 'وحّد قائمة الوجبات وجهّز الدفعات لكل شركة.')}</p></div></div>
    <div className="dashboard-grid">
      <form className="inner-panel form-stack" onSubmit={event => {
        event.preventDefault()
        const form = event.currentTarget
        const data = new FormData(form)
        const name = String(data.get('name')).trim()
        if (!name) return
        const [weight, calories, protein, carbs, fat] = fields.map(([key]) => Number(data.get(key)))
        addMeal({ id: crypto.randomUUID(), name, tier: data.get('tier') as Tier, slot: data.get('slot') as Slot, weight, calories, protein, carbs, fat })
        form.reset(); setNotice(name)
      }}>
        <h4>{t('Add a standardized meal', 'أضف وجبة موحّدة')}</h4>
        <label>{t('Meal name', 'اسم الوجبة')}<input name="name" required maxLength={72} placeholder={t('e.g. Chicken & Lentil Bowl', 'مثل دجاج بالعدس')}/></label>
        <div className="field-grid"><label>{t('Tier', 'الفئة')}<select name="tier" aria-label={t('Tier', 'الفئة')}>{tiers.map(tier => <option key={tier} value={tier}>{tierName(t, tier)}</option>)}</select></label>
        <label>{t('Meal window', 'موعد الوجبة')}<select name="slot" aria-label={t('Meal window', 'موعد الوجبة')}>{slots.map(slot => <option value={slot} key={slot}>{slotName(t, slot)}</option>)}</select></label>
        {fields.map(([key, label, min, max]) => <label key={key}>{label}<input name={key} type="number" min={min} max={max} step="1" required/></label>)}</div>
        <button className="button primary" type="submit"><Plus size={17}/>{t('Add to employee menu', 'أضف لقائمة الموظفين')}</button>
        {notice && <p className="success-text" role="status">{notice} · {t('Added to the employee menu', 'أضيفت إلى قائمة الموظفين')}</p>}
        {customMeals.length > 0 && <ul className="added-meals">{customMeals.map(meal => <li key={meal.id}><span>{meal.name}</span><small>{tierName(t, meal.tier)}</small></li>)}</ul>}
      </form>
      <div className="inner-panel"><div className="panel-title"><h4><Truck size={18}/>{t('Next service batch', 'دفعة التوصيل التالية')}</h4><select className="payroll-month" aria-label={t('Batch delivery date', 'تاريخ توصيل الدفعة')} value={service} onChange={event => setBatchDate(event.target.value)}>{batchDates.map(date => <option key={date} value={date}>{formatDate(date, lang)}</option>)}</select></div>
        {batches.size ? Array.from(batches, ([company, items]) => <div className="batch" key={company}><strong>{companyName(t, company)}</strong>
          {Array.from(items, ([id, item]) => <div key={id}><span>{item.name}<small>{slotName(t, item.slot)} · {item.labels} QR</small></span><b>{Number(item.units.toFixed(2))}×</b></div>)}
        </div>) : <p className="empty">{t('Confirmed employee orders will be grouped here by company and meal window.', 'تُجمع هنا طلبات الموظفين المؤكدة حسب الشركة وموعد الوجبة.')}</p>}
      </div>
    </div>
  </div>
}

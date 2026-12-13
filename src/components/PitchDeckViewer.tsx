import { useState } from 'react'
import { Activity, ArrowLeft, ArrowRight, Building2, ChartNoAxesCombined, Clock3, Flag, Layers3, Rocket, ShieldCheck, Utensils } from 'lucide-react'
import type { Translate } from '../model'

type Localized = [string, string]
type Slide = { label: Localized; title: Localized; copy: Localized; marks: Localized[]; icon: typeof Activity; source?: string; sourceLabel?: Localized }

const slides: Slide[] = [
  { label: ['Cover','الغلاف'], title: ['Better meals for every shift.','وجبات أفضل لكل وردية.'], copy: ['FitShift connects Egyptian employers, employees and restaurants through a single workplace meal benefit.','تربط FitShift الشركات والموظفين والمطاعم في مصر عبر ميزة موحّدة لوجبات العمل.'], marks: [['Payroll-linked','متصل بالرواتب'], ['Nutrition-aware','يراعي التغذية'], ['Batch delivered','توصيل مجمّع']], icon: Utensils },
  { label: ['Problem','المشكلة'], title: ['Workplace delivery creates the same friction every day.','تتكرر مشكلات توصيل وجبات العمل يوميًا.'], copy: ['Employees lose break time and pay individual delivery fees. HR tracks scattered allowances. Restaurants receive unpredictable single orders.','يهدر الموظفون وقت الراحة ويدفعون رسومًا فردية. تتابع الموارد البشرية بدلات متفرقة. وتتلقى المطاعم طلبات منفردة يصعب توقعها.'], marks: [['Lost break time','وقت راحة ضائع'], ['Cash allowances','بدلات نقدية'], ['Uneven demand','طلب متقلب']], icon: Clock3 },
  { label: ['B2B2C Solution','الحل'], title: ['The HR invite connects all three sides.','تربط دعوة الشركة الأطراف الثلاثة.'], copy: ['HR sets the subsidy and credit cap. Employees opt in and pre-order. Kitchens see batched demand with fixed delivery times.','تحدد الشركة نسبة الدعم والسقف. يوافق الموظف ويطلب مسبقًا. وتستلم المطاعم الطلبات المجمّعة بمواعيد ثابتة.'], marks: [['Set policy','اضبط السياسة'], ['Share invite','شارك الدعوة'], ['Batch orders','اجمع الطلبات']], icon: Building2 },
  { label: ['AI & Macro-Swap','التغذية الذكية'], title: ['Make substitutions within a standardized menu.','بدّل الوجبات ضمن قائمة موحّدة.'], copy: ['The prototype demonstrates a safety screen, a 30-day work-meal plan and portion adjustments that preserve approximate meal calories. Production plans require nutritionist review.','يعرض النموذج فحص السلامة وخطة وجبات عمل لمدة ٣٠ يومًا وتعديل الحصص للحفاظ على السعرات تقريبًا. تتطلب الخطط الفعلية مراجعة اختصاصي.'], marks: [['Safety screening','فحص السلامة'], ['Portion math','حساب الحصص'], ['Updated macros','تحديث المغذيات']], icon: Activity },
  { label: ['Risk & Gaps','المخاطر والفجوات'], title: ['Pilot controls for payroll, quality and fulfillment.','ضوابط التجربة للرواتب والجودة والتنفيذ.'], copy: ['Test employee consent and caps with HR. Define allergen and nutrition sign-off with kitchens. Track missed deliveries and QR handoff exceptions.','اختبر الموافقة والسقوف مع الشركة. اعتمد الحساسية والتغذية مع المطابخ. تتبّع التأخير وحالات الاستلام الاستثنائية.'], marks: [['Explicit opt-in','موافقة صريحة'], ['Dietitian review','مراجعة اختصاصي'], ['Delivery exceptions','استثناءات التسليم']], icon: ShieldCheck },
  { label: ['Egypt Market','السوق المصري'], title: ['Start with employer sites in industrial Egypt.','البداية من مواقع الشركات في المناطق الصناعية بمصر.'], copy: ['Egypt had 29.93M employed people in 2024, including 3.95M in manufacturing. These figures establish workforce context. The proposed pilot is 2 sites × 150 eligible staff × 30% adoption, or 90 active employees.','بلغ عدد العاملين في مصر ٢٩٫٩٣ مليونًا في ٢٠٢٤، منهم ٣٫٩٥ مليون في الصناعة التحويلية. وتقترح التجربة موقعين × ١٥٠ موظفًا مؤهّلًا × تبنٍّ ٣٠٪، أي ٩٠ موظفًا نشطًا.'], marks: [['3.95M / manufacturing','٣٫٩٥ مليون في الصناعة'], ['90 / pilot assumption','٩٠ موظفًا كافتراض للتجربة']], icon: ChartNoAxesCombined, source: 'https://sis.gov.eg/en/media-center/news/capmas-egypt-s-annual-unemployment-rate-drops-to-66-percent-in-2024/', sourceLabel: ['CAPMAS 2024 via Egypt’s State Information Service', 'الجهاز المركزي للتعبئة العامة والإحصاء عبر الهيئة العامة للاستعلامات'] },
  { label: ['Business Model','نموذج الأعمال'], title: ['Three revenue streams share one order flow.','ثلاثة مصادر دخل عبر مسار طلب واحد.'], copy: ['Restaurants pay a commission on batch sales. Employers subscribe to HR tools. Employees can upgrade to premium meal planning.','تدفع المطاعم عمولة على مبيعات الدفعات. وتشترك الشركات في أدوات الموارد البشرية. ويمكن للموظف ترقية خطة الوجبات.'], marks: [['Bulk commissions','عمولات الدفعات'], ['HR subscriptions','اشتراكات الشركات'], ['Premium nutrition','تغذية مميزة']], icon: Layers3 },
  { label: ['Advantage','الميزة التنافسية'], title: ['Designed around the worksite, from payment to pickup.','مصمم حول موقع العمل من الدفع إلى الاستلام.'], copy: ['Individual delivery apps handle on-demand orders. Traditional catering serves group demand. FitShift adds employee choice, payroll-linked credit and scheduled site-level fulfillment.','تخدم تطبيقات التوصيل الطلب عند الحاجة، ويخدم التموين الطلب الجماعي. يضيف FitShift اختيار الموظف ورصيد الرواتب والتسليم المجدول في الموقع.'], marks: [['Employee choice','اختيار الموظف'], ['Payroll policy','سياسة الرواتب'], ['Fixed QR handoff','تسليم بـ QR']], icon: Flag },
  { label: ['90-Day Pilot','تجربة ٩٠ يومًا'], title: ['Use the next 90 days to test adoption and unit economics.','اختبار التبنّي واقتصاديات الوحدة خلال ٩٠ يومًا.'], copy: ['Days 1–30 recruit two employers and onboard kitchens. Days 31–60 run meal batches. Days 61–90 compare uptake, repeat orders, delivery cost and deduction accuracy before scaling.','الأيام ١–٣٠ للتعاقد مع شركتين وتأهيل المطابخ. والأيام ٣١–٦٠ لتشغيل الدفعات. والأيام ٦١–٩٠ لقياس التبنّي وتكرار الطلب والتكلفة ودقة الخصم.'], marks: [['30 days / onboard','٣٠ يومًا للتأهيل'], ['30 days / operate','٣٠ يومًا للتشغيل'], ['30 days / evaluate','٣٠ يومًا للتقييم']], icon: Rocket },
]

export default function PitchDeckViewer({ t }: { t: Translate }) {
  const [index, setIndex] = useState(0)
  const slide = slides[index]
  const Icon = slide.icon
  function go(delta: number) { setIndex(i => Math.max(0, Math.min(slides.length - 1, i + delta))) }
  return <section id="pitch" className="section pitch-section"><div className="shell">
    <div className="section-intro"><span className="eyebrow">{t('COMMITTEE BRIEFING', 'إحاطة اللجنة')}</span><h2>{t('The Start IT pitch deck', 'العرض التقديمي لـ Start IT')}</h2><p>{t('Nine slides from the opportunity to the 90-day pilot.', 'تسع شرائح من الفرصة إلى تجربة التسعين يومًا.')}</p></div>
    <div className="deck" tabIndex={0} role="region" aria-label={t('Pitch deck. Use the arrow keys to change slides.', 'العرض التقديمي. استخدم الأسهم للتنقل.')} onKeyDown={event => {
      if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
        event.preventDefault()
        go((event.key === 'ArrowRight' ? 1 : -1) * (document.documentElement.dir === 'rtl' ? -1 : 1))
      }
    }}>
      <div className="slide" key={index} aria-live="polite">
        <div className="slide-copy"><span>{t(...slide.label)}</span><h3>{t(...slide.title)}</h3><p>{t(...slide.copy)}</p>
          {slide.source && slide.sourceLabel && <a href={slide.source} target="_blank" rel="noreferrer">{t(...slide.sourceLabel)}</a>}
        </div>
        <div className="slide-fig"><div className="slide-icon"><Icon size={42} strokeWidth={1.4}/></div><ul>{slide.marks.map(mark => <li key={mark[0]}>{t(...mark)}</li>)}</ul></div>
      </div>
      <div className="deck-controls"><button type="button" className="button outline" onClick={() => go(-1)} disabled={index === 0}><ArrowLeft size={17}/>{t('Previous', 'السابق')}</button><span dir="ltr">{index + 1} / {slides.length}</span><button type="button" className="button outline" onClick={() => go(1)} disabled={index === slides.length - 1}>{t('Next', 'التالي')}<ArrowRight size={17}/></button></div>
      <div className="thumbnails">{slides.map(({ label, icon: Thumb }, i) => <button type="button" className={index === i ? 'selected' : ''} aria-current={index === i ? 'true' : undefined} key={label[0]} onClick={() => setIndex(i)}><Thumb size={19}/><small>{t(...label)}</small></button>)}</div>
    </div>
  </div></section>
}

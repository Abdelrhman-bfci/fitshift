import { useEffect, useRef, useState } from 'react'
import { Activity, ArrowDown, ArrowRight, Building2, Check, ChevronRight, Clock3, Film, Link2, Play, Pause, QrCode, Receipt, RotateCcw, Sparkles, Truck, Utensils, Volume2, VolumeX } from 'lucide-react'
import narrationEn from '../narration.json'
import narrationAr from '../narration-ar.json'
import type { Translate } from '../model'

const CHAPTERS = [
  ['Problem', 'المشكلة', 'Workplace meals are broken.', 'وجبات العمل تحتاج إلى حلّ.'],
  ['HR Portal', 'بوابة الموظفين', 'Set the policy. Share one link.', 'اضبط السياسة وشارك رابطًا واحدًا.'],
  ['Employee App', 'تطبيق الموظف', 'Tomorrow’s meals, sorted.', 'وجبات الغد جاهزة للطلب.'],
  ['AI Nutrition', 'التغذية الذكية', 'Swap a meal. Keep the balance.', 'بدّل الوجبة وحافظ على التوازن.'],
  ['Batch Delivery', 'التوصيل المجمّع', 'Two windows. One drop-off.', 'موعدان ونقطة تسليم واحدة.'],
]
const AR = [
  "كل يوم في مصانع ومكاتب مصر، موظفين كتير بيضيّعوا وقت الراحة وهما مستنيين الأكل، أو بيضطروا ياكلوا أكل سريع، ويدفعوا مصاريف توصيل لكل طلب.",
  "وفي نفس الوقت، إدارة الموارد البشرية بتتعب في متابعة بدلات الأكل، والمطاعم بتخسر جزء من مكسبها مع الطلبات الصغيرة المتفرقة.",
  "عشان كده عملنا فِت شِفت. منصة بتربط الشركات والموظفين والمطاعم المعتمدة، وتخلّي طلب الأكل في الشغل أبسط.",
  "الحكاية بتبدأ من بوابة الموارد البشرية.",
  "مسؤول الشركة بيسجّل الدخول، ويحدّد سقف الخصم الشهري ونسبة دعم الشركة، وبعدها بيطلّع لينك دعوة للموظفين.",
  "الموظف بيفتح اللينك ويسجّل بياناته، ويوافق بشكل واضح على الخصم من المرتب. كل الطلبات بتتجمع في فاتورة شهرية، والخصم ما بيعدّيش السقف اللي حدّدته الشركة.",
  "وبعد كده بيختار الفئة اللي تناسبه، سواء شغله في مصنع أو مكتب. يقدر يطلب الفطار والوجبة الرئيسية مسبقًا، قبل الساعة تمانية بالليل بتوقيت القاهرة.",
  "ولو الموظف مهتم بتغذيته أو إدارة وزنه، يقدر يجرّب وضع التغذية الذكية.",
  "في العرض التجريبي، بيدخل الوزن والطول، ويختار المستوى، ويجاوب على أسئلة عن السكر والضغط والحساسية، قبل ما يشوف نموذج لخطة وجبات الشغل لمدة شهر.",
  "ولو حب يبدّل الفراخ المشوية بسمك مثلًا، التبديل الذكي بيعدّل حجم الحصة عشان السعرات تفضل قريبة، وبيحسب البروتين والكربوهيدرات والدهون من جديد.",
  "وعشان نقلّل تكلفة التوصيل، بنجمّع طلبات كل شركة في ميعادين ثابتين ونوصلهم لنقطة واحدة، وكل وجبة عليها كود كيو آر. هدف التجربة إن تكلفة التوصيل تقلّ بأكتر من ستين في المية.",
  "دخل فِت شِفت هييجي من عمولة على الطلبات المجمّعة، واشتراكات للشركات، وخطط تغذية مدفوعة للموظفين.",
  "ومع النموذج الأولي الجاهز، خطوتنا الجاية تجربة لمدة تسعين يوم، في مصانع وشركات في مصر، بدعم من برنامج ستارت آي تي."
]
const timeLabel = (value: number) => [Math.floor(value / 60), Math.floor(value % 60)].map(n => String(n).padStart(2, '0')).join(':')

function Scene({ index, t }: { index: number; t: Translate }) {
  const cards = [
    [[Clock3, t('Employees', 'الموظفون'), t('Lost break time', 'وقت راحة ضائع')], [Receipt, t('HR teams', 'الموارد البشرية'), t('Messy allowances', 'بدلات معقدة')], [Utensils, t('Restaurants', 'المطاعم'), t('Fragmented orders', 'طلبات متفرقة')]],
    [[Building2, t('HR account', 'حساب الشركة'), t('Nile Engineering', 'مصنع النيل')], [Receipt, t('Monthly policy', 'سياسة شهرية'), t('EGP 1,800 · 30%', '١٨٠٠ ج.م. · ٣٠٪')], [Link2, t('Employee invite', 'دعوة الموظفين'), t('NILE-2026', 'NILE-2026')]],
    [[Check, t('Digital consent', 'موافقة رقمية'), t('Payroll opt-in', 'موافقة الخصم')], [Utensils, t('Three meal tiers', 'ثلاث فئات'), t('Pick breakfast & lunch', 'اختر الإفطار والغداء')], [Clock3, t('Pre-order cutoff', 'موعد إغلاق الطلبات'), t('8:00 PM Cairo', '٨ مساءً في القاهرة')]],
    [[Activity, t('Health check', 'فحص السلامة'), t('Review safety flags', 'راجع مؤشرات السلامة')], [Sparkles, t('Monthly plan', 'خطة شهرية'), t('Portioned menus', 'حصص محسوبة')], [RotateCcw, t('Macro-Swap', 'التبديل الذكي'), t('Chicken → fish', 'من الدجاج إلى السمك')]],
    [[QrCode, t('QR meal labels', 'رموز الوجبات'), t('Packed by order', 'تجهيز حسب الطلب')], [Truck, t('Fixed windows', 'موعدان ثابتان'), t('9:30 AM · 1:30 PM', '٩:٣٠ ص · ١:٣٠ م')], [Building2, t('90-day pilot', 'تجربة ٩٠ يومًا'), t('TIEC Start IT', 'TIEC Start IT')]],
  ] as const
  return <div className="scene-art" key={index}>
    <h2>{t(CHAPTERS[index][2], CHAPTERS[index][3])}</h2>
    <div className="scene-cards">{cards[index].map(([Icon, name, detail]) => <div className="scene-card" key={name}>
      <div className="scene-icon"><Icon size={19}/></div><strong>{name}</strong><span>{detail}</span>
    </div>)}</div>
  </div>
}

export default function HeroVideoShowcase({ t, lang }: { t: Translate; lang: 'en' | 'ar' }) {
  // one timing table per language: the Arabic read does not land on the English cue boundaries
  const narration = lang === 'ar' ? narrationAr : narrationEn
  const cueEnds = narration.cues.map(cue => cue.end)
  const audio = useRef<HTMLAudioElement>(null)
  const [time, setTime] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [started, setStarted] = useState(false)
  const [mute, setMute] = useState(false)
  const [rate, setRate] = useState(1)
  const [error, setError] = useState(false)
  const [duration, setDuration] = useState(240)
  const active = Math.max(0, narration.starts.findLastIndex(start => start <= time))
  const cueIndex = narration.cues.findIndex((cue, index) => cue.start <= time && cueEnds[index] > time)
  const cue = narration.cues[cueIndex]
  const caption = cue ? t(cue.text, AR[cueIndex]) : ''
  const words = caption.split(' ')
  const chunks = Math.ceil(words.length / 13)
  const chunk = cue ? Math.min(chunks - 1, Math.floor(chunks * (time - cue.start) / (cueEnds[cueIndex] - cue.start))) : 0
  const chunkSize = Math.ceil(words.length / chunks)
  const subtitle = words.slice(chunk * chunkSize, (chunk + 1) * chunkSize).join(' ')

  useEffect(() => {
    if (!playing) return
    let frame: number
    function sync() {
      if (audio.current) setTime(audio.current.currentTime)
      frame = requestAnimationFrame(sync)
    }
    frame = requestAnimationFrame(sync)
    return () => cancelAnimationFrame(frame)
  }, [playing])

  function seek(next: number) {
    if (!audio.current) return
    audio.current.currentTime = next
    setTime(next)
    setStarted(true)
  }

  async function toggle() {
    const player = audio.current
    if (!player) return
    setStarted(true)
    if (!player.paused) { player.pause(); return }
    if (time >= duration - 0.05 || player.ended) seek(0)
    try { await player.play(); setError(false) } catch { setError(true) }
  }

  return <section id="demo" className="hero">
    <div className="shell">
      <div className="hero-grid">
        <div className="hero-copy">
          <div className="hero-tag"><span/>{t('TIEC START IT · EGYPT', 'TIEC START IT · مصر')}</div>
          <h1>{t('Smart Corporate Meals & AI Nutrition,', 'وجبات ذكية للشركات وتغذية بالذكاء الاصطناعي،')} <em>{t('Deducted Monthly from Payroll.', 'بخصم شهري من الراتب.')}</em></h1>
          <p>{t('A workplace meal platform connecting Egyptian employers, employees, and kitchens. One order flow, from HR invite to batch drop-off.', 'منصة وجبات تربط الشركات والموظفين والمطاعم في مصر. رحلة واحدة من دعوة الموارد البشرية إلى التسليم المجمّع.')}</p>
          <div className="hero-actions">
            <button className="button primary" type="button" onClick={toggle}>{playing ? <Pause size={17}/> : <Play fill="currentColor" size={16}/>} {playing ? t('Pause the demo', 'أوقف العرض مؤقتًا') : t('Watch the 4-min demo', 'شاهد عرض ٤ دقائق')}</button>
            <a href="#portal" className="button hero-secondary">{t('Try the portal', 'جرّب البوابة')} <ArrowDown size={17}/></a>
          </div>
        </div>
        <div className="movie">
          <div className="movie-header"><span><Film size={16}/>{t('FitShift product walkthrough · Egyptian Arabic audio', 'جولة في FitShift · تعليق بالمصري')}</span><b dir="ltr">{timeLabel(duration)}</b></div>
          <div className={'movie-stage' + (playing ? ' playing' : '')}>
            <div className="radar" aria-hidden="true"><i/><i/><i/></div>
            <div className="movie-kicker"><i/><bdi dir="ltr">{String(active + 1).padStart(2, '0')} / 05</bdi> <span>·</span> {t(CHAPTERS[active][0], CHAPTERS[active][1])}</div>
            <Scene index={active} t={t}/>
            <div className="subtitle-box">{error ? t('Narration could not play. Try Play again.', 'تعذر تشغيل التعليق. حاول مجددًا.') : started && subtitle ? <span>{subtitle}</span> : <small>{t('FITSHIFT / PRODUCT DEMO', 'FITSHIFT / عرض المنتج')}</small>}</div>
          </div>
          <div className="movie-controls">
            <input className="seek" type="range" min="0" max={duration} step="0.01" value={time} dir="ltr" aria-label={t('Seek demo', 'التقدّم في العرض')} onChange={event => seek(Number(event.target.value))} style={{ '--progress': (time / duration) * 100 + '%' } as React.CSSProperties}/>
            <div className="control-row" dir="ltr">
              <div><button type="button" className="movie-play" onClick={toggle} aria-label={playing ? t('Pause', 'إيقاف مؤقت') : t('Play', 'تشغيل')}>{playing ? <Pause size={15} fill="currentColor"/> : <Play size={14} fill="currentColor"/>}</button>
              <button type="button" aria-label={t('Restart demo', 'إعادة العرض')} onClick={() => seek(0)}><RotateCcw size={16}/></button><span className="movie-time">{timeLabel(time)} <i>/</i> {timeLabel(duration)}</span></div>
              <div><button type="button" aria-label={mute ? t('Unmute', 'تشغيل الصوت') : t('Mute', 'كتم الصوت')} aria-pressed={mute} onClick={() => setMute(!mute)}>{mute ? <VolumeX size={17}/> : <Volume2 size={17}/>}</button>
              <button type="button" className="speed" aria-label={t('Playback speed', 'سرعة التشغيل')} onClick={() => { const next = rate === 1 ? 1.25 : 1; if (audio.current) audio.current.playbackRate = next; setRate(next) }}>{rate}x</button></div>
            </div>
          </div>
          <div className="chapters" aria-label={t('Chapters', 'الفصول')}>
            {CHAPTERS.map(([en, ar], i) => <button type="button" key={en} aria-pressed={active === i} onClick={() => seek(narration.starts[i])}>{t(en, ar)}{active === i && <ChevronRight size={13}/>}</button>)}
          </div>
          <audio ref={audio} src={lang === 'ar' ? '/demo-voiceover-eg.mp3' : '/demo-voiceover.mp3'} muted={mute} preload="metadata" onLoadedMetadata={() => { if (audio.current && Number.isFinite(audio.current.duration)) setDuration(audio.current.duration) }} onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} onEnded={() => { setPlaying(false); setTime(duration) }} onSeeked={() => { if (audio.current) setTime(audio.current.currentTime) }}/>
        </div>
      </div>
      <div className="hero-stats">
        <div><Building2/><span><strong>{t('3 connected roles', '٣ أدوار مترابطة')}</strong><small>{t('HR, employee, restaurant', 'الشركة والموظف والمطعم')}</small></span></div>
        <div><Truck/><span><strong>{t('2 daily drop-offs', 'موعدا تسليم يوميًا')}</strong><small>{t('Breakfast and lunch batches', 'دفعات الإفطار والغداء')}</small></span></div>
        <div><ArrowRight/><span><strong>{t('90-day pilot', 'تجربة لمدة ٩٠ يومًا')}</strong><small>{t('Industrial and corporate Egypt', 'المصانع والشركات في مصر')}</small></span></div>
      </div>
    </div>
  </section>
}

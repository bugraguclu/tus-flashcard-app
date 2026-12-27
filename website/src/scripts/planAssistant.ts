// Plan assistant on /calisma-plani/ (PlanAssistant.astro): the bear asks three questions, then shows one plan card and
// the card settings the plan would change. All numbers come from runPlanner, the same FSRS-6
// kernels as the full calculator under it. The "open in the web app" link carries the plan to the app's
// card-plan route, which asks for confirmation before it changes any setting.
//
// The bear talks to the reader as "sen": the site owner chose this voice for this section on
// 2026-12-05, as an exception to the corporate language in docs/YAZIM_DILI.md.
// ?padim=2|3|plan opens a later step directly, for checks.
import {
  ALL_COURSE_IDS,
  PLANNER_COURSES,
  PLANNER_EXAMS,
  PLANNER_LIMITS,
  daysUntilExamIso,
  formatDurationTr,
  formatTrInt,
  formatTrPct,
  runPlanner,
  todayUtcMs,
} from '../lib/studyPlanner';
import { cardPlanLink } from '../lib/plannerLinks';
import type { PlannerInput, PlannerResult, PlannerRetention, PlannerScope, StudyDaysPerWeek } from '../lib/studyPlanner';

type Step = 1 | 2 | 3 | 'plan';
type Pose = 'selam' | 'isaret' | 'kart' | 'kronometre' | 'dusun' | 'plan' | 'kutla' | 'onay';

interface State {
  adim: Step;
  cevap: Record<1 | 2 | 3, boolean>;
  sinav: string | null;
  gun: number;
  dersler: string[];
  kapsam: PlannerScope;
  mod: 'kart' | 'sure';
  yeni: number;
  dk: number;
  hafta: StudyDaysPerWeek;
  hedef: PlannerRetention;
  yeniElle: boolean;
  ince: boolean;
}

/** The app's deck-option defaults (lib/models.ts, lib/settingsStore.ts): the "before" column. */
const APP_DEFAULTS = { yeni: 20, tekrar: 200, hedef: 90 } as const;
const FREE_DAILY_CARDS = 100;
const BUFFER_DAYS = 14;
const MONTHS = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
const LOCATIVE: Record<string, string> = { Ocak: 'ta', Şubat: 'ta', Mart: 'ta', Nisan: 'da', Mayıs: 'ta', Haziran: 'da', Temmuz: 'da', Ağustos: 'ta', Eylül: 'de', Ekim: 'de', Kasım: 'da', Aralık: 'ta' };
const DAY_MS = 86_400_000;
const ICON = '/icons/plan.svg#i-';
const POSES: Pose[] = ['selam', 'isaret', 'kart', 'kronometre', 'dusun', 'plan', 'kutla', 'onay'];

export function initPlanAssistant(): void {
  const root = document.querySelector<HTMLElement>('[data-plan-asistan]');
  if (!root) return;
  const appUrl = root.dataset.appUrl ?? '/uygulama/';
  const query = new URLSearchParams(window.location.search);
  const el = <T extends HTMLElement = HTMLElement>(id: string): T => document.getElementById(`pa-${id}`) as T;
  const all = (selector: string): HTMLElement[] => Array.from(root.querySelectorAll<HTMLElement>(selector));
  const today = todayUtcMs();
  const L = PLANNER_LIMITS;

  const exams = PLANNER_EXAMS.map((exam) => ({ ...exam, days: daysUntilExamIso(exam.examDateIso, today) ?? 0 })).filter(
    (exam) => exam.days >= L.minDays,
  );
  const groupIds = (group: 'temel' | 'klinik'): string[] => PLANNER_COURSES.filter((c) => c.group === group).map((c) => c.id);
  const sameSet = (a: readonly string[], b: readonly string[]): boolean => a.length === b.length && [...a].sort().join() === [...b].sort().join();

  const D: State = {
    adim: 1,
    cevap: { 1: false, 2: false, 3: false },
    sinav: null,
    gun: 180,
    dersler: [...ALL_COURSE_IDS],
    kapsam: 'all',
    mod: 'kart',
    yeni: 60,
    dk: 120,
    hafta: 7,
    hedef: 90,
    yeniElle: false,
    ince: false,
  };

  /* ---------- helpers ---------- */
  const dateLabel = (offsetDays: number, withYear = true): string => {
    const d = new Date(today + offsetDays * DAY_MS);
    return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}${withYear ? ` ${d.getUTCFullYear()}` : ''}`;
  };
  /** "13 Mart’ta", "3 Ekim’de": the month name decides the locative ending. */
  const onDate = (offsetDays: number): string => {
    const label = dateLabel(offsetDays, false);
    return `${label}’${LOCATIVE[label.split(' ')[1]] ?? 'de'}`;
  };
  const plannerInput = (overrides: Partial<PlannerInput> = {}): Partial<PlannerInput> => ({
    mode: D.mod === 'sure' ? 'time' : 'exam',
    days: D.gun,
    scope: D.kapsam,
    selectedCourseIds: D.dersler,
    completedCards: 0,
    newPerDay: D.yeni,
    maxMinutes: D.dk,
    bufferDays: BUFFER_DAYS,
    studyDaysPerWeek: D.hafta,
    retention: D.hedef,
    ...overrides,
  });
  const plan = (): PlannerResult => runPlanner(plannerInput());
  const applyScope = (scope: PlannerScope): void => {
    D.kapsam = scope;
    if (scope === 'all') D.dersler = [...ALL_COURSE_IDS];
    else if (scope === 'temel') D.dersler = groupIds('temel');
    else if (scope === 'klinik') D.dersler = groupIds('klinik');
  };
  const detectScope = (): PlannerScope => {
    if (sameSet(D.dersler, ALL_COURSE_IDS)) return 'all';
    if (sameSet(D.dersler, groupIds('temel'))) return 'temel';
    if (sameSet(D.dersler, groupIds('klinik'))) return 'klinik';
    return 'custom';
  };
  const selectedCards = (): number => PLANNER_COURSES.filter((c) => D.dersler.includes(c.id)).reduce((sum, c) => sum + c.cards, 0);
  /** Until the reader moves the slider, the pace follows the lowest one that reaches the exam. */
  const followRecommendedPace = (): void => {
    if (D.yeniElle || D.dersler.length === 0) return;
    const recommended = runPlanner(plannerInput({ mode: 'exam' })).recommendedPace;
    D.yeni = recommended <= L.maxPace ? recommended : 60;
  };
  const examOf = (id: string | null) => exams.find((exam) => exam.id === id);
  const examName = (): string => examOf(D.sinav)?.shortName ?? 'Kendi tarihim';
  const mark = (node: HTMLElement, on: boolean): void => {
    node.classList.toggle('secili', on);
    const role = node.getAttribute('role');
    node.setAttribute(role === 'radio' || role === 'checkbox' ? 'aria-checked' : 'aria-pressed', on ? 'true' : 'false');
  };
  const icon = (name: string, cls = ''): string => `<svg${cls ? ` class="${cls}"` : ''} aria-hidden="true"><use href="${ICON}${name}"/></svg>`;

  /* ---------- option lists ---------- */
  const examList = el('sinavlar');
  const courseList = el('dersler');
  const examRow = (id: string, title: string, note: string, side: string): string =>
    `<button type="button" class="sec" role="radio" data-sinav="${id}"><span class="sec-ad"><b>${title}</b><small>${note}</small></span>${
      side ? `<em class="rakam">${side}</em>` : ''
    }<i class="nokta"></i></button>`;
  examList.innerHTML =
    exams.map((exam) => examRow(exam.id, exam.examDateLabel, exam.name, `<b>${Math.min(exam.days, L.maxDays)}</b> gün kaldı`)).join('') +
    examRow('ozel', 'Başka bir tarih', 'Kalan günü kendin gir', '');
  courseList.innerHTML = PLANNER_COURSES.map(
    (course) =>
      `<button type="button" class="ders" role="checkbox" data-ders="${course.id}"><i class="kutu">${icon('tik')}</i><b>${course.name}</b><em class="rakam">${formatTrInt(course.cards)}</em></button>`,
  ).join('');

  /* ---------- the bear ---------- */
  let lastPose = '';
  let lastBalloon = '';
  const say = (pose: Pose, title: string, note: string): void => {
    const key = `${title}|${note}`;
    const balloon = el('balon');
    if (key !== lastBalloon) {
      (balloon.querySelector('strong') as HTMLElement).innerHTML = title;
      (balloon.querySelector('span') as HTMLElement).innerHTML = note;
      balloon.classList.remove('yeni');
      void balloon.offsetWidth;
      balloon.classList.add('yeni');
      lastBalloon = key;
    }
    if (pose !== lastPose) {
      el<HTMLImageElement>('ayi').src = `/images/maskot/${pose}.webp`;
      lastPose = pose;
    }
  };

  /* ---------- drawing ---------- */
  const drawSteps = (): void => {
    const names = ['Sınav', 'Dersler', 'Günlük'];
    const values = [
      `${examName().replace(' TUS', '')} · ${D.gun} gün`,
      `${D.dersler.length} ders · ${formatTrInt(selectedCards())} kart`,
      D.mod === 'sure' ? `Günde ${formatDurationTr(D.dk)}` : `${D.yeni} yeni kart`,
    ];
    el('adimlar').innerHTML = ([1, 2, 3] as const)
      .map((n) => {
        const name = names[n - 1];
        if (D.adim === n) return `<li><span class="adim simdi" aria-current="step"><i>${n}</i>${name}</span></li>`;
        if (D.cevap[n]) {
          return `<li><button type="button" class="cip" data-adim="${n}" aria-label="${name}: ${values[n - 1]}. Değiştir"><small>${name}</small><b>${values[n - 1]}</b>${icon('kalem')}</button></li>`;
        }
        return `<li><span class="adim"><i>${n}</i>${name}</span></li>`;
      })
      .join('');
    el('sifirla').hidden = !(D.cevap[1] || D.cevap[2] || D.cevap[3]);
  };

  const drawQuestion1 = (): void => {
    for (const row of Array.from(examList.children) as HTMLElement[]) mark(row, row.dataset.sinav === D.sinav);
    el('ozelGun').hidden = D.sinav !== 'ozel';
    el('ozelSay').textContent = String(D.gun);
    const slider = el<HTMLInputElement>('ozelKaydir');
    slider.value = String(D.gun);
    slider.style.setProperty('--oran', String((D.gun - L.minDays) / (L.maxDays - L.minDays)));
    el<HTMLButtonElement>('devam1').disabled = !D.sinav;
    const weeks = Math.round(D.gun / 7);
    if (!D.sinav) {
      say('selam', 'Hangi sınava hazırlanıyorsun?', 'Üç soru soracağım, sonra planını tek kartta göstereceğim.');
    } else say('isaret', `<em>${D.gun} gün</em> var.`, `Yaklaşık ${weeks} hafta. Planı bu süreye göre kuracağım.`);
  };

  const drawQuestion2 = (): void => {
    for (const row of Array.from(courseList.children) as HTMLElement[]) mark(row, D.dersler.includes(row.dataset.ders ?? ''));
    for (const button of Array.from(el('kapsamlar').children) as HTMLElement[]) mark(button, button.dataset.kapsam === D.kapsam);
    const cards = selectedCards();
    el('dersToplam').textContent = `${D.dersler.length} ders · ${formatTrInt(cards)} kart`;
    el<HTMLButtonElement>('devam2').disabled = D.dersler.length === 0;
    const whole = D.dersler.length === PLANNER_COURSES.length;
    if (D.dersler.length === 0) {
      say('kart', 'En az bir ders seç.', 'Plan, seçtiğin derslerin kartlarıyla kurulur.');
    } else {
      say('kart', `<em>${formatTrInt(cards)} kart</em>, ${D.dersler.length} ders.`, whole ? 'Paketin tamamı. İstersen yalnız bir grubu ya da tek tek dersleri seç.' : 'Kart sayısı planın toplam yükünü belirler. Sonra da değiştirebilirsin.');
    }
  };

  const drawQuestion3 = (): void => {
    const timeMode = D.mod === 'sure';
    const r = plan();
    const t = r.target;
    for (const b of Array.from(el('modlar').children) as HTMLElement[]) mark(b, b.dataset.mod === D.mod);
    for (const b of Array.from(el('haftalar').children) as HTMLElement[]) mark(b, Number(b.dataset.hafta) === D.hafta);
    for (const b of Array.from(el('hedefler').children) as HTMLElement[]) mark(b, Number(b.dataset.hedef) === D.hedef);
    const min = timeMode ? L.minBudgetMin : L.minPace;
    const max = timeMode ? L.maxBudgetMin : L.maxPace;
    const value = timeMode ? D.dk : D.yeni;
    const slider = el<HTMLInputElement>('ayarKaydir');
    slider.min = String(min);
    slider.max = String(max);
    slider.step = timeMode ? '5' : '1';
    slider.value = String(value);
    slider.style.setProperty('--oran', String((value - min) / (max - min)));
    el('ayarEt').textContent = timeMode ? 'Günlük çalışma süresi (ortalama)' : 'Günlük yeni kart';
    el('ayarSay').textContent = timeMode ? formatDurationTr(value) : String(value);
    el('ayarBirim').textContent = timeMode ? '' : 'kart';
    el('olcekMin').textContent = timeMode ? formatDurationTr(min) : String(min);
    el('olcekMax').textContent = timeMode ? formatDurationTr(max) : String(max);
    const hint = el<HTMLButtonElement>('oneri');
    hint.hidden = timeMode || r.recommendedPace > L.maxPace || r.recommendedPace === D.yeni;
    if (!hint.hidden) {
      hint.textContent = `Sınava yetişen en düşük hız: ${r.recommendedPace}`;
      hint.dataset.v = String(r.recommendedPace);
    }
    const finish = t.finishDay;
    el('cBitis').innerHTML =
      finish !== null
        ? `<b class="rakam">${finish}. gün</b><small>${dateLabel(finish)}</small>`
        : `<b class="uyari">${'Yetişmiyor'}</b><small>${formatTrInt(t.introduced)} / ${formatTrInt(t.remainingCards)} kart ${'açılır'}</small>`;
    el('cOrt').innerHTML = `<b class="rakam">${formatTrInt(t.avgCards)} kart</b><small>~${formatDurationTr(t.avgMinutes)}${timeMode ? ` · ${r.activePace} yeni kart` : ''}</small>`;
    el('cTepe').innerHTML = `<b class="rakam">${formatTrInt(t.peakCards)} kart</b><small>~${formatDurationTr(t.peakMinutes)} · ${t.peakDay}. gün</small>`;
    el('canli').dataset.ton = r.verdict.tone;
    el('inceOzet').textContent = `Haftada ${D.hafta} gün · %${D.hedef} hatırlama`;
    el('inceIc').hidden = !D.ince;
    el('inceAc').setAttribute('aria-expanded', D.ince ? 'true' : 'false');
    el('ince').classList.toggle('acik', D.ince);

    const reachable = r.recommendedPace <= L.maxPace;
    if (finish === null) {
      say('dusun', 'Bu tempoyla yetişmiyor.', reachable ? `Sınava yetişmesi için günde en az <b>${r.recommendedPace} yeni kart</b> gerekiyor.` : 'Süre bu kadar karta dar. Daha az ders seçmeyi düşün.');
    } else if (timeMode && !r.timeBudgetFits) {
      say('dusun', 'Süre biraz dar.', `En düşük hızda bile ortalama ${formatDurationTr(t.avgMinutes)} gerekiyor.`);
    } else if (timeMode) {
      say('kronometre', `Günde <em>${r.activePace} yeni kart</em> sığıyor.`, `İlk tur ${finish}. günde, ${onDate(finish)} biter.`);
    } else say('kronometre', `İlk tur <em>${finish}. günde</em> biter.`, `Günde ortalama ${formatTrInt(t.avgCards)} kart, yaklaşık ${formatDurationTr(t.avgMinutes)}. Tekrarlar dahil.`);
  };

  const drawCurve = (r: PlannerResult): void => {
    const series = r.series.map((point) => point.totalCards);
    const n = series.length;
    const W = 320;
    const H = 64;
    const top = 6;
    // With rest days the daily load zigzags; a 7-day mean keeps the shape readable.
    const smooth = series.map((value, index) => {
      if (D.hafta === 7) return value;
      const from = Math.max(0, index - 6);
      let total = 0;
      for (let j = from; j <= index; j++) total += series[j];
      return total / (index - from + 1);
    });
    const peak = Math.max(...smooth, 1);
    const stride = Math.max(1, Math.floor(n / 80));
    const points: number[] = [];
    for (let i = 0; i < n; i += stride) points.push(i);
    if (points[points.length - 1] !== n - 1) points.push(n - 1);
    const x = (i: number): number => (i / Math.max(1, n - 1)) * W;
    const y = (value: number): number => top + (1 - value / peak) * (H - top - 1);
    const path = points.map((i, index) => `${index ? 'L' : 'M'}${x(i).toFixed(1)} ${y(smooth[i]).toFixed(1)}`).join(' ');
    const buffer = r.effectiveBufferDays;
    const finish = r.target.finishDay;
    let svg = `<path class="e-alan" d="${path} L${W} ${H} L0 ${H} Z"/>`;
    if (buffer > 0) svg += `<rect class="e-tampon" x="${x(n - buffer).toFixed(1)}" y="0" width="${(W - x(n - buffer)).toFixed(1)}" height="${H}"/>`;
    svg += `<path class="e-cizgi" d="${path}" vector-effect="non-scaling-stroke"/>`;
    if (finish !== null) svg += `<line class="e-bitis" x1="${x(finish - 1).toFixed(1)}" x2="${x(finish - 1).toFixed(1)}" y1="0" y2="${H}" vector-effect="non-scaling-stroke"/>`;
    el('egri').innerHTML = svg;
    el('egriOrta').textContent = finish !== null ? `Çizgi: ilk tur bitişi${buffer > 0 ? ` · gölge: son ${buffer} gün` : ''}` : `En yoğun gün ${formatTrInt(r.target.peakCards)} kart`;
  };

  /** The verdict in the bear's voice; runPlanner's own sentences are in the corporate voice. */
  const verdictText = (r: PlannerResult): { title: string; detail: string } => {
    const t = r.target;
    const buffer = r.effectiveBufferDays;
    const cadence = D.hafta === 7 ? 'her gün' : `haftada ${D.hafta} aktif günde`;
    if (t.finishDay === null) {
      const pct = Math.min(99, Math.round((t.introduced / Math.max(1, t.remainingCards)) * 100));
      return {
        title: `Bu tempoyla sınava kadar ${formatTrInt(t.introduced)} / ${formatTrInt(t.remainingCards)} kart (%${pct}) açılır.`,
        detail:
          r.recommendedPace <= L.maxPace
            ? `Tüm kartları ${buffer > 0 ? `son ${buffer} günlük tampon başlamadan` : 'sınav gününe kadar'} bitirmek için ${cadence} en az ${r.recommendedPace} yeni kart gerekir.`
            : `Seçili sürede tüm kartlar için günde ${r.recommendedPace} yeni kart gerekir. Süreyi uzat ya da daha az ders seç.`,
      };
    }
    if (D.mod === 'sure' && !r.timeBudgetFits) {
      return {
        title: `En düşük ${r.activePace} yeni kart/gün hızında bile ortalama ${formatDurationTr(t.avgMinutes)} gerekir.`,
        detail: 'Hedef hatırlamayı %85’e çekersen ya da daha az ders seçersen günlük süren kısalır.',
      };
    }
    if (r.verdict.tone === 'warn') {
      return {
        title: `İlk tur ${t.finishDay}. günde biter; en yoğun günde ~${formatDurationTr(t.peakMinutes)} çalışman gerekir.`,
        detail:
          D.hedef > 85
            ? `Günde ortalama ${formatDurationTr(t.avgMinutes)} çalışırsın. Zamanın darsa hedef hatırlamayı %85’e indir; tekrarların azalır.`
            : `Bu hızda en yoğun gün ${formatTrInt(t.peakCards)} karta çıkar. Deneme haftalarında yeni kart açmayı durdur, yalnız tekrarları bitir.`,
      };
    }
    return {
      title: t.reviewOnlyTailDays > 0 ? `İlk tur ${t.finishDay}. günde biter; son ${t.reviewOnlyTailDays} gün yalnız tekrar ve denemeye kalır.` : `Tüm kartlar ${t.finishDay}. günde tamamlanır.`,
      detail: `Günde ortalama ${formatTrInt(t.avgCards)} kart (~${formatDurationTr(t.avgMinutes)}). Son günlerde günlük tekrar sayın ${formatTrInt(t.endDayCards)} karta (${formatDurationTr(t.endDayMinutes)}) kadar iner.`,
    };
  };

  /** The link that opens this plan in the web app's card-plan route (it confirms before applying). */
  const appLink = (r: PlannerResult): string => cardPlanLink(appUrl, r);

  const drawPlan = (): void => {
    const r = plan();
    const t = r.target;
    const finish = t.finishDay;
    const text = verdictText(r);
    el('pkBaslik').textContent = finish !== null ? `İlk tur ${onDate(finish)} biter` : 'İlk tur sınava yetişmiyor';
    el('pkSinav').textContent = `${examName()} · ${D.dersler.length} ders · ${formatTrInt(t.remainingCards)} kart`;
    el('pkGun').textContent = String(D.gun);
    el('pkBitis').innerHTML = finish !== null ? `${finish}. gün <small>${dateLabel(finish)}</small>` : `${formatTrInt(t.introduced)} / ${formatTrInt(t.remainingCards)} kart <small>${'sınava kadar açılır'}</small>`;
    el('pkYuk').innerHTML = `Ort. ${formatTrInt(t.avgCards)} kart <small>en yoğun gün ${formatTrInt(t.peakCards)}</small>`;
    el('pkSure').innerHTML = `Ort. ${formatDurationTr(t.avgMinutes)} <small>en yoğun gün ${formatDurationTr(t.peakMinutes)}</small>`;
    el('pkAkil').innerHTML = `${formatTrPct(t.memorizedPct)} <small>${formatTrInt(t.memorized)} kart</small>`;
    drawCurve(r);
    el('hukum').dataset.ton = r.verdict.tone;
    el('hkRozet').textContent = r.verdict.badge;
    el('hkBaslik').textContent = text.title;
    el('hkDetay').textContent = text.detail;
    const fix = el<HTMLButtonElement>('hkDuzelt');
    fix.hidden = !r.verdict.fixAction;
    if (r.verdict.fixAction) fix.textContent = r.verdict.fixAction.label;

    // Card settings, before → after. The names are the app's own deck-option labels.
    const retention = (value: number): string => `0,${value}`;
    const rows = [
      {
        name: 'Günlük yeni kart',
        before: String(APP_DEFAULTS.yeni),
        after: String(r.activePace),
        why: D.mod === 'sure' ? `Günde ${formatDurationTr(D.dk)} ortalamaya sığan en yüksek hız.` : finish !== null ? `Seçilen tempo; ilk tur ${finish}. günde ${'biter'}.` : 'Seçilen tempo.',
      },
      {
        name: 'Günlük en fazla tekrar',
        before: String(APP_DEFAULTS.tekrar),
        after: '9.999',
        why: `En yoğun gün ${formatTrInt(t.peakCards)} kart. Sınır düşük kalırsa vadesi gelen tekrarlar ${'birikir'}.`,
      },
      { name: 'FSRS', before: 'Açık', after: 'Açık', why: 'Yeni kurulumda açık gelir. Bu tahmin FSRS-6 ile yapıldı.' },
      {
        name: 'Hedeflenen hatırlama oranı',
        before: retention(APP_DEFAULTS.hedef),
        after: retention(D.hedef),
        why:
          D.hedef === 90
            ? 'Önerilen değer; plan bununla hesaplandı.'
            : D.hedef === 85
              ? 'Daha az tekrar; kartlar biraz daha sık unutulur.'
              : 'Daha sık tekrar; daha az kart unutulur.',
      },
    ];
    let changed = 0;
    el('ayarTablo').innerHTML =
      '<div class="at-bas" role="row"><span role="columnheader">Ayar</span><span role="columnheader">Önce</span><i></i><span role="columnheader">Sonra</span></div>' +
      rows
        .map((row) => {
          const same = row.before === row.after;
          if (!same) changed++;
          return (
            `<div class="at-satir${same ? ' ayni' : ''}" role="row"><span class="at-ad" role="cell"><b>${row.name}</b><small>${row.why}</small></span>` +
            `<span class="at-once rakam" role="cell">${row.before}</span>` +
            (same
              ? '<i></i><span class="at-sonra rakam" role="cell"><small>değişmiyor</small></span>'
              : `<i class="at-ok">${icon('ok')}</i><span class="at-sonra rakam" role="cell">${row.after}</span>`) +
            '</div>'
          );
        })
        .join('');
    el('uyAlt').textContent = `Plan, deste ayarlarında ${changed} değeri değiştirir. Önce değerleri uygulamanın varsayılanlarıdır.`;
    const notes: string[] = [];
    if (D.hafta < 7) notes.push(`Haftada ${D.hafta} gün yeni kart açılır; kalan ${7 - D.hafta} gün yalnız tekrar.`);
    if (r.effectiveBufferDays > 0) notes.push(`Son ${r.effectiveBufferDays} gün yeni kart açılmaz, yalnız tekrar ve deneme.`);
    const note = el('planNot');
    note.hidden = notes.length === 0;
    note.textContent = notes.length ? `${notes.join(' ')} Bunlar ayar değil, planın varsayımıdır.` : '';
    el<HTMLAnchorElement>('webAc').href = appLink(r);

    const free = el('ucretsiz');
    let freeText = '';
    if (t.avgCards > FREE_DAILY_CARDS) freeText = `Ücretsiz planda günde ${FREE_DAILY_CARDS} kart reklamsızdır. Bu plan günde ortalama ${formatTrInt(t.avgCards)} karttır; ${FREE_DAILY_CARDS}’ü aşan kısım ${'reklamla sürer'}.`;
    else if (t.peakCards > FREE_DAILY_CARDS) freeText = `Ücretsiz planda günde ${FREE_DAILY_CARDS} kart reklamsızdır. Bu plan ortalamada ${'sığar'}; en yoğun günlerde (${formatTrInt(t.peakCards)} kart) aşan kısım ${'reklamla sürer'}.`;
    free.hidden = !freeText;
    (free.querySelector('span') as HTMLElement).textContent = freeText;

    if (r.verdict.tone === 'good') {
      say('plan', 'Planın <em>sınava yetişiyor.</em>', 'Beğendiysen web uygulamasında aç; ayarları orada onaylarsın. Cevaplarını yukarıdan değiştirebilirsin.');
    } else if (r.verdict.tone === 'warn') {
      say('plan', 'Yetişiyor ama <em>tempo yoğun.</em>', 'Uygulamadan önce günlük süreye bir bak. Cevaplarını yukarıdan değiştirebilirsin.');
    } else say('dusun', 'Bu hâliyle yetişmiyor.', 'Kartın altındaki öneriyi dene ya da cevaplarını yukarıdan değiştir.');
  };

  const draw = (): void => {
    el('duzen').dataset.adim = String(D.adim);
    for (const panel of all('[data-panel]')) {
      const open = String(D.adim) === panel.dataset.panel;
      if (open && panel.hidden) {
        panel.classList.remove('gir');
        void panel.offsetWidth;
        panel.classList.add('gir');
      }
      panel.hidden = !open;
    }
    drawSteps();
    if (D.adim === 1) drawQuestion1();
    else if (D.adim === 2) drawQuestion2();
    else if (D.adim === 3) drawQuestion3();
    else drawPlan();
  };
  const focusHeading = (): void => {
    const heading = root.querySelector<HTMLElement>(`[data-panel="${D.adim}"] h3`);
    if (!heading) return;
    heading.tabIndex = -1;
    heading.focus({ preventScroll: true });
  };
  const advance = (answered: 1 | 2 | 3): void => {
    D.cevap[answered] = true;
    const next = ([1, 2, 3] as const).find((n) => !D.cevap[n]);
    D.adim = next ?? 'plan';
    if (D.adim === 3) followRecommendedPace();
    draw();
    focusHeading();
    follow('start');
  };
  /**
   * The page follows the planner when a step opens or grows, so what appeared is on screen. Only a
   * reader's own tap calls this, never the page's load. 'start' shows a new step from its top,
   * 'end' brings the lower edge of a card that grew into view.
   */
  const follow = (edge: 'start' | 'end'): void => {
    const phone = window.matchMedia('(max-width: 860px)').matches;
    const panel = root.querySelector<HTMLElement>(`[data-panel="${D.adim}"]`)!;
    const box = (edge === 'end' ? panel : phone ? el('duzen') : panel.parentElement!).getBoundingClientRect();
    const top = (document.querySelector('header')?.offsetHeight ?? 0) + 16;
    const floor = window.innerHeight - 20;
    let delta = 0;
    if (edge === 'end') delta = Math.max(0, box.bottom - floor);
    else if (box.top < top || box.height > floor - top) delta = box.top - top;
    else if (box.bottom > floor) delta = box.bottom - floor;
    if (Math.abs(delta) > 2) window.scrollBy({ top: delta, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  };

  /* ---------- events ---------- */
  const closest = (event: Event, selector: string): HTMLElement | null => (event.target as Element | null)?.closest<HTMLElement>(selector) ?? null;
  examList.addEventListener('click', (event) => {
    const row = closest(event, '[data-sinav]');
    if (!row) return;
    D.sinav = row.dataset.sinav ?? null;
    const exam = examOf(D.sinav);
    if (exam) D.gun = Math.min(L.maxDays, exam.days);
    drawQuestion1();
    drawSteps();
    follow('end');
  });
  el<HTMLInputElement>('ozelKaydir').addEventListener('input', (event) => {
    D.gun = Number((event.target as HTMLInputElement).value);
    drawQuestion1();
  });
  el('devam1').addEventListener('click', () => {
    followRecommendedPace();
    advance(1);
  });
  el('kapsamlar').addEventListener('click', (event) => {
    const button = closest(event, '[data-kapsam]');
    if (!button) return;
    applyScope(button.dataset.kapsam as PlannerScope);
    drawQuestion2();
    follow('end');
  });
  courseList.addEventListener('click', (event) => {
    const row = closest(event, '[data-ders]');
    const id = row?.dataset.ders;
    if (!id) return;
    D.dersler = D.dersler.includes(id) ? D.dersler.filter((other) => other !== id) : [...D.dersler, id];
    D.kapsam = detectScope();
    drawQuestion2();
  });
  el('devam2').addEventListener('click', () => {
    followRecommendedPace();
    advance(2);
  });
  el('modlar').addEventListener('click', (event) => {
    const button = closest(event, '[data-mod]');
    if (!button) return;
    D.mod = button.dataset.mod === 'sure' ? 'sure' : 'kart';
    drawQuestion3();
  });
  el<HTMLInputElement>('ayarKaydir').addEventListener('input', (event) => {
    const value = Number((event.target as HTMLInputElement).value);
    if (D.mod === 'sure') D.dk = value;
    else {
      D.yeni = value;
      D.yeniElle = true;
    }
    drawQuestion3();
  });
  el('oneri').addEventListener('click', (event) => {
    D.yeni = Number((event.currentTarget as HTMLElement).dataset.v);
    D.yeniElle = true;
    drawQuestion3();
  });
  el('inceAc').addEventListener('click', () => {
    D.ince = !D.ince;
    drawQuestion3();
    if (D.ince) follow('end');
  });
  el('haftalar').addEventListener('click', (event) => {
    const value = Number(closest(event, '[data-hafta]')?.dataset.hafta);
    if (value !== 5 && value !== 6 && value !== 7) return;
    D.hafta = value;
    followRecommendedPace();
    drawQuestion3();
  });
  el('hedefler').addEventListener('click', (event) => {
    const value = Number(closest(event, '[data-hedef]')?.dataset.hedef);
    if (value !== 85 && value !== 90 && value !== 93) return;
    D.hedef = value;
    drawQuestion3();
  });
  el('devam3').addEventListener('click', () => advance(3));

  el('adimlar').addEventListener('click', (event) => {
    const chip = closest(event, '[data-adim]');
    if (!chip) return;
    D.adim = Number(chip.dataset.adim) as 1 | 2 | 3;
    draw();
    focusHeading();
    follow('start');
  });
  el('sifirla').addEventListener('click', () => {
    Object.assign(D, { adim: 1, cevap: { 1: false, 2: false, 3: false }, sinav: null, gun: 180, mod: 'kart', dk: 120, hafta: 7, hedef: 90, yeniElle: false, ince: false });
    applyScope('all');
    draw();
    focusHeading();
    follow('start');
  });
  el('hkDuzelt').addEventListener('click', () => {
    const patch = plan().verdict.fixAction?.patch;
    if (!patch) return;
    if (patch.scope) applyScope(patch.scope);
    if (patch.days) {
      D.sinav = 'ozel';
      D.gun = patch.days;
    }
    if (patch.mode) D.mod = patch.mode === 'time' ? 'sure' : 'kart';
    if (patch.newPerDay) {
      D.yeni = patch.newPerDay;
      D.yeniElle = true;
    }
    if (patch.retention) D.hedef = patch.retention;
    draw();
  });
  el('kopyala').addEventListener('click', (event) => {
    const label = (event.currentTarget as HTMLElement).querySelector('span') as HTMLElement;
    const original = label.textContent ?? '';
    void navigator.clipboard?.writeText(appLink(plan())).catch(() => undefined);
    label.textContent = 'Bağlantı kopyalandı';
    window.setTimeout(() => {
      label.textContent = original;
    }, 1800);
  });

  /* ---------- start ---------- */
  const startAt = query.get('padim');
  if (startAt === '2' || startAt === '3' || startAt === 'plan') {
    const first = exams[0];
    D.sinav = first ? first.id : 'ozel';
    if (first) D.gun = Math.min(L.maxDays, first.days);
    D.cevap[1] = true;
    if (startAt !== '2') D.cevap[2] = true;
    if (startAt === 'plan') D.cevap[3] = true;
    D.adim = startAt === 'plan' ? 'plan' : (Number(startAt) as 2 | 3);
    followRecommendedPace();
  }
  // Warm the other poses once the page is idle, so the bear changes without a flash.
  const preload = (): void => POSES.forEach((pose) => void (new Image().src = `/images/maskot/${pose}.webp`));
  if (typeof window.requestIdleCallback === 'function') window.requestIdleCallback(preload);
  else setTimeout(preload, 2000);
  draw();
}

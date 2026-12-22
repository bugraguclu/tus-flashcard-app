import { formatNumber as fmt } from '../lib/branchTable';
import { enhanceScoreKeyboard } from '../lib/scoreKeyboard';
import { estimateScores, gapToTarget, MIN_SCORE, rankBand, totalNetForTarget } from '../lib/tusScore';
import { initBranchLadder } from './branchLadder';
import { initScoreLog } from './scoreLogView';

const INPUT_KEY = 'tusankim:puan-girisi';
type Mode = 'genel' | 'ders';
type Group = 'temel' | 'klinik';

const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, Number.isFinite(n) ? n : 0));

export function initScoreCalculator(root: HTMLElement) {
  const $ = <T extends Element>(sel: string) => root.querySelector<T>(sel)!;
  const $$ = <T extends Element>(sel: string) => [...root.querySelectorAll<T>(sel)];
  const setText = (sel: string, value: string) => $$(sel).forEach((el) => {
    if (el.textContent !== value) el.textContent = value;
  });

  const totals: Record<Group, { d: HTMLInputElement; y: HTMLInputElement }> = {
    temel: { d: $('#tt-dogru'), y: $('#tt-yanlis') },
    klinik: { d: $('#kt-dogru'), y: $('#kt-yanlis') },
  };
  const penalty = $<HTMLInputElement>('#puan-kesinti');
  const warn = $<HTMLElement>('[data-score-warn]');
  const example = $<HTMLElement>('[data-score-example]');
  const modeButtons = $$<HTMLButtonElement>('[data-calc-mode]');
  const target = $<HTMLInputElement>('#target-score');
  const targetBranch = $<HTMLSelectElement>('#target-branch');
  const fields = $$<HTMLInputElement>('[data-score-field]');
  const courses = $$<HTMLInputElement>('[data-subj-kind="d"]').map((d) => ({
    id: d.dataset.subjId!,
    name: d.dataset.subjName!,
    group: d.dataset.subjGroup as Group,
    max: Number(d.dataset.subjMax),
    d,
    y: $<HTMLInputElement>(`#subj-${d.dataset.subjId}-y`),
  }));

  const updateLadder = initBranchLadder($('[data-ladder]'));
  const updateLog = initScoreLog($('[data-score-log]'), new Map(courses.map((c) => [c.id, c.name])));
  let mode: Mode = 'genel';
  let rawK = 0;

  /** Correct and wrong of one row, held inside the number of questions it has. */
  function answers(d: HTMLInputElement, y: HTMLInputElement, max: number) {
    const correct = clamp(Number(d.value), 0, max);
    const wrong = clamp(Number(y.value), 0, max);
    const safeWrong = Math.min(wrong, max - correct);
    const over = Number(d.value) > max || Number(y.value) > max || correct + wrong > max;
    return { correct, wrong: safeWrong, over, net: Math.max(0, correct - safeWrong / 4) };
  }

  function update() {
    let warning = '';
    const courseNets: Record<string, number> = {};
    if (mode === 'ders') {
      const sums = { temel: { d: 0, y: 0 }, klinik: { d: 0, y: 0 } };
      for (const c of courses) {
        const a = answers(c.d, c.y, c.max);
        if (a.over && !warning) warning = `${c.name} dersinde ${c.max} soru bulunmaktadır; doğru ve yanlış toplamı bu sayıyı geçemez.`;
        courseNets[c.id] = a.net;
        setText(`[data-subj-net="${c.id}"]`, fmt(a.net, 2));
        sums[c.group].d += a.correct;
        sums[c.group].y += a.wrong;
      }
      for (const group of ['temel', 'klinik'] as const) {
        totals[group].d.value = String(sums[group].d);
        totals[group].y.value = String(sums[group].y);
      }
    }
    const temel = answers(totals.temel.d, totals.temel.y, 100);
    const klinik = answers(totals.klinik.d, totals.klinik.y, 100);
    if (!warning && (temel.over || klinik.over)) {
      warning = `${temel.over ? 'Temel' : 'Klinik'} testte 100 soru bulunmaktadır; doğru ve yanlış toplamı bu sayıyı geçemez.`;
    }
    if (warn.textContent !== warning) warn.textContent = warning;
    warn.hidden = !warning;

    for (const [group, a] of [['temel', temel], ['klinik', klinik]] as const) {
      setText(`[data-test-bos="${group}"]`, String(100 - a.correct - a.wrong));
      setText(`[data-test-net="${group}"]`, fmt(a.net, 2));
    }
    const raw = estimateScores(temel.net, klinik.net);
    const factor = penalty.checked ? 0.95 : 1;
    const scores = { k: raw.k * factor, t: raw.t * factor };
    rawK = raw.k;
    for (const key of ['k', 't'] as const) {
      setText(`[data-out-${key}]`, fmt(scores[key], 1));
      setText(`[data-out-${key}-range]`, `${fmt(scores[key] - 1.5, 1)} – ${fmt(scores[key] + 1.5, 1)} arası`);
    }
    setText('[data-out-totnet]', fmt(temel.net + klinik.net, 2));
    const band = rankBand(scores.k);
    setText('[data-out-rank]', band.band);
    setText('[data-out-rank-note]', band.note);
    const below = [scores.k < MIN_SCORE && 'Klinik', scores.t < MIN_SCORE && 'Temel'].filter(Boolean);
    setText('[data-out-baraj]', below.length ? `${below.join(' ve ')} puanı 45 barajının altında` : 'İki puan da 45 barajının üstünde');
    setText('[data-out-penalty]', penalty.checked ? `%5 kesinti uygulandı; kesinti öncesi Klinik puanı ${fmt(raw.k, 1)}` : '');

    updateLadder(scores);
    updateLog({
      temel: temel.net, klinik: klinik.net, k: scores.k, penalty: penalty.checked, valid: !warning,
      ...(mode === 'ders' ? { courses: courseNets } : {}),
    });
    updateTarget();
  }

  function updateTarget() {
    const goal = targetBranch.value ? Number(targetBranch.value) : Number(target.value);
    const digits = targetBranch.value ? 2 : 1;
    setText('[data-target-val]', fmt(goal, digits));
    target.setAttribute('aria-valuetext', `${fmt(goal, digits)} puan`);
    const total = totalNetForTarget(goal, penalty.checked);
    setText('[data-req-total]', total === null ? 'Ulaşılamaz' : `~${total} net`);
    setText('[data-req-each]', total === null ? '–' : `~${Math.round(total / 2)} + ~${Math.round(total / 2)}`);
    const gap = gapToTarget(rawK, goal, penalty.checked);
    setText('[data-req-gap]',
      gap.kind === 'impossible'
        ? '%5 kesinti uygulandığında bu puana tam netle de ulaşılamamaktadır.'
        : gap.kind === 'reached'
          ? `Girilen netler bu hedefe yetmektedir${gap.surplus >= 0.05 ? ` (${fmt(gap.surplus, 1)} puan üstünde)` : ''}.`
          : `Girilen netlerle ${fmt(Math.max(gap.points, 0.1), 1)} puan eksik kalmaktadır. Fark, yalnız Klinikte yaklaşık ${gap.klinikNet} net ya da yalnız Temelde yaklaşık ${gap.temelNet} net artışla kapanmaktadır.`);
  }

  function setMode(next: Mode) {
    mode = next;
    $<HTMLElement>('[data-panel-genel]').hidden = mode === 'ders';
    $<HTMLElement>('[data-panel-ders]').hidden = mode !== 'ders';
    modeButtons.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.calcMode === mode)));
    update();
  }

  function remember() {
    example.hidden = true;
    try {
      const values = Object.fromEntries(fields.map((f) => [f.id, f.value]));
      localStorage.setItem(INPUT_KEY, JSON.stringify({ mode, penalty: penalty.checked, values }));
    } catch { /* Private browsing may refuse storage; the calculator works without it. */ }
  }
  function restore() {
    try {
      const saved = JSON.parse(localStorage.getItem(INPUT_KEY) ?? 'null');
      if (!saved || typeof saved.values !== 'object' || !saved.values) return;
      for (const field of fields) {
        const value = saved.values[field.id];
        if (typeof value === 'string' && /^\d{0,3}$/.test(value)) field.value = value;
      }
      penalty.checked = saved.penalty === true;
      mode = saved.mode === 'ders' ? 'ders' : 'genel';
      example.hidden = true;
    } catch { /* A damaged entry leaves the example numbers in place. */ }
  }

  fields.forEach((field) => {
    field.addEventListener('input', () => { update(); remember(); });
    // A tap replaces the number instead of adding digits to it.
    field.addEventListener('focus', () => field.select());
  });
  penalty.addEventListener('change', () => { update(); remember(); });
  modeButtons.forEach((b) => b.addEventListener('click', () => { setMode(b.dataset.calcMode as Mode); remember(); }));
  target.addEventListener('input', () => { targetBranch.value = ''; updateTarget(); });
  targetBranch.addEventListener('change', () => {
    if (targetBranch.value) target.value = targetBranch.value;
    updateTarget();
  });

  restore();
  setMode(mode);
  enhanceScoreKeyboard(root);
}

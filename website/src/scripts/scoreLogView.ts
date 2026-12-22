import { formatNumber, formatSigned } from '../lib/branchTable';
import { courseChanges, LOG_KEY, LOG_LIMIT, parseLog, sortLog, totalNet, type ScoreEntry } from '../lib/scoreLog';

export interface CurrentResult {
  temel: number;
  klinik: number;
  k: number;
  penalty: boolean;
  courses?: Record<string, number>;
  /** False while the numbers above cannot be an exam (more answers than questions). */
  valid: boolean;
}

const dateText = (iso: string) =>
  new Date(`${iso}T12:00:00`).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' });
const title = (e: ScoreEntry) => e.name || 'Deneme';

function today(): string {
  const d = new Date();
  return [d.getFullYear(), d.getMonth() + 1, d.getDate()].map((n) => String(n).padStart(2, '0')).join('-');
}

export function initScoreLog(root: HTMLElement, courseNames: Map<string, string>) {
  const $ = <T extends Element>(sel: string) => root.querySelector<T>(sel)!;
  const form = $<HTMLFormElement>('[data-log-form]');
  const name = $<HTMLInputElement>('#log-name');
  const date = $<HTMLInputElement>('#log-date');
  const currentText = $<HTMLElement>('[data-log-current]');
  const error = $<HTMLElement>('[data-log-error]');
  const status = $<HTMLElement>('[data-log-status]');
  let current: CurrentResult | null = null;

  const read = () => {
    try {
      return parseLog(localStorage.getItem(LOG_KEY));
    } catch {
      return [];
    }
  };
  function write(entries: ScoreEntry[]): boolean {
    try {
      localStorage.setItem(LOG_KEY, JSON.stringify(entries));
      return true;
    } catch {
      return false;
    }
  }
  function showError(text: string) {
    error.textContent = text;
    error.hidden = !text;
  }

  function cell(tag: 'td' | 'th', text: string, change?: number) {
    const el = document.createElement(tag);
    el.textContent = text;
    if (tag === 'th') el.setAttribute('scope', 'row');
    if (change) el.dataset.change = change > 0 ? 'up' : 'down';
    return el;
  }

  /** A column phones leave out; the total net stays. */
  function wide(text: string) {
    const el = cell('td', text);
    el.className = 'log-wide';
    return el;
  }

  function render() {
    const entries = read();
    $<HTMLElement>('[data-log-filled]').hidden = entries.length === 0;
    $<HTMLElement>('[data-log-penalty]').hidden = !entries.some((e) => e.penalty);
    // Newest first: the last exam is the one being looked at.
    const rows = entries.map((entry, i) => {
      const tr = document.createElement('tr');
      const head = cell('th', title(entry));
      const small = document.createElement('small');
      small.textContent = dateText(entry.date);
      head.append(small);
      const total = cell('td', formatNumber(totalNet(entry), 2));
      total.dataset.strong = '';
      const change = i > 0 ? totalNet(entry) - totalNet(entries[i - 1]) : null;
      const remove = document.createElement('button');
      remove.type = 'button';
      remove.textContent = 'Sil';
      remove.setAttribute('aria-label', `${title(entry)}, ${dateText(entry.date)} kaydını sil`);
      remove.addEventListener('click', () => removeEntry(entry));
      const action = document.createElement('td');
      action.append(remove);
      tr.append(
        head,
        wide(formatNumber(entry.temel, 2)),
        wide(formatNumber(entry.klinik, 2)),
        total,
        cell('td', change === null ? '–' : change === 0 ? '0,00' : formatSigned(change, 2), change ?? 0),
        cell('td', `${formatNumber(entry.k, 1)}${entry.penalty ? '*' : ''}`),
        action,
      );
      return tr;
    });
    $('[data-log-body]').replaceChildren(...rows.reverse());

    const compared = courseChanges(entries);
    $<HTMLElement>('[data-log-courses]').hidden = !compared;
    $<HTMLElement>('[data-log-courses-hint]').hidden = Boolean(compared);
    if (!compared) return;
    const label = (e: ScoreEntry) => `${title(e)} (${dateText(e.date)})`;
    $('[data-log-courses-note]').textContent = `${label(compared.before)} ile ${label(compared.after)} karşılaştırılmaktadır; neti en çok düşen ders en üsttedir.`;
    $('[data-log-courses-body]').replaceChildren(
      ...compared.rows.map((row) => {
        const tr = document.createElement('tr');
        tr.append(
          cell('th', courseNames.get(row.id) ?? row.id),
          cell('td', formatNumber(row.before, 2)),
          cell('td', formatNumber(row.after, 2)),
          cell('td', row.change === 0 ? '0,00' : formatSigned(row.change, 2), row.change),
        );
        return tr;
      }),
    );
  }

  function removeEntry(entry: ScoreEntry) {
    if (!write(read().filter((e) => e.id !== entry.id))) return showError('Kayıt silinemedi: tarayıcı, site verilerinin değiştirilmesine izin vermemektedir.');
    showError('');
    render();
    const undo = document.createElement('button');
    undo.type = 'button';
    undo.className = 'text-link';
    undo.textContent = 'Geri al';
    undo.addEventListener('click', () => {
      if (!write(sortLog([...read(), entry]))) return;
      status.textContent = 'Kayıt geri alındı.';
      render();
      name.focus({ preventScroll: true });
    });
    status.replaceChildren(`${title(entry)} silindi.`, undo);
    undo.focus({ preventScroll: true });
  }

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    status.textContent = '';
    if (!current?.valid) return showError('Doğru ve yanlış sayıları düzeltilmeden sonuç kaydedilememektedir.');
    const entries = read();
    if (entries.length >= LOG_LIMIT) return showError(`En fazla ${LOG_LIMIT} deneme kaydedilebilmektedir. Yeni kayıt için eski bir kaydın silinmesi gerekmektedir.`);
    const { valid: _valid, ...result } = current;
    const entry: ScoreEntry = { id: `${Date.now()}-${entries.length}`, date: date.value, name: name.value.trim(), ...result };
    if (!write(sortLog([...entries, entry]))) return showError('Kaydedilemedi: tarayıcı, site verilerinin saklanmasına izin vermemektedir.');
    showError('');
    name.value = '';
    status.textContent = `${title(entry)} kaydedildi.`;
    render();
  });
  // Another tab of the same browser may add or delete an exam.
  window.addEventListener('storage', (event) => {
    if (event.key === LOG_KEY || event.key === null) render();
  });

  date.value = today();
  date.max = today();
  render();

  return (next: CurrentResult) => {
    current = next;
    currentText.textContent = next.valid
      ? `Kaydedilecek sonuç: Temel ${formatNumber(next.temel, 2)} net, Klinik ${formatNumber(next.klinik, 2)} net, Klinik puanı ${formatNumber(next.k, 1)}${next.penalty ? ' (%5 kesintili)' : ''}`
      : '';
    if (next.valid) showError('');
  };
}

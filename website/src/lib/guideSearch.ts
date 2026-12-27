import type { WebsiteSearchEntry } from './websiteSearchIndex';

// Recognize a softened final consonant only before a known ending.
const hardConsonants: Record<string, string> = { g: 'k', b: 'p', d: 't' };
const softenedEnding = /^([a-z]{3,})([gbd])([iu](?:m(?:iz|uz)?|n(?:iz|uz|[aeiu]|d[ae]n?)?)?|[ae])$/;

type Word = { text: string; stem?: string };

export function guideSearchWords(value: string): string[] {
  return value.toLocaleLowerCase('tr').normalize('NFD').replace(/\p{M}/gu, '').replace(/ı/g, 'i')
    .match(/[a-z0-9]+/g) ?? [];
}

function wordsWithStems(value: string): Word[] {
  return guideSearchWords(value).map((text) => {
    const softened = text.match(softenedEnding);
    return softened ? { text, stem: softened[1] + hardConsonants[softened[2]] } : { text };
  });
}

function scoreWord(query: Word, candidate: Word): number {
  if (query.text === candidate.text) return 3;
  if (query.text.length >= 2 && candidate.text.startsWith(query.text)) return 2;
  // Check both directions, for "yedek" against "yedeği" and "yedeği" against "yedekler".
  if ((query.stem && candidate.text.startsWith(query.stem)) ||
      (candidate.stem && query.text === candidate.stem) ||
      (query.stem && query.stem === candidate.stem)) return 1;
  return 0;
}

export function createGuideSearch(entries: readonly WebsiteSearchEntry[]) {
  const indexed = entries.map((entry) => ({
    entry,
    title: wordsWithStems(entry.title),
    terms: wordsWithStems(entry.terms),
  }));

  return (value: string): WebsiteSearchEntry[] => {
    const query = wordsWithStems(value);
    if (!query.length) return [];
    const phrase = query.map((word) => word.text).join(' ');
    const hits = indexed.flatMap(({ entry, title, terms }) => {
      let score = 0;
      for (const word of query) {
        const titleScore = title.reduce((best, candidate) => Math.max(best, 3 * scoreWord(word, candidate)), 0);
        const termScore = terms.reduce((best, candidate) => Math.max(best, scoreWord(word, candidate)), 0);
        const match = Math.max(titleScore, termScore);
        if (!match) return [];
        score += match;
      }
      if (title.map((word) => word.text).join(' ') === phrase) score += 8;
      return [{ entry, score }];
    });
    return hits.sort((a, b) => b.score - a.score).map(({ entry }) => entry);
  };
}

/** Inline suggestions search the title and the answer; title hits come first, each in authored order. */
export function createSuggestionSearch(entries: readonly WebsiteSearchEntry[]) {
  const normalized = entries.map((entry) => ({
    entry,
    title: guideSearchWords(entry.title).join(' '),
    text: guideSearchWords(`${entry.title} ${entry.terms}`).join(' '),
  }));
  return (value: string): WebsiteSearchEntry[] => {
    const query = guideSearchWords(value);
    if (!query.length) return [];
    const inTitle = (title: string) => query.every((word) => title.includes(word));
    const hits = normalized.filter(({ text }) => query.every((word) => text.includes(word)));
    return [...hits.filter(({ title }) => inTitle(title)), ...hits.filter(({ title }) => !inTitle(title))]
      .slice(0, 8).map(({ entry }) => entry);
  };
}

/** Shared by the FAQ and guide pickers. Suggestions never hide the reading content. */
export function bindSuggestionSearch({ root, input, clear, drop, results, empty, status, find }: {
  root: HTMLElement;
  input: HTMLInputElement;
  clear: HTMLButtonElement;
  drop: HTMLElement;
  results: HTMLElement;
  empty: HTMLElement;
  status: HTMLElement;
  find: (query: string) => WebsiteSearchEntry[];
}) {
  let hits: WebsiteSearchEntry[] = [];
  let active = -1;
  const close = () => {
    drop.hidden = true;
    input.setAttribute('aria-expanded', 'false');
    input.removeAttribute('aria-activedescendant');
    active = -1;
    results.querySelectorAll('[aria-selected]').forEach((option) => option.setAttribute('aria-selected', 'false'));
  };
  const select = (index: number) => {
    const hit = hits[index];
    if (!hit) return;
    close();
    const url = new URL(hit.url, location.href);
    if (url.origin === location.origin && url.pathname === location.pathname && url.hash) {
      let target: HTMLElement | null;
      try { target = document.getElementById(decodeURIComponent(url.hash.slice(1))); } catch { return; }
      if (!target) return;
      let parent: HTMLElement | null = target;
      while (parent) {
        if (parent instanceof HTMLDetailsElement) parent.open = true;
        parent = parent.parentElement;
      }
      requestAnimationFrame(() => {
        target.focus({ preventScroll: true });
        target.scrollIntoView({ block: 'start', behavior: 'instant' });
      });
    } else location.assign(url.href);
  };
  const render = () => {
    hits = find(input.value);
    close();
    clear.hidden = !input.value;
    const querying = guideSearchWords(input.value).length > 0;
    drop.hidden = !querying;
    input.setAttribute('aria-expanded', String(querying));
    empty.hidden = !querying || hits.length > 0;
    status.textContent = !querying ? '' : hits.length ? 'Eşleşen sonuçlar hazır. Yukarı/aşağı oklarıyla seç; Enter ile aç, Escape ile listeyi kapat.' : 'Sonuç bulunamadı';
    results.replaceChildren(...hits.map((item, index) => {
      const option = document.createElement('button');
      option.type = 'button';
      option.id = `${input.id}-option-${index}`;
      option.setAttribute('role', 'option');
      option.setAttribute('aria-selected', 'false');
      option.tabIndex = -1;
      const title = document.createElement('strong');
      const context = document.createElement('span');
      title.textContent = item.title;
      context.textContent = item.sub;
      option.append(title, context);
      option.addEventListener('mousedown', (event) => event.preventDefault());
      option.addEventListener('click', () => select(index));
      return option;
    }));
  };
  const move = (direction: number) => {
    if (drop.hidden) render();
    if (!hits.length) return;
    active = active < 0 ? (direction > 0 ? 0 : hits.length - 1) : (active + direction + hits.length) % hits.length;
    const options = [...results.children] as HTMLElement[];
    options.forEach((option, index) => option.setAttribute('aria-selected', String(index === active)));
    input.setAttribute('aria-activedescendant', options[active].id);
    // Scroll only the suggestion viewport; keep focus and the page on the input.
    const option = options[active];
    const top = option.offsetTop;
    if (top < results.scrollTop) results.scrollTop = top;
    else if (top + option.offsetHeight > results.scrollTop + results.clientHeight) {
      results.scrollTop = top + option.offsetHeight - results.clientHeight;
    }
  };
  input.addEventListener('input', render);
  input.addEventListener('focus', render);
  input.addEventListener('click', () => { if (drop.hidden) render(); });
  clear.addEventListener('click', () => {
    input.value = '';
    input.focus({ preventScroll: true });
    render();
  });
  input.addEventListener('keydown', (event) => {
    if (event.defaultPrevented || event.isComposing || event.altKey || event.ctrlKey || event.metaKey || (event.shiftKey && event.key !== 'Tab')) return;
    if (event.key === 'Escape') { event.preventDefault(); close(); }
    else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault(); move(event.key === 'ArrowDown' ? 1 : -1);
    } else if (event.key === 'Enter' && !drop.hidden && hits.length) {
      event.preventDefault(); select(active < 0 ? 0 : active);
    }
  });
  document.addEventListener('pointerdown', (event) => {
    if (event.target instanceof Node && !root.contains(event.target)) close();
  });
  root.addEventListener('focusout', (event) => {
    if (!(event.relatedTarget instanceof Node) || !root.contains(event.relatedTarget)) close();
  });
  // Restore a browser-preserved query without opening a popup over an unfocused page.
  window.addEventListener('pageshow', () => { clear.hidden = !input.value; close(); });
}

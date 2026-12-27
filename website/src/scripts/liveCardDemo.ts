import { isDemoShortcut } from './demoKeyboard';
import { setupDemoControls, type DemoGrade, type DemoDeckChoice } from './demoControls';
import { homeDemoDecks, deckContains } from './demoDeckTree';
import { renderDemoDeckList } from './demoDeckList';
type Part = { type: 'text'; value: string } | { type: 'cloze'; index: number; answer: string; hint?: string };
type Card = { qid: string; sinav: string; ders: string; activeCloze?: number; parts: Part[]; extra: string; id: string; deckId: string; personal?: boolean; choice?: { options: string[]; answer: number } };
type Intervals = Record<DemoGrade, string>;
type Schedule = { first: Intervals; again: Record<'again' | 'hard' | 'good', Intervals>; minutes: Record<'again' | 'hard' | 'good', number> };
/** A card in its learning steps: when it is due again and the grade that sent it there. */
type Learning = { due: number; last: 'again' | 'hard' | 'good' };
type Snapshot = { scope: string; currentId: string; reviewed: Set<string>; learning: Map<string, Learning>; answers: number };

const LETTERS = ['A', 'B', 'C', 'D', 'E'];

/** The time left as the app writes it: 9:05, then 45sn. */
function countdownText(ms: number): string {
  const seconds = Math.max(0, Math.ceil(ms / 1000));
  return seconds >= 60 ? `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}` : `${seconds}sn`;
}

export function initLiveCardDemos() {
  document.querySelectorAll<HTMLElement>('[data-live-demo]').forEach((root) => {
    if (root.dataset.ready) return;
    root.dataset.ready = '1';
    const find = <T extends HTMLElement>(selector: string) => root.querySelector<T>(selector)!;
    const body = find<HTMLElement>('[data-demo-body]');
    const extra = find<HTMLElement>('[data-demo-extra]');
    const revealWrap = find<HTMLElement>('[data-demo-reveal-wrap]');
    const revealButton = find<HTMLButtonElement>('[data-demo-reveal]');
    const grades = find<HTMLElement>('[data-demo-grades]');
    const live = find<HTMLElement>('[data-demo-live]');
    const status = find<HTMLElement>('[data-demo-status]');
    const retry = find<HTMLButtonElement>('[data-demo-retry]');
    const undo = find<HTMLButtonElement>('[data-home-undo]');
    const hint = find<HTMLElement>('[data-demo-hint]');
    const options = find<HTMLElement>('[data-demo-options]');
    const stage = find<HTMLElement>('[data-demo-stage]');
    const rest = find<HTMLElement>('[data-demo-rest]');
    const restPrimary = find<HTMLButtonElement>('[data-demo-rest-primary]');
    const schedule: Schedule = JSON.parse(root.dataset.schedule!);
    let cards: Card[] = [];
    let scope = 'tus-cards';
    /** The card on screen; empty when the deck has none left to show. */
    let currentId = '';
    let revealed = false;
    let picked = -1;
    let answers = 0;
    let restTimer = 0;
    let page: 'decks' | 'study' = 'decks';
    // Like the app's first open: the first branch shows its courses, so the screen is not three rows.
    const expanded = new Set(['tus-cards', 'temel']);
    const reviewed = new Set<string>();
    const learning = new Map<string, Learning>();
    const customDecks: DemoDeckChoice[] = [];
    let sampleDecks: DemoDeckChoice[] = [];
    const history: Snapshot[] = [];
    let controls: ReturnType<typeof setupDemoControls>;
    const inScope = (id: string, deckId: string) => deckContains([...sampleDecks, ...customDecks], id, deckId);
    const visible = () => cards.filter((card) => inScope(scope, card.deckId));
    const active = () => visible().find((card) => card.id === currentId);
    const newCount = (id: string) => cards.filter((card) => inScope(id, card.deckId) && !reviewed.has(card.id)).length;
    const learnCount = (id: string) => cards.filter((card) => inScope(id, card.deckId) && learning.has(card.id)).length;
    const countLabel = (id: string) => `${newCount(id)} yeni · ${learnCount(id)} öğrenme`;
    const decks = (): DemoDeckChoice[] => [
      { id: 'all', title: 'Tüm desteler', isAll: true },
      ...[...sampleDecks, ...customDecks].map((deck) => ({ ...deck, counts: countLabel(deck.id), cardCount: cards.filter((card) => inScope(deck.id, card.deckId)).length })),
    ];
    function renderDecks() {
      renderDemoDeckList({ root, decks: decks(), expanded, counts: (id) => ({ new: newCount(id), learning: learnCount(id), review: 0 }), select: selectDeck });
    }
    function showPage(next: 'decks' | 'study', focus = false) {
      page = next;
      root.dataset.demoPage = next;
      find('[data-demo-screen=decks]').hidden = next !== 'decks';
      find('[data-demo-screen=study]').hidden = next !== 'study';
      if (next === 'decks') renderDecks();
      if (focus) {
        const target = next === 'decks'
          ? root.querySelector<HTMLElement>(`[data-demo-study="${scope}"]`) ?? find('[data-demo-deck-heading]')
          : body;
        target.focus({ preventScroll: true });
      }
    }
    function render() {
      const card = active();
      body.replaceChildren();
      find('[data-demo-deck-title]').textContent = decks().find((deck) => deck.id === scope)?.title ?? 'TUS Kartları';
      find('[data-demo-course]').textContent = card?.ders ?? 'Kendi kartların';
      controls?.refreshSidebar();
      renderDecks();
      window.clearInterval(restTimer);
      const resting = !card && visible().length > 0;
      stage.hidden = resting;
      rest.hidden = !resting;
      find('[data-demo-answer]').hidden = resting;
      if (resting) renderRest();
      find('[data-demo-new-count]').textContent = String(newCount(scope));
      find('[data-demo-learn-count]').textContent = String(learnCount(scope));
      find('[data-demo-new-count]').classList.toggle('is-current', Boolean(card && !reviewed.has(card.id)));
      find('[data-demo-learn-count]').classList.toggle('is-current', Boolean(card && learning.has(card.id)));
      undo.disabled = history.length === 0;
      revealButton.disabled = !card;
      revealWrap.hidden = revealed || !card;
      grades.hidden = !revealed || !card;
      find('[data-demo-ask]').hidden = grades.hidden;
      options.replaceChildren();
      options.hidden = !card?.choice;
      if (!card) {
        body.textContent = 'Bu destede henüz kart yok. Örnek kartlar için başka bir deste seçilir.';
        hint.textContent = '';
        extra.hidden = true; return;
      }
      const intervals = learning.has(card.id) ? schedule.again[learning.get(card.id)!.last] : schedule.first;
      root.querySelectorAll<HTMLElement>('[data-demo-interval]').forEach((label) => { label.textContent = intervals[label.dataset.demoInterval as DemoGrade]; });
      body.classList.toggle('is-choice', Boolean(card.choice));
      renderHint(card);
      if (card.choice) renderOptions(card.choice);
      for (const part of card.parts) {
        if (part.type === 'cloze' && part.index === (card.activeCloze ?? 1)) {
          const span = document.createElement('span');
          span.className = revealed ? 'demo-cloze-revealed' : 'demo-cloze';
          span.textContent = revealed ? part.answer : part.hint ? `[${part.hint}]` : '[…]';
          body.append(span);
        } else body.append(document.createTextNode(part.type === 'cloze' ? part.answer : part.value));
      }
      if (revealed && card.personal) {
        const answer = document.createElement('p'); answer.className = 'demo-personal-answer'; answer.textContent = card.extra; body.append(answer);
      }
      extra.textContent = card.personal ? '' : card.extra;
      extra.hidden = !revealed || !card.extra || Boolean(card.personal);
    }
    /** The line over the question says what this card asks for, and how a picked option went. */
    function renderHint(card: Card) {
      const right = picked === card.choice?.answer;
      hint.className = 'demo-hint';
      if (!card.choice) {
        hint.textContent = card.personal ? 'Cevabı düşün, sonra aç' : 'Boşluğu tahmin et, cevabı aç';
        hint.classList.toggle('is-done', revealed);
      } else if (!revealed) hint.textContent = 'Doğru şıkkı seç';
      else if (picked < 0) hint.textContent = `Doğru cevap: ${LETTERS[card.choice.answer]}`;
      else {
        hint.textContent = right ? 'Doğru' : `Yanlış, doğru cevap: ${LETTERS[card.choice.answer]}`;
        hint.classList.add(right ? 'is-right' : 'is-wrong');
      }
    }
    function renderOptions({ options: texts, answer }: { options: string[]; answer: number }) {
      options.append(...texts.map((text, index) => {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'demo-option';
        button.dataset.demoOption = String(index);
        const letter = document.createElement('span'); letter.className = 'demo-option-letter'; letter.textContent = LETTERS[index];
        const label = document.createElement('span'); label.textContent = text;
        button.append(letter, label);
        if (revealed) {
          button.disabled = true;
          if (index === answer) button.classList.add('is-right');
          else if (index === picked) button.classList.add('is-wrong');
        }
        button.addEventListener('click', () => pick(index));
        return button;
      }));
    }
    /** What the app shows with no card in front: a learning card still to come, or done for today. */
    function renderRest() {
      const waiting = visible().filter((card) => learning.has(card.id));
      const due = Math.min(...waiting.map((card) => learning.get(card.id)!.due));
      const title = decks().find((deck) => deck.id === scope)?.title ?? 'TUS Kartları';
      const next = sampleDecks.find((deck) => deck.id.startsWith('course-') && !inScope(scope, deck.id) && newCount(deck.id) > 0);
      find('[data-demo-rest-wait]').toggleAttribute('hidden', !waiting.length);
      find('[data-demo-rest-done]').hidden = waiting.length > 0;
      find('[data-demo-rest-title]').textContent = waiting.length ? 'Şimdilik hepsi bu kadar' : 'Bugünlük bitti';
      find('[data-demo-rest-text]').textContent = waiting.length
        ? `Şu anda hazır olan tüm kartları tamamladın. ${waiting.length} kart süre dolunca gösterilecek. İstersen beklemeden devam edebilirsin.`
        : `“${title}” destesi için bugünlük tüm kartlar tamamlandı.`;
      find('[data-demo-rest-total]').textContent = String(answers);
      restPrimary.hidden = !waiting.length && !next;
      restPrimary.textContent = waiting.length ? 'Beklemeden çalış' : `Sıradaki: ${next?.title ?? ''}`;
      restPrimary.onclick = () => {
        if (waiting.length) { waiting.forEach((card) => { learning.get(card.id)!.due = 0; }); advance(); focusCard(); }
        else if (next) selectDeck(next.id);
      };
      const countdown = find('[data-demo-rest-countdown]');
      countdown.hidden = !waiting.length;
      if (!waiting.length) return;
      const tick = () => {
        const left = due - Date.now();
        if (left > 0) countdown.textContent = countdownText(left);
        else advance();
      };
      restTimer = window.setInterval(tick, 1000); tick();
    }
    /** Learning cards that are due come first, then new cards in order, as in the app's queue. */
    function nextId(): string {
      const now = Date.now();
      const due = visible().filter((card) => (learning.get(card.id)?.due ?? Infinity) <= now)
        .sort((a, b) => learning.get(a.id)!.due - learning.get(b.id)!.due);
      return (due[0] ?? visible().find((card) => !reviewed.has(card.id)))?.id ?? '';
    }
    function show(id: string) {
      currentId = id;
      revealed = false; picked = -1; render();
      root.querySelector('[data-demo-scroll]')?.scrollTo({ top: 0 });
      const card = active();
      live.textContent = card ? `${card.ders}. ${card.choice ? 'Beş şıklı soru.' : 'Boşluk doldurma kartı.'}`
        : visible().length ? find('[data-demo-rest-title]').textContent! : 'Yeni deste hazır. İlk kart eklenebilir.';
    }
    const advance = () => show(nextId());
    function focusCard() {
      const target = rest.hidden
        ? options.querySelector<HTMLButtonElement>('button') ?? revealButton
        : restPrimary.hidden ? find<HTMLButtonElement>('[data-demo-rest-decks]') : restPrimary;
      target.focus({ preventScroll: true });
    }
    function pick(index: number) {
      if (revealed) return;
      picked = index; reveal(true);
    }
    function selectDeck(id: string) { scope = id; advance(); showPage('study', !root.querySelector('dialog[open]')); }
    function reveal(moveFocus = document.activeElement === revealButton || document.activeElement === body) {
      const card = active();
      if (revealed || !card) return;
      revealed = true; render();
      const answer = card.personal ? card.extra : card.choice ? card.choice.options[card.choice.answer]
        : card.parts.flatMap((part) => part.type === 'cloze' && part.index === (card.activeCloze ?? 1) ? [part.answer] : []).join(', ');
      live.textContent = card.choice && picked >= 0 ? `${hint.textContent}. ${answer}.` : `Cevap: ${answer}.`;
      if (moveFocus) find<HTMLButtonElement>('[data-demo-grade="good"]').focus({ preventScroll: true });
    }
    function grade(rating: DemoGrade) {
      const card = active();
      if (!revealed || !card) return;
      history.push({ scope, currentId, reviewed: new Set(reviewed), learning: new Map(learning), answers });
      const last = learning.get(card.id)?.last;
      reviewed.add(card.id); answers += 1;
      // Good moves a new card to the second step and takes a card on that step out of learning.
      if (rating === 'easy' || (rating === 'good' && last === 'good')) learning.delete(card.id);
      else learning.set(card.id, { due: Date.now() + schedule.minutes[rating] * 60_000, last: rating === 'hard' && last === 'good' ? 'good' : rating });
      advance(); focusCard();
    }
    undo.addEventListener('click', () => {
      const previous = history.pop(); if (!previous) return;
      scope = previous.scope; answers = previous.answers; reviewed.clear(); previous.reviewed.forEach((id) => reviewed.add(id));
      learning.clear(); previous.learning.forEach((state, id) => learning.set(id, state));
      show(previous.currentId); live.textContent = 'Son değerlendirme geri alındı.';
      focusCard();
    });
    revealButton.addEventListener('click', () => reveal());
    find('[data-demo-rest-decks]').addEventListener('click', () => showPage('decks', true));
    find('[data-demo-back]').addEventListener('click', () => showPage('decks', true));
    find('[data-demo-reset]').addEventListener('click', () => {
      reviewed.clear(); learning.clear(); history.length = 0; answers = 0; advance();
      live.textContent = 'Deneme ilerlemesi sıfırlandı.';
    });
    root.querySelectorAll<HTMLButtonElement>('[data-demo-grade]').forEach((button) => button.addEventListener('click', () => grade(button.dataset.demoGrade as DemoGrade)));
    root.addEventListener('keydown', (event) => {
      if (!isDemoShortcut(event)) return;
      if (page !== 'study') return;
      if (event.key === 'Escape') { event.preventDefault(); showPage('decks', true); return; }
      const letter = active()?.choice && !revealed ? LETTERS.indexOf(event.key.toLocaleUpperCase('en')) : -1;
      if (letter >= 0) {
        event.preventDefault(); pick(letter);
      } else if ((event.key === ' ' || event.key === 'Enter') && event.target === body && !revealed) {
        event.preventDefault(); reveal();
      } else if (revealed && /^[1-4]$/.test(event.key)) {
        event.preventDefault(); grade((['again', 'hard', 'good', 'easy'] as DemoGrade[])[Number(event.key) - 1]);
      }
    });
    async function loadCards() {
      retry.hidden = true; status.textContent = 'Kartlar yükleniyor…';
      try {
        const response = await fetch(root.dataset.cardsUrl!);
        if (!response.ok) throw new Error('Demo request failed');
        const data: Card[] = await response.json();
        if (!Array.isArray(data) || data.length !== Number(root.dataset.cardCount) || data.some((card) => !Array.isArray(card.parts) || !card.qid || !card.ders)) throw new Error('Invalid demo data');
        const courses = [...new Set(data.map((card) => card.ders))];
        cards = data.map((card, index) => ({ ...card, id: `sample-${index}`, deckId: `course-${courses.indexOf(card.ders)}` }));
        sampleDecks = homeDemoDecks(courses);
        controls = setupDemoControls(root, {
          decks, selectedDeck: () => scope, selectDeck,
          openDecks: () => showPage('decks'),
          cards: () => cards.map((card) => ({ id: card.id, deckId: card.deckId, title: card.parts.map((part) => part.type === 'text' ? part.value : '[…]').join('') })),
          selectCard: (id) => { const card = cards.find((item) => item.id === id)!; scope = card.deckId; show(id); showPage('study'); },
          createDeck: (title) => { const id = `personal-${customDecks.length}`; customDecks.push({ id, title }); return id; },
          addCard: (deckId, front, back) => {
            const id = `personal-card-${cards.length}`;
            cards.push({ id, deckId, qid: id, ders: decks().find((deck) => deck.id === deckId)?.title ?? '', sinav: '', personal: true, parts: [{ type: 'text', value: front }], extra: back });
            scope = deckId; show(id); showPage('study');
          },
        });
        find<HTMLButtonElement>('[data-demo-scope]').disabled = false;
        advance(); live.textContent = ''; showPage(page); status.hidden = true;
      } catch {
        status.textContent = 'Kartlar yüklenemedi. Yeniden denenebilir ya da çıkmış soru analizine bakılabilir.'; retry.hidden = false;
      }
    }
    retry.addEventListener('click', loadCards); void loadCards();
  });
}

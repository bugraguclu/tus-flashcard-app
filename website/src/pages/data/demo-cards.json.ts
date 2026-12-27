import type { APIRoute } from 'astro';
import demoCards from '../../data/generated/demo-cards.json';
import { DEMO_CHOICES } from '../../data/demoChoices';

// Only public demo fields reach the browser; the first question stays in HTML. The five-option
// questions stand between the cloze cards, so both kinds turn up early.
const cards = demoCards.flatMap((card, index) => [
  {
    qid: card.qid,
    sinav: card.sinav,
    ders: card.ders,
    activeCloze: card.activeCloze,
    parts: card.parts,
    extra: card.extra,
    ...('editorialCorrection' in card ? { editorialCorrection: card.editorialCorrection } : {}),
  },
  ...DEMO_CHOICES.filter((choice) => choice.after === index + 1).map(({ qid, ders, stem, options, answer }) => ({
    qid, sinav: '', ders, parts: [{ type: 'text', value: stem }], extra: '', choice: { options, answer },
  })),
]);

export const GET: APIRoute = () => new Response(JSON.stringify(cards), {
  headers: { 'Content-Type': 'application/json; charset=utf-8' },
});

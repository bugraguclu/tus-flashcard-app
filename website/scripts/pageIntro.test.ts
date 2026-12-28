import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';

// Every page starts at the logo's left edge and at one height. These checks keep a new page from
// writing a top of its own again.
const root = new URL('../src/', import.meta.url).pathname;
const files = readdirSync(root, { recursive: true, encoding: 'utf8' })
  .filter((name) => name.endsWith('.astro'))
  .map((name) => ({ name, text: readFileSync(join(root, name), 'utf8') }));

test('page titles come from PageIntro', () => {
  // The home page opens with its picture and the 404 page is one centred message.
  const allowed = new Set(['components/PageIntro.astro', 'components/home/HomeHero.astro', 'pages/404.astro']);
  const own = files.filter(({ name, text }) => !allowed.has(name) && /<h1[\s>]/.test(text)).map(({ name }) => name);
  assert.deepEqual(own, []);
});

test('no page centres a narrow text column', () => {
  const allowed = new Set(['pages/404.astro']);
  const own = files.filter(({ name, text }) => name.startsWith('pages/') && !allowed.has(name)
    && [...text.matchAll(/class="([^"]*)"/g)].some(([, list]) => /\bmx-auto\b/.test(list) && /\bmax-w-(?!content\b)/.test(list)))
    .map(({ name }) => name);
  assert.deepEqual(own, []);
});

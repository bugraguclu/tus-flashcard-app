import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { test } from 'node:test';

// The site and the app share one press, one menu and one easing (lib/motion.ts). These checks keep a
// new page from bringing a second set with it.
const root = new URL('../src/', import.meta.url).pathname;
const files = readdirSync(root, { recursive: true, encoding: 'utf8' })
  .filter((name) => /\.(astro|css|ts)$/.test(name))
  .map((name) => ({ name: relative(root, join(root, name)), text: readFileSync(join(root, name), 'utf8') }));

/** The rules of a stylesheet that are not inside an `@media (hover: hover)` block. */
function outsideHoverMedia(css: string): string {
  let result = '';
  let rest = css.replace(/\/\*[\s\S]*?\*\//g, '');
  for (;;) {
    const at = rest.search(/@media[^{]*\(hover:\s*hover\)[^{]*\{/);
    if (at < 0) return result + rest;
    result += rest.slice(0, at);
    let index = rest.indexOf('{', at) + 1;
    for (let depth = 1; depth > 0 && index < rest.length; index += 1) {
      if (rest[index] === '{') depth += 1;
      else if (rest[index] === '}') depth -= 1;
    }
    rest = rest.slice(index);
  }
}

test('easings come from the shared tokens', () => {
  // Layout.astro and DemoControls.astro write the tokens out of lib/motion.ts; the plan assistant
  // mirrors the app's first-run flow and keeps that flow's curve.
  const allowed = new Set(['layouts/Layout.astro', 'components/demo/DemoControls.astro', 'styles/plan-assistant.css']);
  const own = files.filter(({ name, text }) => !allowed.has(name) && /cubic-bezier\(/.test(text)).map(({ name }) => name);
  assert.deepEqual(own, []);
});

test('hover rules apply only where a pointer can hover', () => {
  const loose = files.flatMap(({ name, text }) => {
    const css = name.endsWith('.css') ? text : [...text.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map((match) => match[1]).join('\n');
    return outsideHoverMedia(css).includes(':hover') ? [name] : [];
  });
  assert.deepEqual(loose, []);
});

test('no control brings a press of its own', () => {
  const allowed = new Set(['styles/motion.css', 'styles/plan-assistant.css']);
  const own = files.filter(({ name, text }) => !allowed.has(name)
    && (/\bactive:(scale|opacity|translate)/.test(text) || /:active[^{}]*\{[^}]*\b(scale|opacity|transform)\s*:/.test(text)))
    .map(({ name }) => name);
  assert.deepEqual(own, []);
});

test('every face that dims also sinks', () => {
  const css = readFileSync(join(root, 'styles/motion.css'), 'utf8');
  const faces = [...css.matchAll(/:is\((\.button-primary,[^)]*)\)/g)].map((match) => match[1]);
  assert.equal(faces.length, 2);
  assert.equal(faces[0], faces[1]);
});

test('one file draws the focus ring', () => {
  // A place sets --focus-color or --focus-gap (styles/focus.css says when). Forced colours draw the
  // selected tab with an outline, which is not a focus ring.
  const own = files.flatMap(({ name, text }) => {
    if (name === 'styles/focus.css') return [];
    const css = text.replace(/\/\*[\s\S]*?\*\//g, '').replace(/@media \(forced-colors: active\)[^{]*\{(?:[^{}]*\{[^{}]*\})*[^{}]*\}/g, '').replace(/[\w-]*-outline\b/g, '');
    return /\boutline(-\w+)?\s*:|\bfocus(-visible|-within)?:(outline|ring)|\boutline-none\b/.test(css) ? [name] : [];
  });
  assert.deepEqual(own, []);
});

test('without motion a transition takes no time at all', () => {
  // A 0.001 ms one left focus rings half-changed in Safari.
  const almost = files.filter(({ name, text }) => name.endsWith('.css') && /transition-duration:\s*(0?\.\d+|1)ms/.test(text)).map(({ name }) => name);
  assert.deepEqual(almost, []);
});

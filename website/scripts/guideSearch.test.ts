import assert from 'node:assert/strict';
import test from 'node:test';
import { createGuideSearch, createSuggestionSearch, guideSearchWords } from '../src/lib/guideSearch.ts';

const find = createGuideSearch([
  { type: 'Kılavuz', title: 'Kullanım ayarları', sub: '', url: '/yardim/ayarlar/', terms: 'yedek ayarları ve puan ekranı' },
  { type: 'Kılavuz', title: 'Yedekler', sub: '', url: '/yardim/yedekler/', terms: 'yedeğini geri yükle' },
  { type: 'Sayfa', title: 'TUS Puan Hesaplayıcı', sub: '', url: '/puan-hesapla/', terms: 'puan hesapla hedef net temel klinik' },
  { type: 'Kılavuz', title: 'TUS Paketi', sub: '', url: '/yardim/tus-kartlari/', terms: 'kartların bir bölümünü bul' },
]);

test('folds Turkish, case and punctuation without dropping abbreviations', () => {
  assert.deepEqual(guideSearchWords('YEDEĞİ, FSRS-6 ve .COLPKG'), ['yedegi', 'fsrs', '6', 've', 'colpkg']);
});

test('matches softened Turkish stems in either direction', () => {
  assert.equal(find('yedegi')[0]?.url, '/yardim/yedekler/');
  assert.equal(find('yedek geri yukle')[0]?.url, '/yardim/yedekler/');
  assert.deepEqual(find('yedegz'), []);
});

test('finds tools alongside guides, prioritizes title hits and requires each term', () => {
  assert.deepEqual(find('puan hesapla').map(({ url }) => url), ['/puan-hesapla/']);
  assert.equal(find('yedek')[0]?.url, '/yardim/yedekler/');
  assert.deepEqual(find('fsrs hesapla'), []);
  assert.deepEqual(find('...'), []);
});


test('inline suggestions put an entry named after the query first', () => {
  const entry = (title: string, terms: string) => ({ type: 'Rehber' as const, title, sub: '', url: `/${title}/`, terms });
  const suggest = createSuggestionSearch([entry('Tercih', 'ek yerleştirme de vardır'), entry('Ek yerleştirme', '')]);
  assert.deepEqual(suggest('ek yerleştirme').map(({ title }) => title), ['Ek yerleştirme', 'Tercih']);
});

test('inline suggestions match answers, preserve source order and cap at eight', () => {
  const entries = Array.from({ length: 12 }, (_, index) => ({
    type: 'SSS' as const, title: `Soru ${index}`, sub: 'Başlangıç', url: `#soru-${index}`, terms: 'Kartın KİMLİĞİ ve türü korunur.',
  }));
  const suggest = createSuggestionSearch(entries);
  assert.deepEqual(suggest('kimligi turu').map(({ url }) => url), entries.slice(0, 8).map(({ url }) => url));
  assert.deepEqual(suggest('soru 11').map(({ url }) => url), ['#soru-11']);
  assert.deepEqual(suggest('zzzxxyy'), []);
  assert.deepEqual(suggest(' ... '), []);
  assert.equal(suggest('k').length, 8);
});

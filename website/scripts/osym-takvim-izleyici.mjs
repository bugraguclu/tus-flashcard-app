#!/usr/bin/env node
// ÖSYM takvim izleyicisi: ÖSYM'nin sınav takvimindeki TUS satırlarını sitenin exams.json'u ile karşılaştırır.
//
//   node osym-takvim-izleyici.mjs [--exams <exams.json>] [--report <klasör>] [--write]
//
// --exams   karşılaştırılacak exams.json (varsayılan: website/src/data/exams.json)
// --report  değişiklik varsa klasöre RAPOR.md ve önerilen exams.json yazar; her turda son-tur.json
// --write   değişikliği depoya uygular: exams.json ve lib/tusExamDates.ts
//
// Çıkış: 0 değişiklik yok · 2 değişiklik var · 1 hata (sayfaya ulaşılamadı ya da biçimi değişti).
// abra'da 10 günde bir çalışır (docs/OSYM_TAKVIM_IZLEYICI.md). Hiçbir şeyi yayına almaz.
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { OSYM_CALENDAR_URL, calendarText, parseTusCalendar, planUpdate, withKnownExams } from './osymCalendar.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const option = (name) => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : undefined; };
const examsPath = resolve(option('--exams') ?? join(here, '../src/data/exams.json'));
const reportDir = option('--report');
const write = args.includes('--write');
const now = new Date().toISOString();

async function note(state) {
  if (reportDir) await writeFile(join(reportDir, 'son-tur.json'), `${JSON.stringify({ at: now, ...state }, null, 2)}\n`);
}

try {
  if (reportDir) await mkdir(reportDir, { recursive: true });
  const response = await fetch(OSYM_CALENDAR_URL, {
    headers: { 'User-Agent': 'Mozilla/5.0 (X11; Linux x86_64) takvim-izleyici', 'Accept-Language': 'tr' },
    signal: AbortSignal.timeout(60_000),
  });
  if (!response.ok) throw new Error(`ÖSYM ${response.status} döndü`);
  const periods = parseTusCalendar(calendarText(await response.text()));
  // No dated TUS row means the page changed shape: fail loudly rather than report "no change".
  if (!periods.some((period) => period.examDate)) throw new Error('Sayfada tarihli TUS satırı bulunamadı; sayfa biçimi değişmiş olabilir');

  const data = JSON.parse(await readFile(examsPath, 'utf8'));
  const { exams, changes } = planUpdate(data.exams, periods);
  const seen = periods.map((p) => `${p.name}: sınav ${p.examDate ?? '—'}, başvuru ${p.applyStart ?? '—'}…${p.applyEnd ?? '—'}, sonuç ${p.resultDate ?? '—'}`);

  if (changes.length === 0) {
    console.log(`Değişiklik yok. ÖSYM'de ${periods.length} TUS dönemi okundu.`);
    await note({ result: 'degisiklik-yok', seen });
    process.exit(0);
  }

  const proposed = `${JSON.stringify({ ...data, exams }, null, 2)}\n`;
  console.log(`ÖSYM takviminde ${changes.length} değişiklik:\n- ${changes.join('\n- ')}`);
  if (reportDir) {
    await writeFile(join(reportDir, 'exams.json'), proposed);
    await writeFile(join(reportDir, 'RAPOR.md'), [
      `# ÖSYM TUS takvimi değişti — ${now.slice(0, 10)}`, '',
      `Kaynak: ${OSYM_CALENDAR_URL}`, '', '## Değişiklikler', '', ...changes.map((c) => `- ${c}`), '',
      '## Uygulamak için', '',
      'Depoda: `node website/scripts/osym-takvim-izleyici.mjs --write`, sonra testler ve önce/sonra görseli.',
      'Ya da bu klasördeki `exams.json` dosyasını `website/src/data/exams.json` yerine koy.', '',
      '## ÖSYM sayfasında okunan dönemler', '', ...seen.map((s) => `- ${s}`), '',
    ].join('\n'));
  }
  if (write) {
    // Both texts first: if the app file cannot be updated, neither file changes.
    const appDates = join(here, '../../lib/tusExamDates.ts');
    const appText = withKnownExams(await readFile(appDates, 'utf8'), exams);
    await writeFile(examsPath, proposed);
    await writeFile(appDates, appText);
    console.log('exams.json ve lib/tusExamDates.ts güncellendi.');
  }
  await note({ result: 'degisiklik-var', changes, seen });
  process.exit(2);
} catch (error) {
  console.error(`ÖSYM takvimi okunamadı: ${error.message}`);
  await note({ result: 'hata', error: error.message }).catch(() => {});
  process.exit(1);
}

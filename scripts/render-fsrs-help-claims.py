#!/usr/bin/env python3
"""Check and render authored bilingual FSRS help decisions; no truth inference."""
import argparse
import hashlib
import json
import re
from pathlib import Path
from urllib.parse import urldefrag

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'docs/claims'
START = '<!-- fsrs-help-reviewed:start -->'
END = '<!-- fsrs-help-reviewed:end -->'


def sha(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def quote(text):
    # Original relative guide links are preserved in JSONL, but are not relative to this report.
    return ' '.join(re.sub(r'\[([^\]]+)\]\([^)]+\)', r'\1', text).split())


def units(text):
    """Paragraph/list-item coverage; a unit may contain several propositions."""
    result = []
    buf = []
    start = 0
    _, _, body = text.split('---', 2)
    first_line = text[:len(text) - len(body)].count('\n') + 1

    def flush():
        if buf:
            result.append({'line': start, 'text': '\n'.join(buf)})
            buf.clear()

    for number, line in enumerate(body.splitlines(), first_line):
        if not line.strip() or re.match(r'\s*(?:#|<!--|<a id=)', line):
            flush()
            continue
        if re.match(r'\s*(?:[-*] |\d+\. |>[ ]?[-*] )', line):
            flush()
        if not buf:
            start = number
        buf.append(line)
    flush()
    return result


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--check', action='store_true')
    args = parser.parse_args()
    rows = [json.loads(s) for s in (OUT / 'fsrs-help-reviewed.jsonl').read_text().splitlines()]
    evidence = {r['id']: r for r in map(json.loads, (OUT / 'fsrs-help-evidence.jsonl').read_text().splitlines())}
    registry = {r['id']: r for r in json.loads((ROOT / 'docs/anki-reference-sources.json').read_text())['sources']}
    corrections = [json.loads(s) for s in (OUT / 'fsrs-help-corrections.jsonl').read_text().splitlines()]
    before = {r['file']: r for r in json.loads((OUT / 'fsrs-help-before-review.json').read_text())['files']}
    for file in before.values():
        assert hashlib.sha256(file['text'].encode()).hexdigest() == file['sha256'], file['file']
    assert not (ROOT / 'app/help.tsx').exists(), 'Recheck the documented Help Center limitation'
    assert not (ROOT / 'website/dist/en/help/fsrs/index.html').exists(), 'Recheck the English route limitation'
    assert len({r['id'] for r in rows}) == len(rows)
    for group in evidence.values():
        for file in group['files']:
            assert sha(ROOT / file['file']) == file['sha256'], (group['id'], file['file'])
        for source in group.get('sources', []):
            assert source['registryIds'], source['url']
            for source_id in source['registryIds']:
                assert urldefrag(registry[source_id]['url'])[0] == urldefrag(source['url'])[0], source_id
    for language in ['tr', 'en']:
        file = f'docs/user-guide/{language}/07-fsrs.md'
        extracted = units((ROOT / file).read_text())
        selected = [r for r in rows if r['file'] == file]
        assert [(u['line'], u['text']) for u in extracted] == [(r['line'], r['text']) for r in selected], file
        assert all(r['fileSha256'] == sha(ROOT / file) for r in selected), file
        assert len(units(before[file]['text'])) == len(selected), file
    lines = ['# FSRS yardım metni: tek tek inceleme', '',
             f'{len(rows)} paragraf/liste maddesi: Türkçe ve İngilizce 59’ar birim. Bir birim birden çok önerme içerebilir. '
             'Başlıklar ve yönlendirmeler ayrıca doğrulanmış bilimsel iddia sayılmaz. '
             'Kod/test kapsamı fiziksel iPhone veya kişisel öğrenme sonucu onayı değildir.', '',
             '[Ana rapor](../../claims.md) · [Kararlar](fsrs-help-reviewed.jsonl) · '
             '[Kanıt ve erişim](fsrs-help-evidence.jsonl) · [Önceki kaynaklar](fsrs-help-before-review.json) · '
             '[Diğer dosyalardaki düzeltmeler](fsrs-help-corrections.jsonl)', '',
             '## Yayımlama ve metadata sınırı', '',
             'Türkçe makale webde `/yardim/fsrs/` olarak üretilir. İngilizce metin proje belgesidir; '
             '`web_path: /en/help/fsrs` mevcut derlemede bir İngilizce rota oluşturmaz. '
             '`app_help: help?article=fsrs` planlanan uygulama içi Yardım merkezi bağlantı tanımıdır; '
             '`app/help.tsx` bu sürümde bulunmaz. Eski satır numaraları sürüm kanıtı sayılmadı. '
             '`verified_against` yerel içerik karşılaştırmasını belirtir; deploy veya cihaz smoke’u değildir.', '',
             '## Kanıt grupları', '']
    for key, group in evidence.items():
        lines += [f'### {key}', '', group['scope'], '', 'Yerel kanıtlar: ' + '; '.join(
            f'[{f["file"]}](../../{f["file"]}) — {f["locator"]}' for f in group['files']) + '.', '']
        for source in group.get('sources', []):
            lines += [f'[{source["title"]}]({source["url"]}) — {source["access"]}; {source["locator"]}.', '']
    lines += ['## Her metin biriminin kararı', '']
    for row in rows:
        assert all(key in evidence for key in row['evidenceIds']), row['id']
        old = before[row['file']]
        assert row['before'] in old['text'], row['id']
        lines += [f'### {row["id"]}', '',
                  f'[{row["file"]}:{row["line"]}](../../{row["file"]}#L{row["line"]}) — **{row["status"]}**.', '',
                  'Metin: ' + quote(row['text']), '', row['assessment'], '',
                  'Kanıt: ' + '; '.join(f'[{key}](#{key.lower()})' for key in row['evidenceIds']) + '.', '']
        if row['text'] != row['before']:
            lines += ['Önce: ' + quote(row['before']), '']
    for row in corrections:
        file = ROOT / row['file']
        assert row['after'] in file.read_text() and sha(file) == row['afterFileSha256'], row['id']
        old = before[row['file']]
        assert old['sha256'] == row['beforeFileSha256'] and row['before'] in old['text'], row['id']
    # Keep each output below the repository's approximate 800-line limit.
    midpoint = len(rows) // 2
    heading = f'### {rows[midpoint]["id"]}'
    first, second = '\n'.join(lines).split(heading, 1)
    first += '\n[İngilizce birimler](fsrs-help-claims-en.md).\n'
    second = '# FSRS yardım metni: İngilizce birimler\n\n[Türkçe ve kanıtlar](fsrs-help-claims.md).\n\n' + heading + second
    # English evidence links point to the shared definitions in the Turkish report.
    second = re.sub(r'\]\(#(fsrs-help-[^)]+)\)', r'](fsrs-help-claims.md#\1)', second)
    section = '\n'.join([START, '## FSRS yardım metninin ayrı incelemesi', '',
                         f'{len(rows)} paragraf/liste maddesi (59 Türkçe, 59 İngilizce) ayrı karara bağlandı. '
                         '[Her metin ve kanıtı](docs/claims/fsrs-help-claims.md), '
                         '[karar/hash kayıtları](docs/claims/fsrs-help-reviewed.jsonl), '
                         '[ilişkili dosyalardaki önce/sonra düzeltmeleri](docs/claims/fsrs-help-corrections.jsonl). '
                         'Birimler atomik önerme sayısı değildir. Kısa süreli zamanlama, optimizasyon kabulü, '
                         'geçmiş hatırlama girdisi ve model/gerçek sonuç ayrımları düzeltildi.', '', END])
    report = ROOT / 'claims.md'
    current = report.read_text()
    if START in current:
        prefix, rest = current.split(START, 1)
        _, suffix = rest.split(END, 1)
        updated = prefix + section + suffix
    else:
        anchor = '## Açık kalan işler ve kanıt sınırları'
        updated = current.replace(anchor, section + '\n\n' + anchor, 1)
    for file, text in [(OUT / 'fsrs-help-claims.md', first), (OUT / 'fsrs-help-claims-en.md', second), (report, updated)]:
        if args.check:
            assert file.read_text() == text, file
        else:
            file.write_text(text)
    print(f'{len(rows)} authored FSRS help units: full bilingual block coverage and evidence hashes checked')


if __name__ == '__main__':
    main()

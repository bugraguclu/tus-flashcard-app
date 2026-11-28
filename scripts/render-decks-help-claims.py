#!/usr/bin/env python3
"""Render authored deck-help decisions; verify coverage and evidence, never infer a verdict."""
import argparse
import hashlib
import json
import re
from pathlib import Path
from claim_audit_text import markdown_units

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'docs/claims'
START, END = '<!-- decks-help-reviewed:start -->', '<!-- decks-help-reviewed:end -->'


def sha(file):
    return hashlib.sha256((ROOT / file).read_bytes()).hexdigest()


def quote(text):
    return ' '.join(re.sub(r'\[([^\]]+)\]\([^)]+\)', r'\1', text).split())


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--check', action='store_true')
    args = parser.parse_args()
    rows = [json.loads(line) for line in (OUT / 'decks-help-reviewed.jsonl').read_text().splitlines()]
    evidence = [json.loads(line) for line in (OUT / 'decks-help-evidence.jsonl').read_text().splitlines()]
    before = {row['file']: row for row in json.loads((OUT / 'decks-help-before-review.json').read_text())['files']}
    keys = {group['id'] for group in evidence}
    assert len({row['id'] for row in rows}) == len(rows)
    for group in evidence:
        for file in group['files']:
            assert sha(file['file']) == file['sha256'], (group['id'], file['file'])
    for file in before.values():
        assert hashlib.sha256(file['text'].encode()).hexdigest() == file['sha256']
    index = ['# Desteler rehberi: ayrı metin kararları', '',
             f'{len(rows)} Türkçe/İngilizce paragraf, liste maddesi ve tablo satırı. '
             'Birim sayısı atomik önerme sayısı değildir; bir birim birden çok iddia içerebilir.', '',
             '[Ana rapor](../../claims.md) · [Karar/hash kayıtları](decks-help-reviewed.jsonl) · '
             '[Önceki metinler](decks-help-before-review.json) · [Kanıtlar](decks-help-evidence.md) · '
             '[Kanıt hash’leri](decks-help-evidence.jsonl) · [Tarayıcı kontrolü](browser-decks-help-verification.json)', '',
             '## Kapsam', '',
             '04-decks makalesinin iki dilde bütün paragraf/liste/tablo birimleri ayrı incelendi. '
             'Türkçe webde üretilir; İngilizce proje belgesidir. Planlanan `app_help` metadata’sı '
             'uygulanmış Yardım merkezi değildir. Kaynak kodu ve testler gerçek iPhone, VoiceOver, '
             'Siri veya Shortcuts ekleme/çalıştırma smoke’u yerine geçmez. '
             'Bağlantı verilen diğer rehberlerin bütün içeriği bu incelemeyle onaylanmaz.', '']
    outputs = []
    for lang in ['tr', 'en']:
        selected = [row for row in rows if row['language'] == lang]
        file = f'docs/user-guide/{lang}/04-decks.md'
        extracted = markdown_units((ROOT / file).read_text())
        original = markdown_units(before[file]['text'])
        assert len(extracted) == len(selected) == len(original) == 121
        assert [(u['line'], u['text']) for u in extracted] == [(r['line'], r['text']) for r in selected]
        assert [u['text'] for u in original] == [r['before'] for r in selected]
        assert all(row['fileSha256'] == sha(file) for row in selected)
        for part, low, high in [('list', 1, 29), ('management', 30, 89), ('overview', 90, 121)]:
            subset = [row for row in selected if low <= row['unit'] <= high]
            name = f'decks-help-{part}-{lang}.md'
            index.append(f'- [{part} — {lang}, {len(subset)} birim]({name})')
            text = [f'# Desteler — {part}, {lang}', '', '[Kapsam ve dizin](decks-help-claims.md) · [Kanıtlar](decks-help-evidence.md)', '']
            for row in subset:
                assert all(key in keys for key in row['evidenceIds']), row['id']
                text += [f'## {row["id"]}', '', f'[{file}:{row["line"]}](../../{file}#L{row["line"]}) — **{row["status"]}**.', '',
                         'Metin: ' + quote(row['text']), '', row['assessment'], '',
                         'Kanıt: ' + '; '.join(f'[{key}](decks-help-evidence.md#{key.lower()})' for key in row['evidenceIds']) + '.', '']
                if row['text'] != row['before']:
                    text += ['Önce: ' + quote(row['before']), '']
            outputs.append((OUT / name, '\n'.join(text)))
    proof = ['# Desteler rehberi: kanıt kapsamı', '', '[Kararlar ve kapsam](decks-help-claims.md).', '']
    for group in evidence:
        proof += [f'## {group["id"]}', '', group['scope'], '',
                  'Yerel kanıt: ' + '; '.join(f'[{f["file"]}](../../{f["file"]}) — {f["locator"]}' for f in group['files']) + '.', '']
        for source in group.get('sources', []):
            proof += [f'[{source["title"]}]({source["url"]}) — {source["access"]}; {source["locator"]}.', '']
    outputs += [(OUT / 'decks-help-claims.md', '\n'.join(index) + '\n'), (OUT / 'decks-help-evidence.md', '\n'.join(proof))]
    section = '\n'.join([START, '## Desteler rehberinin ayrı incelemesi', '',
                         '242 Türkçe/İngilizce metin birimi, 19 kanıt grubu. Tam-yol yeniden adlandırma, `+` ad eki, '
                         'biçimli açıklama, olmayan Yardım menüsü ve uygun kart sayımı düzeltildi. '
                         '[Her metin ve önce/sonra kararı](docs/claims/decks-help-claims.md), '
                         '[kaynaklar](docs/claims/decks-help-evidence.md).', '', END])
    report = ROOT / 'claims.md'
    current = report.read_text()
    if START in current:
        prefix, rest = current.split(START, 1)
        _, suffix = rest.split(END, 1)
        updated = prefix + section + suffix
    else:
        updated = current.replace('## Açık kalan işler ve kanıt sınırları', section + '\n\n## Açık kalan işler ve kanıt sınırları', 1)
    outputs.append((report, updated))
    for file, text in outputs:
        assert len(text.splitlines()) < 800, file
        if args.check:
            assert file.read_text() == text, file
        else:
            file.write_text(text)
    print(f'{len(rows)} deck-help units: complete bilingual coverage, snapshots and evidence checked')


if __name__ == '__main__':
    main()

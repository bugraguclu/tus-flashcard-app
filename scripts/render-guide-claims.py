#!/usr/bin/env python3
"""Render authored guide decisions and verify provenance; never infer truth."""
import argparse
import hashlib
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'docs/claims'
START = '<!-- guide-reviewed:start -->'
END = '<!-- guide-reviewed:end -->'


def sha(value):
    return hashlib.sha256(value).hexdigest()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--check', action='store_true')
    args = parser.parse_args()
    rows = [json.loads(line) for line in (OUT / 'guide-reviewed.jsonl').read_text().splitlines()]
    sources = [json.loads(line) for line in (OUT / 'guide-sources.jsonl').read_text().splitlines()]
    source_map = {r['id']: r for r in sources}
    before = json.loads((OUT / 'guide-before-review.json').read_text())
    before_files = {r['file']: r for r in before['files']}
    assert len(source_map) == len(sources)
    assert len({r['id'] for r in rows}) == len(rows)
    lines = ['# Çalışma rehberi: öğrenme, model ve öneri kapsamı', '',
             f'27 Kasım 2026: {len(rows)} ayrı editoryal karar. Bunlar rehberin bütün cümlelerinin onayı değildir. '
             'Sayısal projeksiyonlar kişisel ölçüm değildir; çalışma önerileri kanıtlanmış TUS reçetesi sayılmaz.', '',
             '[Ana rapor](../../claims.md) · [Karar kayıtları](guide-reviewed.jsonl) · '
             '[Kaynak erişimi ve kapsamı](guide-sources.jsonl) · [Önceki yerel dosyalar](guide-before-review.json)', '']
    for row in rows:
        file = ROOT / row['file']
        assert sha(file.read_bytes()) == row['afterFileSha256'], row['id']
        assert row['after'] in file.read_text(), row['id']
        old = before_files[row['file']]
        assert sha(old['text'].encode()) == old['sha256'] == row['beforeFileSha256'], row['id']
        assert row['before'] in old['text'], row['id']
        for evidence in row['projectEvidence']:
            assert sha((ROOT / evidence['file']).read_bytes()) == evidence['sha256'], (row['id'], evidence['file'])
        for source_id in row['sourceIds']:
            assert source_id in source_map, (row['id'], source_id)
        lines += [f'## {row["id"]} — {row["subject"]}', '',
                  f'Konum: [{row["file"]}:{row["afterLine"]}](../../{row["file"]}#L{row["afterLine"]}). '
                  f'Karar: **{row["status"]}**.', '',
                  f'Önce: {" ".join(row["before"].split())}', '',
                  f'Sonra: {" ".join(row["after"].split())}', '',
                  row['assessment'], '',
                  'Kanıt: ' + '; '.join(f'[{r["file"]}](../../{r["file"]}) — {r["locator"]}' for r in row['projectEvidence']) + '.', '',
                  'Dış kaynak: ' + ('; '.join(f'[{key}](#{key.lower()})' for key in row['sourceIds']) or 'Gerekmez; yerel sayım, metin kapsamı veya öneri kararı.') + '.', '']
    lines += ['## Dış kaynaklar ve gerçekten okunan bölümler', '']
    for source in sources:
        lines += [f'### {source["id"]}', '', f'[{source["title"]}]({source["url"]})', '',
                  f'Erişim: {source["access"]}. Bölüm: {source["locator"]}.', '', source['scope'], '']
    report = '\n'.join(lines)
    section = '\n'.join([START, '## Çalışma rehberinde ayrıca incelenen iddialar', '',
                         f'{len(rows)} ayrı karar: öğrenme araştırmaları, FSRS modeli, hedef hatırlama, '
                         'çalışma önerileri ve katalog sayımı. [Önce/sonra ve her kanıt bağlantısı](docs/claims/guide-claims.md), '
                         '[karar/hash kayıtları](docs/claims/guide-reviewed.jsonl), '
                         '[dış kaynak erişimi](docs/claims/guide-sources.jsonl). '
                         'Bu alt inceleme rehberin kalan bütün ifadelerini onaylamaz.', '', END])
    main_report = ROOT / 'claims.md'
    current = main_report.read_text()
    if START in current:
        prefix, rest = current.split(START, 1)
        _, suffix = rest.split(END, 1)
        updated = prefix + section + suffix
    else:
        anchor = '## Açık kalan işler ve kanıt sınırları'
        assert anchor in current
        updated = current.replace(anchor, section + '\n\n' + anchor, 1)
    outputs = [(OUT / 'guide-claims.md', report), (main_report, updated)]
    for file, text in outputs:
        if args.check:
            assert file.read_text() == text, str(file)
        else:
            file.write_text(text)
    print(f'{len(rows)} authored guide decisions: current text, evidence hashes and reports checked')


if __name__ == '__main__':
    main()

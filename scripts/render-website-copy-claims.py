#!/usr/bin/env python3
"""Render authored FAQ/About decisions; never infer truth from field coverage or hashes."""
import argparse
from collections import Counter
import hashlib
import json
from pathlib import Path
import re

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'docs/claims'
START = '<!-- website-copy-reviewed:start -->'
END = '<!-- website-copy-reviewed:end -->'
LABELS = {
    'code-and-focused-tests': 'Kod ve odaklı test kapsamı',
    'versioned-count': 'Belirli sürüm sayımı',
    'recorded-preassessment': 'Tarihsel ön değerlendirme kaydı',
    'publisher-declaration': 'Yayıncı beyanı',
    'recommendation': 'Öneri veya yönlendirme',
    'operational-evidence-pending': 'Operasyonel kanıt eksik',
}


def read(name):
    return [json.loads(line) for line in (OUT / name).read_text().splitlines()]


def sha(value):
    if isinstance(value, str):
        value = value.encode()
    return hashlib.sha256(value).hexdigest()


def leaves(value, pointer=''):
    if isinstance(value, dict):
        for key, item in value.items():
            yield from leaves(item, pointer + '/' + key.replace('~', '~0').replace('/', '~1'))
    elif isinstance(value, list):
        for index, item in enumerate(value):
            yield from leaves(item, pointer + '/' + str(index))
    elif isinstance(value, str):
        yield pointer, value


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--check', action='store_true')
    args = parser.parse_args()
    rows = read('website-copy-reviewed.jsonl')
    evidence = {r['id']: r for r in read('website-copy-evidence.jsonl')}
    files = ['website/src/data/faqs.json', 'website/src/data/founder.json']
    expected = {}
    for file in files:
        expected.update({(file, pointer): text for pointer, text in leaves(json.loads((ROOT / file).read_text()))})
    actual = {(r['sourceFile'], r['sourcePointer']): r['sourceText'] for r in rows}
    assert len(actual) == len(rows) and actual == expected, 'Unreviewed/changed copy field'
    assert len({r['id'] for r in rows}) == len(rows), 'Duplicate field IDs'
    units = [unit for row in rows for unit in row['units']]
    assert len({u['id'] for u in units}) == len(units), 'Duplicate unit IDs'
    for row in rows:
        assert sha((ROOT / row['sourceFile']).read_bytes()) == row['sourceFileSha256'], row['id']
        assert sha(row['sourceText']) == row['sourceTextSha256'], row['id']
        for unit in row['units']:
            assert unit['status'] in LABELS and unit['assessment'] and unit['evidenceIds'], unit['id']
            assert set(unit['evidenceIds']) <= evidence.keys(), unit['id']
    for group in evidence.values():
        assert group['locator'] and group['scope'] and group['access'], group['id']
        for file in group['files']:
            assert sha((ROOT / file['file']).read_bytes()) == file['sha256'], (group['id'], file['file'])

    counts = Counter(u['status'] for u in units)
    statistics = '; '.join(f'{counts[k]} {v.lower()}' for k, v in LABELS.items())
    before = json.loads((OUT / 'website-copy-before-faq-review.json').read_text())
    changes = []
    for file in files:
        old = dict(leaves(before['files'][file]['json']))
        for pointer, text in leaves(json.loads((ROOT / file).read_text())):
            if old.get(pointer) != text:
                changes.append((file, pointer, old.get(pointer), text))
    detail = ['# SSS ve Hakkımızda: ifade bazında kaynak karşılaştırması', '',
              f'{len(rows)} JSON metin alanı; {len(units)} ayrı iddia/beyan/öneri birimi; {len(evidence)} kanıt grubu. {statistics}.', '',
              'Bu kayıt iki kaynak dosyasının alanlarını kapsar; bütün web sayfalarının veya her cihazın onayı değildir. '
              'Kod/test kaydı, tarihsel yapay zekâ ön değerlendirmesi, yayıncı beyanı ve öneri farklı kanıt türleridir. '
              'Özgün tam alan metinleri ve hash’ler [JSONL kaydında](website-copy-reviewed.jsonl), '
              'kaynak konumu/kapsamı [kanıt kaydında](website-copy-evidence.jsonl). '
              'Alan eşleşmesi semantik karar üretmez. Ana dosya: [claims.md](../../claims.md).', '']
    detail.extend(['## Bu karşılaştırmada değişen ifadeler', '',
                   '[Düzeltme öncesi tam JSON alanları ve dosya hash’i](website-copy-before-faq-review.json). '
                   'Bu yakalama, daha önce yapılmış bütün web değişikliklerinin başlangıcı değildir.', ''])
    for file, pointer, old, new in changes:
        # Website-root links in quoted source copy are not filesystem links in this report.
        display = lambda text: re.sub(r'\[([^\]]+)\]\([^)]+\)', r'\1', text)
        detail.extend([f'- `{file}{pointer}`: Önce (bağlantı etiketleriyle): “{display(old)}” '
                       f'Sonra: “{display(new)}”', ''])
    for row in rows:
        if not row['units']:
            continue
        detail.extend([f'## {row["id"]}', '',
                       f'Kaynak: [{row["sourceFile"]}](../../{row["sourceFile"]}) · `{row["sourcePointer"]}`.', ''])
        for unit in row['units']:
            links = ', '.join(f'[{id}](#{id.lower()})' for id in unit['evidenceIds'])
            detail.extend([f'- **{unit["id"]} — {unit["claim"]}** '
                           f'**{LABELS[unit["status"]]}.** {unit["assessment"]} {links}.', ''])
    detail.extend(['## Başlık, soru, kategori ve kimlik alanları', '',
                   'Aşağıdakiler olgu doğrulaması diye sayılmaz; rolü aşağıda ve özgün metni JSONL kaydında korunur.', ''])
    detail.extend(f'- `{r["sourceFile"]}{r["sourcePointer"]}` — {r["fieldKind"]}.' for r in rows if not r['units'])
    detail.extend(['', '## Kanıt grupları', ''])
    for group in evidence.values():
        links = ', '.join(f'[{x["file"]}](../../{x["file"]})' for x in group['files'])
        detail.extend([f'### {group["id"]}', '', f'{links}. Konum: {group["locator"]}. '
                       f'Kapsam: {group["scope"]} Erişim: `{group["access"]}`.', ''])
    detailed = '\n'.join(detail)
    section = '\n'.join([START, '## SSS ve Hakkımızda: ayrı ifade kararları', '',
                         f'İki JSON dosyasındaki {len(rows)} metin alanı ayrı kaydedildi; {len(units)} iddia/beyan/öneri birimi '
                         f'{len(evidence)} kanıt grubuna bağlandı. {statistics}.', '',
                         '[Her ifade ve kanıt bağlantısı](docs/claims/website-copy-claims.md), '
                         '[özgün alanlar, kararlar ve hash’ler](docs/claims/website-copy-reviewed.jsonl), '
                         '[kaynak konumu/kapsamı](docs/claims/website-copy-evidence.jsonl). '
                         f'{len(changes)} alanın düzeltme öncesi metni [ayrı yakalamada](docs/claims/website-copy-before-faq-review.json). '
                         'Bu iki dosyanın alan kapsamı bütün web içeriğinin doğruluk onayı değildir. '
                         'Destek e-postası ve iş birliği kanallarında teslim/yanıt kanıtı açık kalır.', '', END, ''])
    report = ROOT / 'claims.md'
    current = report.read_text()
    if START in current:
        before, rest = current.split(START, 1)
        _, after = rest.split(END, 1)
        updated = before + section.rstrip() + after
    else:
        anchor = '<!-- project-reviewed:start -->'
        assert anchor in current
        updated = current.replace(anchor, section + '\n' + anchor, 1)
    outputs = {report: updated, OUT / 'website-copy-claims.md': detailed}
    for path, content in outputs.items():
        if args.check:
            assert path.read_text() == content, f'Stale report: {path}'
        else:
            path.write_text(content)
    print(f'{len(rows)} copy fields / {len(units)} authored units: coverage, source hashes and reports checked')


if __name__ == '__main__':
    main()

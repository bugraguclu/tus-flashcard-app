#!/usr/bin/env python3
"""Render reviewed medical propositions and their claims.md index; never infer a verdict.

Inputs are human/agent-authored evidence records, not automatic fact-checks.
--check verifies the report and that the reviewed note snapshots are still current.
"""
import argparse
from collections import Counter
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
AUDIT = ROOT / 'docs/claims'
START = '<!-- medical-atomic:start -->'
END = '<!-- medical-atomic:end -->'
LABELS = {
    'source-supported-in-stated-scope': 'Belirtilen kapsamda destekli',
    'supported-with-qualification': 'Koşul/kapsam gerekiyor',
    'contradicted-as-general-statement': 'Genelleme kaynakla çelişiyor',
    'evidence-insufficient-for-full-claim': 'Tam iddia için kanıt yetersiz',
}


def read(name):
    return [json.loads(line) for line in (AUDIT / name).read_text().splitlines()]


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--check', action='store_true')
    args = parser.parse_args()
    records = read('medical-atomic.jsonl')
    sources = {r['id']: r for r in read('medical-sources.jsonl')}
    notes = {r['noteId']: r for p in sorted(AUDIT.glob('catalog-notes-*.jsonl'))
             for r in map(json.loads, p.read_text().splitlines())}
    assert len({r['id'] for r in records}) == len(records), 'Duplicate claim IDs'
    for row in records:
        note = notes[row['noteId']]
        assert row['sourceFieldsSha256'] == note['sourceFieldsSha256'], row['id']
        assert row['noteGuid'] == note['guid'], row['id']
        assert row['verdict'] in LABELS, row['id']
        assert row['sources'] == [sources[s]['url'] for s in row['sourceIds']], row['id']
        for source_id in row['sourceIds']:
            assert sources[source_id]['locator'] and sources[source_id]['access']
    counts = Counter(r['verdict'] for r in records)
    text = ['# Önerme bazında tıbbi kaynak karşılaştırması', '', '[Ana rapor](../../claims.md).', '',
            f'{len(records)} ayrı önerme, {len({r["questionId"] for r in records})} kart, '
            f'{len(sources)} kaynak kaydı. '
            + '; '.join(f'{counts[v]} {LABELS[v].lower()}' for v in LABELS) + '.', '',
            'Bu kararlar yalnız yazılı önermeyi ve belirtilen kapsamı değerlendirir. '
            'Kartın diğer cümlelerini, bütün kataloğu veya bağımsız hekim onayını temsil etmez. '
            'Kaynağın yalnız başlığı/indekslenmiş özeti okunabildiyse erişim düzeyi açıkça yazılıdır. '
            '`questionId` mevcut referans envanterine giden izdir; '
            'ÖSYM sorusunun veya eski rozet kararının yeniden onaylandığı anlamına gelmez. '
            '[Makine kaydı](medical-atomic.jsonl), '
            '[kaynak kimliği ve okunan bölüm](medical-sources.jsonl).', '']
    for row in records:
        links = ', '.join(f'[{sid}]({sources[sid]["url"]})' for sid in row['sourceIds'])
        text.extend([f'- **{row["id"]} — {row["claim"]}** '
                     f'**{LABELS[row["verdict"]]}.** {row["assessment"]} '
                     f'Kapsam: {row["scope"]} '
                     f'[Projedeki not]({row["catalogRecord"]}). {links}.', ''])
    detail = '\n'.join(text)
    section = '\n'.join([START, '## Önerme bazında tıbbi kaynak karşılaştırması', '',
                         f'{len(records)} ayrı önerme, {len({r["questionId"] for r in records})} kart, {len(sources)} kaynak kaydı. '
                         + '; '.join(f'{counts[v]} {LABELS[v].lower()}' for v in LABELS) + '.', '',
                         'Her önerme, karar, kapsam ve kaynak bağlantısı [ayrı tıbbi raporda](docs/claims/medical-claims.md). '
                         '[Özgün karar/hash kayıtları](docs/claims/medical-atomic.jsonl), '
                         '[kaynak kimliği ve erişim düzeyi](docs/claims/medical-sources.jsonl). '
                         'Bu kararlar bütün kartı, kataloğu veya bağımsız hekim onayını temsil etmez.', '', END, ''])
    report = ROOT / 'claims.md'
    current = report.read_text()
    # Keep the compact 44-card summaries synchronized with the detailed input records.
    for row in read('medical-demo.jsonl'):
        prefix = f'- **{row["id"]} · {row["cardId"]} · {row["course"]}:**'
        old = next((line for line in current.splitlines() if line.startswith(prefix)), None)
        assert old is not None, row['id']
        label = ('Webden çıkarıldı' if row['publicDemo'] == 'withheld-from-website'
                 else 'Kısmi inceleme / uzman onayı bekliyor')
        evidence = ' '.join(f'[Kaynak]({u}).' for u in row['sources'])
        new = f'{prefix} **{label}**. {row["assessment"]} '
        new += evidence or 'Kaynak eşleştirmesi tamamlanmadı; doğrulandı işareti yok.'
        current = current.replace(old, new)
    if START in current:
        before, remaining = current.split(START, 1)
        _, after = remaining.split(END, 1)
        updated = before + section.rstrip() + after
    else:
        anchor = '## Referans hesabının sınavlara dağılımı'
        assert anchor in current
        updated = current.replace(anchor, section + '\n' + anchor, 1)
    if args.check:
        assert report.read_text() == updated, 'Stale medical report; run this script'
        assert (AUDIT / 'medical-claims.md').read_text() == detail, 'Stale detailed medical report'
    else:
        report.write_text(updated)
        (AUDIT / 'medical-claims.md').write_text(detail)
    print(f'{len(records)} medical propositions: snapshot, source mapping and report checked')


if __name__ == '__main__':
    main()

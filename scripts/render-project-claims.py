#!/usr/bin/env python3
"""Render authored project-document decisions; hashes are provenance, not fact checks."""
import argparse
import hashlib
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
START = '<!-- project-reviewed:start -->'
END = '<!-- project-reviewed:end -->'


def sha(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--check', action='store_true')
    args = parser.parse_args()
    rows = [json.loads(line) for line in (ROOT / 'docs/claims/project-reviewed.jsonl').read_text().splitlines()]
    assert len({r['id'] for r in rows}) == len(rows), 'Duplicate project decision IDs'
    lines = [START, '## Proje belgelerinde ayrıca incelenen iddialar', '',
             f'{len(rows)} ayrı karar. Özgün ve düzeltilmiş ifadeler, dosya hash’leri ve kanıt kapsamı '
             '[makine kaydında](docs/claims/project-reviewed.jsonl). '
             'Kaynak kodunda bulunma veya bir testin geçmesi bütün cihazlarda çalıştığını kanıtlamaz.', '']
    for row in rows:
        source = ROOT / row['sourceFile']
        assert row['claimAfterCorrection'] in source.read_text(), row['id']
        assert sha(source) == row['sourceFileSha256AfterCorrection'], row['id']
        for evidence in row['projectEvidence']:
            assert sha(ROOT / evidence['file']) == evidence['sha256'], (row['id'], evidence['file'])
        evidence_links = row['evidence'].replace('](../../', '](')
        external = ' '.join(f'[Dış kaynak]({u}).' for u in row['sources'])
        before = ' '.join(row['claimBeforeCorrection'].split())
        after = ' '.join(row['claimAfterCorrection'].split())
        lines.extend([f'- **{row["id"]} — {row["sourceFile"]}: {row["status"]}.** '
                      f'Önce: “{before}” Sonra: “{after}” '
                      f'{row["assessment"]} Kanıt: {evidence_links}. {external} '
                      f'Kapsam: {row["scope"]}', ''])
    lines.extend([END, ''])
    section = '\n'.join(lines)
    report = ROOT / 'claims.md'
    current = report.read_text()
    if START in current:
        before, rest = current.split(START, 1)
        _, after = rest.split(END, 1)
        updated = before + section.rstrip() + after
    else:
        anchor = '## Açık kalan işler ve kanıt sınırları'
        assert anchor in current
        updated = current.replace(anchor, section + '\n' + anchor, 1)
    if args.check:
        assert current == updated, 'Stale project decisions; rerun renderer'
    else:
        report.write_text(updated)
    print(f'{len(rows)} project decisions: current text, evidence hashes and report checked')


if __name__ == '__main__':
    main()

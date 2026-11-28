#!/usr/bin/env python3
"""Compare reference-analysis and current note text without modifying either package.

Identical normalized answers only narrow the change review. They do not prove the
original clinical assertion, cloze behavior, or question-to-note classification.
"""
import argparse
from collections import Counter
import hashlib
import io
import json
from pathlib import Path
import re
import sqlite3
import subprocess
import tempfile
import zipfile
from claim_audit_text import visible, answer_text as answer

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'docs/claims'
BASELINE = 'fbd7d94'
PACKAGE = 'assets/catalog/bka-tus-complete.apkg'
MEDIA = re.compile(r'<(?:img|audio|video|source)\b[^>]*>|\[sound:[^\]]*\]', re.I)


def sha(value):
    return hashlib.sha256(value.encode() if isinstance(value, str) else value).hexdigest()


def snapshot(blob):
    with zipfile.ZipFile(io.BytesIO(blob)) as archive, tempfile.TemporaryDirectory() as td:
        member = next(n for n in ('collection.anki21', 'collection.anki2') if n in archive.namelist())
        path = Path(td) / 'collection.sqlite'
        path.write_bytes(archive.read(member))
        con = sqlite3.connect('file:' + str(path) + '?mode=ro', uri=True)
        models = {int(k): [f['name'] for f in v['flds']]
                  for k, v in json.loads(con.execute('select models from col').fetchone()[0]).items()}
        result = {nid: {'guid': guid, 'raw': flds,
                        'fields': dict(zip(models[mid], flds.split('\x1f')))}
                  for nid, guid, mid, flds in con.execute('select id,guid,mid,flds from notes')}
        con.close()
        return result


def main():
    args_parser = argparse.ArgumentParser(description=__doc__)
    args_parser.add_argument('--check', action='store_true')
    args = args_parser.parse_args()
    # Sanity checks cover nested clozes, meaningful hints and inline HTML adjacency.
    assert answer('a{{c1::{{c2::<b>BRA</b>F}}::ilişkili yanıt arka yüzde}}b') == 'aBRAFb'
    assert answer('{{c1::A::do not mistake for B}}') == 'A'
    assert answer('<div>A</div><div>B<br>C</div>') == 'A B C'
    before_blob = subprocess.check_output(['git', 'show', BASELINE + ':' + PACKAGE], cwd=ROOT)
    after_blob = (ROOT / PACKAGE).read_bytes()
    before, after = snapshot(before_blob), snapshot(after_blob)
    assert before.keys() == after.keys(), 'Note set changed; review comparison scope'
    changed = {}
    for nid in sorted(after):
        old, new = before[nid], after[nid]
        assert old['guid'] == new['guid'], f'GUID drift: {nid}'
        if old['raw'] == new['raw']:
            continue
        assert old['fields'].keys() == new['fields'].keys(), f'Fields changed: {nid}'
        fields = []
        for name, value in new['fields'].items():
            previous = old['fields'][name]
            if previous == value:
                continue
            fields.append({'name': name, 'before': visible(previous), 'after': visible(value),
                           'beforeAnswer': answer(previous), 'afterAnswer': answer(value),
                           'normalizedAnswerEqual': answer(previous) == answer(value),
                           'mediaMarkupEqual': MEDIA.findall(previous) == MEDIA.findall(value)})
        equal = all(f['normalizedAnswerEqual'] and f['mediaMarkupEqual'] for f in fields)
        changed[nid] = {'noteId': nid, 'guid': new['guid'], 'beforeSha256': sha(old['raw']),
                        'afterSha256': sha(new['raw']), 'fields': fields,
                        'changeClass': 'answer-text-and-media-preserved' if equal else 'answer-or-extra-text-changed',
                        'meaning': 'Cloze markup/hints are ignored for this answer-text comparison; this is not clinical or scheduler approval.'}
    raw = json.loads((ROOT / 'docs/kartlar/referans-sistemi-2026-10-26/referanslar.json').read_text())
    refs = []
    for row in raw['kayitlar']:
        ids = [int(n) for n in row.get('notIds', []) if int(n) in changed]
        if not ids:
            continue
        text_changes = [n for n in ids if changed[n]['changeClass'] == 'answer-or-extra-text-changed']
        refs.append({'id': row['qid'], 'classification': row['rozet'],
                     'measuredClaim': row['olculenBilgi'], 'changedNoteIds': ids,
                     'answerTextChangedNoteIds': text_changes,
                     'changeClass': 'answer-or-extra-text-changed' if text_changes else 'answer-text-and-media-preserved',
                     'semanticStatus': 'question-to-note-and-clinical-reassessment-not-completed'})
    counts = dict(Counter(r['changeClass'] for r in changed.values()))
    ref_counts = dict(Counter(r['changeClass'] for r in refs))
    outputs = {
        'catalog-note-diffs.jsonl': ''.join(json.dumps(r, ensure_ascii=False, separators=(',', ':')) + '\n' for r in changed.values()),
        'reference-note-diffs.jsonl': ''.join(json.dumps(r, ensure_ascii=False, separators=(',', ':')) + '\n' for r in refs),
        'catalog-diff-summary.json': json.dumps({'baselineCommit': BASELINE, 'baselinePackageSha256': sha(before_blob),
                                              'currentPackageSha256': sha(after_blob), 'changedNotes': len(changed),
                                              'noteChangeClasses': counts, 'affectedReferences': len(refs),
                                              'referenceChangeClasses': ref_counts,
                                              'warning': 'Normalization narrows changes; it does not verify medical truth, hints, cloze behavior or historical classifications.'},
                                             ensure_ascii=False, indent=2) + '\n',
    }
    for name, content in outputs.items():
        path = OUT / name
        if args.check:
            assert path.exists() and path.read_text() == content, 'Stale comparison: ' + name
        else:
            path.write_text(content)
    print(json.dumps({'notes': counts, 'references': ref_counts}, ensure_ascii=False))


if __name__ == '__main__':
    main()

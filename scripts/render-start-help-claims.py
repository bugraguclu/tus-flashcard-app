#!/usr/bin/env python3
"""Render authored start-guide decisions and check full source-unit coverage."""
import argparse
import hashlib
import json
import re
from pathlib import Path
from claim_audit_text import markdown_units

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'docs/claims'
START = '<!-- start-help-reviewed:start -->'
END = '<!-- start-help-reviewed:end -->'


def sha(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def quote(value):
    return ' '.join(re.sub(r'\[([^\]]+)\]\([^)]+\)', r'\1', value).split())


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--check', action='store_true')
    args = parser.parse_args()
    rows = [json.loads(s) for s in (OUT / 'start-help-reviewed.jsonl').read_text().splitlines()]
    evidence = [json.loads(s) for s in (OUT / 'start-help-evidence.jsonl').read_text().splitlines()]
    corrections = [json.loads(s) for s in (OUT / 'start-help-corrections.jsonl').read_text().splitlines()]
    before = {r['file']: r for r in json.loads((OUT / 'start-help-before-review.json').read_text())['files']}
    assert len({r['id'] for r in rows}) == len(rows)
    keys = {r['id'] for r in evidence}
    for group in evidence:
        for file in group['files']:
            assert sha(ROOT / file['file']) == file['sha256'], (group['id'], file['file'])
    for file in before.values():
        assert hashlib.sha256(file['text'].encode()).hexdigest() == file['sha256'], file['file']
    assert not (ROOT / 'app/help.tsx').exists(), 'Recheck Help Center metadata scope'
    outputs = []
    index = ['# Başlangıç rehberleri: ayrı iddia kararları', '',
             f'{len(rows)} paragraf, liste maddesi veya tablo satırı. Bir birim birden çok önerme içerebilir; '
             'bu sayı atomik iddia sayısı değildir. Etiket ve yönlendirmeler ayrı türde kaydedilir.', '',
             '[Ana rapor](../../claims.md) · [Kararlar](start-help-reviewed.jsonl) · '
             '[Kanıt grupları](start-help-evidence.md) · [Kanıt/hash kayıtları](start-help-evidence.jsonl) · '
             '[Önceki kaynaklar](start-help-before-review.json) · [Sözlük düzeltmeleri](start-help-corrections.jsonl) · '
             '[Tarayıcı aktarım kontrolü](browser-start-help-verification.json)', '',
             '## Kapsam', '',
             'Türkçe üç makale webde üretilir. İngilizce karşılıkları proje metinleridir; '
             '`/en/help/` yolları mevcut statik derlemede uygulanmış değildir. `app_help` metadata’sı '
             'planlanan Yardım merkezi tanımıdır. Kod veya test varlığı fiziksel iPhone, destek e-postası '
             'teslimi, öğrenme sonucu ya da tüm platformlarda çalışma onayı değildir.', '']
    for topic in ['welcome', 'concepts', 'quick-start']:
        for lang in ['tr', 'en']:
            selected = [r for r in rows if r['topic'] == topic and r['language'] == lang]
            assert selected, (topic, lang)
            file = selected[0]['file']
            current = (ROOT / file).read_text()
            extracted = markdown_units(current)
            assert [(u['line'], u['text']) for u in extracted] == [(r['line'], r['text']) for r in selected], file
            assert len(markdown_units(before[file]['text'])) == len(selected), file
            assert all(r['fileSha256'] == sha(ROOT / file) for r in selected), file
            name = f'start-help-{topic}-{lang}.md'
            index += [f'- [{topic} — {lang}, {len(selected)} birim]({name})']
            lines = [f'# {topic} — {lang}: metin birimleri', '',
                     '[Kapsam ve ana dizin](start-help-claims.md) · [Kanıt grupları](start-help-evidence.md)', '']
            for row in selected:
                assert row['before'] in before[file]['text'], row['id']
                assert all(key in keys for key in row['evidenceIds']), row['id']
                lines += [f'## {row["id"]}', '',
                          f'[{file}:{row["line"]}](../../{file}#L{row["line"]}) — **{row["status"]}**.', '',
                          'Metin: ' + quote(row['text']), '', row['assessment'], '',
                          'Kanıt: ' + '; '.join(f'[{key}](start-help-evidence.md#{key.lower()})' for key in row['evidenceIds']) + '.', '']
                if row['text'] != row['before']:
                    lines += ['Önce: ' + quote(row['before']), '']
            outputs.append((OUT / name, '\n'.join(lines)))
    for row in corrections:
        file = ROOT / row['file']
        assert sha(file) == row['afterFileSha256'] and row['after'] in file.read_text(), row['id']
        assert before[row['file']]['sha256'] == row['beforeFileSha256'], row['id']
        assert row['before'] in before[row['file']]['text'], row['id']
    proof = ['# Başlangıç rehberleri: kanıt kapsamı', '', '[Metin kararları](start-help-claims.md).', '']
    for group in evidence:
        proof += [f'## {group["id"]}', '', group['scope'], '',
                  'Yerel kanıt: ' + '; '.join(f'[{f["file"]}](../../{f["file"]}) — {f["locator"]}' for f in group['files']) + '.', '']
        for source in group.get('sources', []):
            proof += [f'[{source["title"]}]({source["url"]}) — {source["access"]}; {source["locator"]}.', '']
    outputs += [(OUT / 'start-help-evidence.md', '\n'.join(proof)), (OUT / 'start-help-claims.md', '\n'.join(index) + '\n')]
    section = '\n'.join([START, '## Başlangıç rehberlerinin ayrı incelemesi', '',
                         f'{len(rows)} Türkçe/İngilizce paragraf, liste maddesi ve tablo satırı ayrı karara bağlandı. '
                         '[Üç rehberin bütün birimleri](docs/claims/start-help-claims.md), '
                         '[kanıtların erişim/kapsamı](docs/claims/start-help-evidence.md), '
                         '[özgün/düzeltilmiş metin ve hash’ler](docs/claims/start-help-reviewed.jsonl). '
                         'Çevrimdışı kullanım, hesap, dışa aktarım/yedek, kart durumları, iki düğmeli mod ve ilk açılış koşulları düzeltildi.', '', END])
    report = ROOT / 'claims.md'
    current = report.read_text()
    if START in current:
        prefix, rest = current.split(START, 1)
        _, suffix = rest.split(END, 1)
        updated = prefix + section + suffix
    else:
        anchor = '## Açık kalan işler ve kanıt sınırları'
        updated = current.replace(anchor, section + '\n\n' + anchor, 1)
    outputs.append((report, updated))
    for file, text in outputs:
        assert len(text.splitlines()) < 800, (file, 'Split the report before it grows further')
        if args.check:
            assert file.read_text() == text, file
        else:
            file.write_text(text)
    print(f'{len(rows)} start-help units: six complete source-unit sets and evidence hashes checked')


if __name__ == '__main__':
    main()

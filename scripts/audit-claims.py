#!/usr/bin/env python3
"""Export claim candidates and provenance, never infer semantic truth from extraction.

Run after `cd website && npm run build`. --check compares all deterministic outputs.
Optional --links uses public HTTP GET only; HTTP success is not fact verification.
"""
from __future__ import annotations
import argparse
import concurrent.futures
import hashlib
import html
from html.parser import HTMLParser
import json
from pathlib import Path
import re
import sqlite3
import subprocess
import tempfile
from urllib.error import HTTPError
from urllib.parse import urlparse
from urllib.request import Request, urlopen
import zipfile
from claim_audit_text import visible

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'docs/claims'
AUDIT_DATE = '2026-11-27'
URL = re.compile(r'https?://[^\s<>"\x27`\\]+')


def urls(text):
    found = set()
    for raw in URL.findall(text):
        value = html.unescape(raw).rstrip('.,;:')
        for close, opening in [(')', '('), (']', '['), ('}', '{')]:
            while value.endswith(close) and value.count(close) > value.count(opening):
                value = value[:-1]
        found.add(value)
    return sorted(found)


def digest(data):
    if isinstance(data, str):
        data = data.encode()
    return hashlib.sha256(data).hexdigest()


def compact(value):
    return json.dumps(value, ensure_ascii=False, separators=(',', ':'))


def rel_link(path, line=1):
    return '../../' + path + '#L' + str(line)


class Content(HTMLParser):
    blocks = set('p li dt dd th td caption summary label option button h1 h2 h3 h4 h5 h6 title'.split())

    def __init__(self, main_only=False):
        super().__init__(convert_charrefs=True)
        self.stack = []
        self.records = []
        self.main_only = main_only
        self.text = []
        self.hrefs = set()

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        active = (not self.main_only or tag == 'main' or any(x['tag'] == 'main' for x in self.stack))
        skip = tag in ('script', 'style', 'svg') or any(x['skip'] for x in self.stack)
        if attrs.get('href', '').startswith(('https://', 'http://')):
            self.hrefs.add(html.unescape(attrs['href']))
        if tag == 'meta' and attrs.get('content') and attrs.get('name', attrs.get('property', '')) not in ('viewport', 'generator'):
            self.records.append({'kind': 'metadata', 'key': attrs.get('name', attrs.get('property')), 'text': attrs['content']})
        if active and not skip:
            if tag == 'br':
                for item in reversed(self.stack):
                    if item['tag'] in self.blocks:
                        item['text'].append(' ')
                        break
            for key in ('alt', 'aria-label'):
                if attrs.get(key):
                    self.records.append({'kind': 'attribute', 'key': key, 'text': attrs[key]})
        if tag not in ('area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'param', 'source', 'track', 'wbr'):
            self.stack.append({'tag': tag, 'skip': skip, 'active': active, 'text': [], 'line': self.getpos()[0], 'id': attrs.get('id')})

    def handle_endtag(self, tag):
        idx = next((i for i in range(len(self.stack) - 1, -1, -1) if self.stack[i]['tag'] == tag), None)
        if idx is None:
            return
        for item in self.stack[idx:]:
            text = ' '.join(''.join(item['text']).split())
            if text and item['tag'] in self.blocks and item['active'] and not item['skip']:
                self.records.append({'kind': item['tag'], 'text': text, 'htmlLine': item['line'], 'anchor': item['id']})
        self.stack = self.stack[:idx]

    def handle_data(self, value):
        if not value or any(x['skip'] for x in self.stack):
            return
        self.text.append(value)
        # One record per nearest prose block; preserve every nested text fragment.
        for item in reversed(self.stack):
            if item['tag'] in self.blocks:
                item['text'].append(value)
                break


def plain(raw):
    return visible(raw)


def doc_blocks(text):
    # A candidate can include multiple propositions. Preserve exact text, including caveats.
    current, start = [], 1
    for no, line in enumerate(text.splitlines(), 1):
        if not line.strip():
            if current:
                yield start, '\n'.join(current)
                current = []
        else:
            if not current:
                start = no
            current.append(line)
    if current:
        yield start, '\n'.join(current)


def json_leaves(value, pointer=''):
    if isinstance(value, dict):
        for key, item in value.items():
            yield from json_leaves(item, pointer + '/' + str(key).replace('~', '~0').replace('/', '~1'))
    elif isinstance(value, list):
        for i, item in enumerate(value):
            yield from json_leaves(item, pointer + '/' + str(i))
    elif isinstance(value, str) and len(value) >= 35:
        yield pointer, value


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--check', action='store_true')
    parser.add_argument('--links', action='store_true')
    args = parser.parse_args()
    if args.check and args.links:
        parser.error('--check and --links cannot be combined')
    OUT.mkdir(exist_ok=True)
    tracked = set(subprocess.check_output(['git', 'ls-files', '-z'], cwd=ROOT).decode().split('\0'))
    untracked = set(subprocess.check_output(['git', 'ls-files', '--others', '--exclude-standard', '-z'], cwd=ROOT).decode().split('\0'))
    # Include newly authored sources before commit; historical HTML in output/
    # gets a separate inventory so old statements are never labelled current.
    authored_new = {path for path in untracked if not path.startswith(('output/', '.codex/'))}
    files = sorted(tracked | authored_new | {p.relative_to(ROOT).as_posix() for p in (ROOT / 'output').rglob('*') if p.is_file() and p.suffix.lower() in ('.md', '.txt') and p.stat().st_size < 2000000})
    source_locations = {}
    manifest, project, site, structures, historical, historical_files = [], [], [], [], [], []
    generated = {}

    def harvest(text, path, location=None):
        for url in urls(text):
            record = {'file': path}
            if location is not None:
                record['location'] = location
            locations = source_locations.setdefault(url, [])
            if record not in locations:
                locations.append(record)

    for path in files:
        if not path or path.startswith(('docs/claims/', 'node_modules/', 'website/node_modules/')) or path == 'claims.md':
            continue
        p = ROOT / path
        if not p.is_file():
            continue
        if path.startswith('output/') and p.suffix.lower() == '.html':
            continue  # Handled below, regardless of tracked/untracked status.
        prose = p.suffix.lower() in ('.md', '.txt', '.html') and not path.startswith(('assets/', 'vendor/', 'ios/', 'android/'))
        structured = p.suffix == '.json' and (path.startswith('docs/') or path in ('website/src/data/faqs.json', 'website/src/data/founder.json', 'website/src/data/exams.json'))
        code_sources = p.suffix in ('.ts', '.tsx', '.mjs', '.js', '.astro') and path.startswith(('lib/', 'website/src/', 'website/scripts/'))
        if not (prose or structured or code_sources):
            continue
        try:
            text = p.read_text()
        except UnicodeError:
            continue
        harvest(text, path)
        if prose:
            count = 0
            for line, block in doc_blocks(text):
                if len(block.strip()) < 8:
                    continue
                count += 1
                project.append({'id': 'DOC-' + digest(path + ':' + str(line) + ':' + block)[:16], 'file': path, 'line': line,
                                'text': block, 'sourcesInBlock': urls(block),
                                'status': 'candidate-not-semantically-approved', 'sourceLink': rel_link(path, line)})
            manifest.append({'file': path, 'sha256': digest(text), 'candidateBlocks': count, 'sourceUrls': urls(text), 'status': 'inventoried-not-blanket-verified'})
        if structured:
            value = json.loads(text)
            for pointer, leaf in json_leaves(value):
                structures.append({'id': 'JSON-' + digest(path + pointer + leaf)[:16], 'file': path,
                                   'pointer': pointer, 'text': leaf, 'sourcesInValue': urls(leaf),
                                   'status': 'candidate-not-semantically-approved', 'sourceLink': rel_link(path)})
            manifest.append({'file': path, 'sha256': digest(text), 'sourceUrls': urls(text), 'status': 'structured-values-inventoried'})

    for p in sorted((ROOT / 'output').rglob('*.html')):
        raw = p.read_text()
        path = p.relative_to(ROOT).as_posix()
        content = Content(main_only=False)
        content.feed(raw)
        for i, record in enumerate(content.records):
            historical.append({'id': 'HIST-' + digest(path + ':' + str(i) + ':' + record['text'])[:16],
                               'file': path, **record, 'sourcesInBlock': urls(record['text']),
                               'sourceLink': rel_link(path, record.get('htmlLine', 1)),
                               'status': 'historical-candidate-not-current-claim-not-semantically-approved'})
        historical_files.append({'file': path, 'sha256': digest(raw),
                                 'candidateBlocks': len(content.records), 'sourceUrls': sorted(content.hrefs),
                                 'plainText': visible(raw),
                                 'status': 'historical-report-or-capture-not-current-product-assertion',
                                 'limits': 'Full plain-text approximation includes unwrapped text; scripts/styles/SVG graphics omitted. Individual propositions and capture provenance still need review.',
                                 'sourceLink': rel_link(path)})
        harvest(' '.join(content.hrefs), path)

    dist = ROOT / 'website/dist'
    if not (dist / 'index.html').is_file():
        raise SystemExit('Build website first; website/dist/index.html is missing')
    pages = []
    for p in sorted(dist.rglob('*.html')):
        text = p.read_text()
        rel = p.relative_to(dist).as_posix()
        route = '/' + rel.removesuffix('index.html') if rel != '404.html' else '/404.html'
        c = Content(main_only=True)
        c.feed(text)
        for i, record in enumerate(c.records):
            site.append({'id': 'WEB-' + digest(route + ':' + str(i) + ':' + record['text'])[:16], 'route': route,
                         'url': 'https://tusankim.vercel.app' + route, **record,
                         'status': 'extracted-candidate-see-claims-md-for-verdict'})
        pages.append({'route': route, 'file': 'website/dist/' + rel, 'sha256': digest(text), 'candidateBlocks': len(c.records), 'sourceUrls': sorted(c.hrefs)})
        harvest(text, 'website/dist/' + rel)

    # Existing raw research caches contribute provenance URLs only, not copyrighted source text.
    for cache in (ROOT / 'output').glob('**/search-cache/*.json'):
        try:
            harvest(cache.read_text(), cache.relative_to(ROOT).as_posix())
        except UnicodeError:
            pass

    # Published reference evidence: validate structure for EVERY record, not medical meaning.
    raw_path = 'docs/kartlar/referans-sistemi-2026-10-26/referanslar.json'
    raw = json.loads((ROOT / raw_path).read_text())
    pub = json.loads((ROOT / 'website/public/data/references.json').read_text())
    by_id = {x['qid']: x for x in pub['kayitlar']}
    refs, labels = [], {}
    for i, record in enumerate(raw['kayitlar']):
        public = by_id.get(record['qid'])
        equal = public is not None and all(public.get(k) == record.get(k) for k in ('qid', 'sinav', 'ders', 'rozet', 'olculenBilgi', 'eksikAdim', 'sinavOncesiSurumde'))
        if not equal:
            raise SystemExit('Reference projection drift: ' + record['qid'])
        labels[record['rozet']] = labels.get(record['rozet'], 0) + 1
        refs.append({'id': record['qid'], 'sourceFile': raw_path, 'pointer': '/kayitlar/' + str(i),
                     'claim': record['olculenBilgi'], 'classification': record['rozet'],
                     'notIds': record.get('notIds', []), 'notGuids': record.get('notGuids', []),
                     'missingStep': record.get('eksikAdim'), 'preExam': record.get('sinavOncesiSurumde'),
                     'publicEvidence': public, 'projectionCheck': 'passed', 'semanticStatus': 'AI-preassessment-independent-physician-review-pending',
                     'officialArchive': pub['osymUrl']})
    if len(by_id) != len(refs) or len({x['id'] for x in refs}) != len(refs):
        raise SystemExit('Duplicate or missing reference IDs')

    # Include every bundled note, its content and original evidence, inside INTERNAL docs only.
    apkg_path = 'assets/catalog/bka-tus-complete.apkg'
    notes = []
    with zipfile.ZipFile(ROOT / apkg_path) as archive, tempfile.TemporaryDirectory() as td:
        member = next(x for x in ('collection.anki21', 'collection.anki2') if x in archive.namelist())
        db_path = Path(td) / 'catalog.sqlite'
        db_path.write_bytes(archive.read(member))
        con = sqlite3.connect('file:' + str(db_path) + '?mode=ro', uri=True)
        fields = {int(k): [f['name'] for f in v['flds']] for k, v in json.loads(con.execute('select models from col').fetchone()[0]).items()}
        count_cards = con.execute('select count(*) from cards').fetchone()[0]
        for nid, guid, mid, flds in con.execute('select id,guid,mid,flds from notes order by id'):
            values = flds.split('\x1f')
            texts = {fields[mid][i] if i < len(fields[mid]) else str(i): plain(value) for i, value in enumerate(values)}
            embedded = urls(flds)
            notes.append({'id': 'NOTE-' + str(nid), 'noteId': nid, 'guid': guid, 'sourceFile': apkg_path,
                          'archiveMember': member, 'sourceFieldsSha256': digest(flds), 'fields': texts,
                          'sourcesEmbeddedInNote': embedded, 'status': 'full-note-candidate-multiple-claims-physician-review-pending'})
            harvest(flds, apkg_path, 'notes.id=' + str(nid))
        con.close()

    def write(name, value):
        content = value if isinstance(value, str) else json.dumps(value, ensure_ascii=False, indent=2) + '\n'
        generated[name] = content

    def shards(prefix, rows):
        paths = []
        for start in range(0, len(rows), 300):
            name = f'{prefix}-{start // 300 + 1:03}.jsonl'
            write(name, ''.join(compact(x) + '\n' for x in rows[start:start + 300]))
            paths.append(name)
        return {'records': len(rows), 'files': paths}

    inventories = {key: shards(key, rows) for key, rows in [('website', site), ('project-prose', project), ('project-structured', structures), ('references', refs), ('catalog-notes', notes), ('historical-html', historical)]}
    # Curated review records are inputs for source discovery only, never for candidate recursion.
    for curated in ('medical-demo.jsonl', 'reviewed-claims.jsonl', 'medical-atomic.jsonl', 'historical-reviewed.jsonl', 'project-reviewed.jsonl', 'guide-reviewed.jsonl', 'guide-sources.jsonl', 'fsrs-help-reviewed.jsonl', 'fsrs-help-evidence.jsonl', 'start-help-reviewed.jsonl', 'start-help-evidence.jsonl', 'decks-help-reviewed.jsonl', 'decks-help-evidence.jsonl'):
        p = OUT / curated
        if p.exists():
            for line in p.read_text().splitlines():
                row = json.loads(line)
                source_urls = [value if isinstance(value, str) else value.get('url', '') for value in row.get('sources', [])]
                harvest(' '.join(source_urls) + ' ' + row.get('evidence', '') + ' ' + row.get('url', ''), 'docs/claims/' + curated, row.get('id'))

    source_rows = [{'id': 'URL-' + digest(url)[:16], 'url': url, 'locations': locations,
                    'status': 'discovered-reference-not-automatically-verified'} for url, locations in sorted(source_locations.items())]
    inventories['sources'] = shards('sources', source_rows)
    write('files.jsonl', ''.join(compact(x) + '\n' for x in manifest))
    write('pages.jsonl', ''.join(compact(x) + '\n' for x in pages))
    write('historical-html-files.jsonl', ''.join(compact(x) + '\n' for x in historical_files))
    # This is the audit's starting revision, not a hash of its own report commit.
    # Committing unchanged evidence must not invalidate --check by itself.
    baseline_file = OUT / 'inventory.json'
    baseline = json.loads(baseline_file.read_text()).get('baselineGitHead') if baseline_file.exists() else None
    if not isinstance(baseline, str) or not re.fullmatch(r'[0-9a-f]{40}', baseline):
        baseline = subprocess.check_output(['git', 'rev-parse', 'HEAD'], cwd=ROOT).decode().strip()
    write('inventory.json', {'auditDate': AUDIT_DATE, 'baselineGitHead': baseline,
                            'scope': 'current local build, tracked and newly authored untracked Markdown/text/HTML documents, output Markdown/text reports and separately labelled historical HTML, selected structured docs, canonical references, ALL bundled notes; prose blocks/notes are candidates, not atomic verified claims',
                            'exclude': ['dependencies', 'vendored code/assets', 'native generated trees', 'binary screenshots/PDF/office contents', 'scripts/styles/SVG graphic contents in HTML plain-text extraction', 'raw web search caches are indexed for source URLs, not copied as verified prose', 'audit outputs themselves'],
                            'warning': 'Extraction, matching hashes, successful tests, an HTTP 200, or a source title NEVER certify all semantic/medical claims.',
                            'pages': len(pages), 'historicalHtmlFiles': len(historical_files), 'catalogCards': count_cards, 'catalogNotes': len(notes), 'catalogSha256': digest((ROOT / apkg_path).read_bytes()),
                            'referenceLabelCounts': labels, 'inventories': inventories})
    # A compact Markdown index keeps claims.md navigable and every source/claim reachable.
    index = ['# Ayrıntılı iddia envanteri', '', 'Bu dosyalar belirtilen kapsamda çıkarılan iddia adaylarını saklar; `status` alanı doğruluk onayı değildir. Ana değerlendirme: [claims.md](../../claims.md). Tam kapsam ve henüz dışarıda kalan dosya türleri: [inventory.json](inventory.json).', '', 'JSONL dosyalarında her satır bir kayıttır. Notlar ve paragraflar birden fazla önerme içerebilir. Katalog dosyaları yalnız iç denetim içindir; web `public/` dizinine kopyalanmaz.', '']
    for key, info in inventories.items():
        index.extend([f'## {key}: {info["records"]} kayıt', ''])
        index.extend(f'- [{name}]({name})' for name in info['files'])
        index.append('')
    index.extend(['## İncelenmiş iddialar', '',
                  '- [Ana iddia kararları](reviewed-claims.jsonl)',
                  '- [Proje belgesi iddiaları: özgün/düzeltilmiş metin ve kanıt](project-reviewed.jsonl)',
                  '- [SSS/Hakkımızda: her ifade ve kanıt bağlantıları](website-copy-claims.md)',
                  '- [SSS/Hakkımızda: alan ve karar kayıtları](website-copy-reviewed.jsonl)',
                  '- [SSS/Hakkımızda: kanıt konumu ve kapsamı](website-copy-evidence.jsonl)',
                  '- [Çalışma rehberi: kararlar ve her kanıt bağlantısı](guide-claims.md)',
                  '- [Çalışma rehberi: özgün/düzeltilmiş metin ve hash’ler](guide-reviewed.jsonl)',
                  '- [Çalışma rehberi: kaynak erişimi ve kapsamı](guide-sources.jsonl)',
                  '- [FSRS yardım metni: Türkçe kararlar ve kanıtlar](fsrs-help-claims.md)',
                  '- [FSRS yardım metni: İngilizce kararlar](fsrs-help-claims-en.md)',
                  '- [FSRS yardım metni: ayrı birim/hash kayıtları](fsrs-help-reviewed.jsonl)',
                  '- [FSRS yardım metni: kanıt kapsamı ve dış kaynaklar](fsrs-help-evidence.jsonl)',
                  '- [FSRS yardım metni: ilişkili düzeltmeler](fsrs-help-corrections.jsonl)',
                  '- [Başlangıç rehberleri: altı metnin bütün birimleri](start-help-claims.md)',
                  '- [Başlangıç rehberleri: özgün/düzeltilmiş metin ve hash’ler](start-help-reviewed.jsonl)',
                  '- [Başlangıç rehberleri: kaynaklar ve kanıt kapsamı](start-help-evidence.md)',
                  '- [Başlangıç rehberleri: ilişkili sözlük düzeltmeleri](start-help-corrections.jsonl)',
                  '- [Başlangıç rehberleri: tarayıcı aktarım sonuçları](browser-start-help-verification.json)',
                  '- [Desteler rehberi: bütün metin birimleri ve kararlar](decks-help-claims.md)',
                  '- [Desteler rehberi: özgün/düzeltilmiş metin ve hash’ler](decks-help-reviewed.jsonl)',
                  '- [Desteler rehberi: kaynaklar ve kanıt kapsamı](decks-help-evidence.md)',
                  '- [Desteler rehberi: tarayıcı aktarım sonuçları](browser-decks-help-verification.json)',
                  '- [Proje belgeleri: ayrı bağlantılar ve durumlar](project-document-map.md)',
                  '- [44 demo kartının incelemesi](medical-demo.jsonl)',
                  '- [Tıbbi önermeler: ayrı karar, kapsam ve not hash’i](medical-atomic.jsonl)',
                  '- [Tıbbi önermeler: her karar ve kaynak bağlantısı](medical-claims.md)',
                  '- [Tıbbi kaynak kimliği, erişim düzeyi ve okunan bölüm](medical-sources.jsonl)', '',
                  '## Katalog sürümlerinin önerme izi', '',
                  '- [160 notun alan ve cevap farkları](catalog-note-diffs.jsonl)',
                  '- [72 referansın değişen notlarla ilişkisi](reference-note-diffs.jsonl)',
                  '- [Cevabı korunan / cevap metni değişen kayıt özeti](catalog-diff-summary.json)', '',
                  '## Tarihsel HTML dosyaları', '',
                  '- [Dosya/hash, metin yaklaşımı ve kapsam sınırları](historical-html-files.jsonl)',
                  '- [Ayrıca incelenen tarihsel iddia kararları](historical-reviewed.jsonl)',
                  '- Eski metinlerin bu envanterde bulunması güncel ürün beyanı veya doğruluk onayı değildir.', '',
                  '## Dosya ve sayfa kaynak izi', '', '- [Dosyalar ve SHA-256](files.jsonl)', '- [34 üretilmiş sayfanın kaydı](pages.jsonl)', '- [Kapsam ve sayılar](inventory.json)', ''])
    write('README.md', '\n'.join(index))
    mismatches = []
    for name, content in generated.items():
        dest = OUT / name
        if args.check:
            if not dest.exists() or dest.read_text() != content:
                mismatches.append(name)
        else:
            dest.write_text(content)
    if mismatches:
        raise SystemExit('Stale inventory: ' + ', '.join(mismatches))
    if args.links:
        cached = {}
        previous = OUT / 'link-checks.jsonl'
        if previous.exists():
            cached = {r['url']: r for r in map(json.loads, previous.read_text().splitlines())}
        def check_link(row):
            if row['url'] in cached:
                return cached[row['url']]
            url = row['url']
            try:
                parts = urlparse(url)
                port = parts.port
            except ValueError:
                return {'id': row['id'], 'url': url, 'result': 'not-requested-malformed-or-template'}
            # Only public references with no credential placeholders or local-network targets.
            if not parts.hostname or parts.username or parts.password or port or parts.hostname in ('localhost', '127.0.0.1', '0.0.0.0') or re.search(r'\{|\}|\$|\*|…', url):
                return {'id': row['id'], 'url': url, 'result': 'not-requested-nonpublic-or-template'}
            try:
                req = Request(url, headers={'User-Agent': 'TusAnkim-SourceAudit/1.0'})
                with urlopen(req, timeout=12) as res:
                    sample = res.read(16000)
                    return {'id': row['id'], 'url': url, 'status': res.status, 'finalUrl': res.url,
                            'contentType': res.headers.get('Content-Type'), 'sampleSha256': digest(sample), 'result': 'reachable-not-semantic-verification'}
            except HTTPError as e:
                return {'id': row['id'], 'url': url, 'status': e.code, 'result': 'http-error-content-unverified'}
            except Exception as e:
                return {'id': row['id'], 'url': url, 'result': 'unavailable', 'error': str(e)}
        with concurrent.futures.ThreadPoolExecutor(max_workers=12) as pool:
            results = list(pool.map(check_link, source_rows))
        (OUT / 'link-checks.jsonl').write_text(''.join(compact(x) + '\n' for x in results))
    print(compact({'status': 'checked' if args.check else 'generated', 'inventories': {k: v['records'] for k, v in inventories.items()}, 'pages': len(pages), 'catalogCards': count_cards, 'catalogNotes': len(notes)}))


if __name__ == '__main__':
    main()

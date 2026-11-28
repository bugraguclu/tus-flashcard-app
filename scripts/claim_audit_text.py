"""Text normalization for internal claim inventories; not a semantic verifier."""
from html.parser import HTMLParser
import re


def markdown_units(text):
    """Visible paragraphs, list items and table rows; no semantic decisions."""
    _, _, body = text.split('---', 2)
    first = text[:len(text) - len(body)].count('\n') + 1
    result, buf = [], []
    start = 0

    def flush():
        if buf:
            result.append({'line': start, 'text': '\n'.join(buf)})
            buf.clear()

    for number, line in enumerate(body.splitlines(), first):
        if not line.strip() or re.match(r'\s*(?:#|<!--|<a id=)', line):
            flush()
            continue
        if re.match(r'^\|[\s:|\-]+\|$', line):
            flush()
            continue
        if re.match(r'\s*(?:[-*] |\d+\. |>[ ]?[-*] |\|)', line):
            flush()
        if not buf:
            start = number
        buf.append(line)
        if line.startswith('|'):
            flush()
    flush()
    return result

CLOZE = re.compile(r'\{\{c\d+::((?:(?!\{\{|\}\}|::).)*)(?:::(?:(?!\{\{|\}\}).)*)?\}\}', re.S)


class Visible(HTMLParser):
    blocks = {'br', 'p', 'div', 'li', 'ul', 'ol', 'table', 'tr', 'td', 'th', 'hr'}

    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.parts = []
        self.skip = []

    def handle_starttag(self, tag, attrs):
        if tag in ('script', 'style', 'svg'):
            self.skip.append(tag)
        if tag in self.blocks:
            self.parts.append(' ')

    def handle_endtag(self, tag):
        if self.skip and self.skip[-1] == tag:
            self.skip.pop()
        if tag in self.blocks:
            self.parts.append(' ')

    def handle_data(self, value):
        if not self.skip:
            self.parts.append(value)


def visible(raw):
    parser = Visible()
    parser.feed(raw)
    return ' '.join(''.join(parser.parts).split())


def answer_text(raw):
    value = raw
    for _ in range(100):
        updated = CLOZE.sub(lambda match: match.group(1), value)
        if updated == value:
            return visible(updated)
        value = updated
    raise ValueError('Unexpected cloze nesting depth')

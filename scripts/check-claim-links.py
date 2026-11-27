#!/usr/bin/env python3
"""Check local file/fragment targets in the authored claim reports; no semantic approval."""
import json,re,urllib.parse,hashlib
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
files=[ROOT/'claims.md',*sorted((ROOT/'docs/claims').glob('*.md'))]
errors=[];checks=[]
def slug(text):
 text=re.sub(r'<[^>]+>','',text)
 text=re.sub(r'\[([^\]]+)\]\([^)]+\)',r'\1',text)
 return re.sub(r'[^\w\- ]','',text.lower()).replace(' ','-')
def anchors(file):
 text=file.read_text();out=set(re.findall(r'\bid=[\"\x27]([^\"\x27]+)',text));counts={}
 for line in text.splitlines():
  m=re.match(r'^#{1,6}\s+(.+?)\s*#*$',line)
  if not m:continue
  base=slug(m[1]);n=counts.get(base,0);counts[base]=n+1;out.add(base+(f'-{n}' if n else ''))
 return out
for file in files:
 text=file.read_text()
 for match in re.finditer(r'\[[^\]\n]*\]\(',text):
  start=match.end();depth=1;i=start
  while i<len(text) and depth:
   if text[i]=='(':depth+=1
   elif text[i]==')':depth-=1
   i+=1
  href=text[start:i-1].strip().strip('<>')
  parsed=urllib.parse.urlsplit(href)
  if parsed.scheme or parsed.netloc:continue
  dest=(file.parent/urllib.parse.unquote(parsed.path)).resolve() if parsed.path else file
  where=f'{file.relative_to(ROOT)}:{text[:match.start()].count(chr(10))+1}'
  if not dest.is_file():errors.append([where,href,'missing file']);continue
  fragment=urllib.parse.unquote(parsed.fragment)
  if fragment:
   if re.fullmatch(r'L\d+',fragment):
    if int(fragment[1:])>len(dest.read_text().splitlines()):errors.append([where,href,'line out of range'])
   elif dest.suffix in ['.md','.html'] and fragment not in anchors(dest):errors.append([where,href,'missing anchor'])
  checks.append({'source':str(file.relative_to(ROOT)),'href':href})
print(json.dumps({'files':len(files),'targets':len(checks),'errors':errors},ensure_ascii=False))
assert not errors

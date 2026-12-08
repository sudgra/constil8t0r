#!/usr/bin/env python3
"""Check document structure and parse each inline JavaScript block with Node."""
from html.parser import HTMLParser
from pathlib import Path
import subprocess, sys, tempfile

class Checker(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=False); self.tags=[]; self.scripts=[]; self.current=None; self.found=set(); self.errors=[]
    def handle_starttag(self, tag, attrs):
        attrs=dict(attrs); self.found.add(tag)
        if tag=='script':
            if self.current is not None: self.errors.append('Nested script')
            if not attrs.get('src') and attrs.get('type','').lower() in ('','text/javascript','application/javascript','module'):
                self.current=[attrs.get('type',''), []]
        if tag in ('html','head','body','script'): self.tags.append(tag)
    def handle_endtag(self, tag):
        if tag=='script' and self.current is not None:
            self.scripts.append(self.current); self.current=None
        if tag in ('html','head','body','script'):
            if not self.tags or self.tags[-1]!=tag: self.errors.append('Unexpected closing tag: '+tag)
            else: self.tags.pop()
    def handle_data(self,data):
        if self.current is not None: self.current[1].append(data)
    def unknown_decl(self,data): self.errors.append('Invalid declaration: '+data)

p=Path(sys.argv[1]); data=p.read_text(encoding='utf-8'); c=Checker(); c.feed(data); c.close()
if not data.lstrip().lower().startswith('<!doctype html'): c.errors.append('Missing HTML doctype')
if not {'html','head','body','script'} <= c.found: c.errors.append('Missing essential document elements')
if c.tags or c.current is not None: c.errors.append('Unclosed document or script tag')
if c.errors: sys.exit('HTML validation failed: '+'; '.join(c.errors))
with tempfile.TemporaryDirectory() as d:
    for i,(kind,parts) in enumerate(c.scripts,1):
        f=Path(d)/('script%d.%s'%(i,'mjs' if kind=='module' else 'js')); f.write_text(''.join(parts),encoding='utf-8')
        result=subprocess.run(['node','--check',str(f)],capture_output=True,text=True)
        if result.returncode: sys.exit('Inline script %d failed syntax check:\n%s'%(i,result.stderr))
print('HTML structure checked; %d inline scripts passed Node syntax checks.'%len(c.scripts))

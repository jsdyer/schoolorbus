"""Review a dated school directory, joining four public HRCE views by the school URL."""
from datetime import date
from html.parser import HTMLParser
import json
from pathlib import Path
import re
from urllib.request import Request, urlopen

ROOT = Path(__file__).resolve().parents[1]
URL = 'https://www.hrce.ca/families/school-finder/all-schools'
SOURCES = {'name':'','family':'/family','community':'/area','level':'/type'}
SCHOOL = re.compile(r'^/school/([a-z0-9-]+)$')


class Directory(HTMLParser):
    def __init__(self, grouped):
        super().__init__()
        self.grouped = grouped
        self.entries = {}
        self.in_main = self.heading = False
        self.group = self.school = ''
        self.words = []

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag == 'main':
            self.in_main = True
        if not self.in_main:
            return
        if tag == 'h2' and 'school-finder__item' in a.get('class','').split():
            self.heading = True
            self.words = []
        if tag == 'a' and a.get('href','').startswith('/school/'):
            m = SCHOOL.fullmatch(a['href'])
            if not m or m[1] in self.entries:
                raise ValueError('Unexpected or duplicate school link')
            self.school = m[1]
            self.words = []

    def handle_data(self, text):
        if self.school or self.heading:
            self.words.append(text)

    def handle_endtag(self, tag):
        if tag == 'main':
            self.in_main = False
        label = ' '.join(''.join(self.words).split())
        if tag == 'h2' and self.heading:
            self.group = label
            self.heading = False
        if tag == 'a' and self.school:
            if not label or (self.grouped and not self.group):
                raise ValueError('Missing label')
            self.entries[self.school] = (label, self.group)
            self.school = ''


def join(views):
    rows = {}
    for key in SOURCES:
        view = Directory(key!='name')
        view.feed(views[key])
        view.close()
        if key=='name':
            rows = {slug:dict(id=slug, name=name) for slug,(name,_) in view.entries.items()}
        else:
            if rows.keys()!=view.entries.keys():
                raise ValueError('Directory coverage has changed between HRCE views')
            for slug,(label,group) in view.entries.items():
                if rows[slug]['name']!=label:
                    raise ValueError('Check inconsistent school name '+slug)
                rows[slug][key] = group
    if not rows:
        raise ValueError('Empty directory')
    return list(rows.values())


def refresh():
    views = {}
    for key,suffix in SOURCES.items():
        req=Request(URL+suffix, headers={'User-Agent':'CoolCode.ca school directory review'})
        with urlopen(req,timeout=35) as response:
            if response.url!=URL+suffix:
                raise ValueError('Check school directory URL')
            views[key]=response.read(2_000_000).decode('utf-8')
    entries = join(views)
    target = ROOT/'web'/'schools.json'
    if target.exists():
        before = json.loads(target.read_text())
        if len(entries) < len(before['schools'])*0.95:
            raise ValueError('Check unexpected coverage loss')
    save(target, entries, date.today().isoformat())


def save(target, entries, checked):
    payload = {'checked': checked, 'source': URL, 'schools': entries}
    tmp=target.with_suffix('.tmp')
    tmp.write_text(json.dumps(payload,indent=2,ensure_ascii=False)+'\n', encoding='utf-8')
    tmp.replace(target)
    print(len(entries),'school listings,',len(set(r['family'] for r in entries)),'families')


if __name__=='__main__':
    refresh()

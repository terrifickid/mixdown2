#!/usr/bin/env python3
"""Add + fetch two missed papers (EvoRS, HealthBench-Psych), regenerate index."""
import json, os, re, time, urllib.request, urllib.parse, xml.etree.ElementTree as ET
D = os.path.expanduser('~/rubrik/research/'); M = D + '_meta/'; NS = {'a': 'http://www.w3.org/2005/Atom'}
ADD = ['2609.12459', '2608.25071']
ids = [l.strip() for l in open(M + 'download_ids.txt') if l.strip()]
ids = sorted(set(ids) | set(ADD))
open(M + 'download_ids.txt', 'w').write('\n'.join(ids) + '\n')
meta = json.load(open(M + 'paper_meta.json'))
url = 'https://export.arxiv.org/api/query?' + urllib.parse.urlencode({'id_list': ','.join(ADD), 'max_results': 10})
with urllib.request.urlopen(url, timeout=60) as r: root = ET.fromstring(r.read())
for e in root.findall('a:entry', NS):
    aid = re.sub(r'v\d+$', '', e.find('a:id', NS).text.split('/abs/')[-1])
    meta[aid] = {'title': ' '.join(e.find('a:title', NS).text.split()),
                 'published': e.find('a:published', NS).text[:10],
                 'summary': ' '.join(e.find('a:summary', NS).text.split())}
json.dump(meta, open(M + 'paper_meta.json', 'w'), indent=1)
prov = json.load(open(M + 'download_provenance.json'))
for i in ADD: prov[i] = 'flagship'
json.dump(prov, open(M + 'download_provenance.json', 'w'), indent=1)

import pymupdf, html as H
hdr = {'User-Agent': 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/122 Safari/537.36'}
def slug(t): return re.sub(r'[^a-z0-9]+', '-', t.lower()).strip('-')[:64]
for aid in ADD:
    fn = D + 'papers/' + aid + '_' + slug(meta[aid]['title']) + '.txt'
    if os.path.exists(fn): print('skip', aid); continue
    try:
        req = urllib.request.Request(f'https://arxiv.org/pdf/{aid}', headers=hdr)
        data = urllib.request.urlopen(req, timeout=150).read()
        doc = pymupdf.open(stream=data, filetype='pdf')
        txt = '\n'.join(p.get_text() for p in doc); doc.close()
        open(fn, 'w').write(txt)
        print('OK', aid, len(txt))
    except Exception as e:
        print('FAIL', aid, str(e)[:80])
    time.sleep(1.2)

os.system(f'python3 {M}index_gen.py')

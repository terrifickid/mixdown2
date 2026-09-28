#!/usr/bin/env python3
"""Add one-survey papers that showed up in the rubric-relevance sweep; extend manifest."""
import json, os, re, time, urllib.request, urllib.parse, xml.etree.ElementTree as ET
D = os.path.expanduser('~/rubrik/research/_meta/'); NS = {'a': 'http://www.w3.org/2005/Atom'}
def base(i): return re.sub(r'v\d+$', '', i.strip())
ruc = json.load(open(D + 'survey_RUC_list.json')); ai9 = json.load(open(D + 'survey_AI9_list.json'))
sweep = json.load(open(D + 'arxiv_hits.json'))
ruc_ids = {base(e['id']) for e in ruc}; ai9_ids = {base(e['id']) for e in ai9}
both = ruc_ids & ai9_ids
sweep_ids = {base(e['arxiv_id']) for e in sweep}
existing = {l.strip() for l in open(D + 'download_ids.txt') if l.strip()}
add = sorted(((ruc_ids | ai9_ids) & sweep_ids) - both - existing)
print('new additions (one-survey ∩ rubric-sweep):', len(add))

meta = json.load(open(D + 'paper_meta.json'))
def api(params):
    url = 'https://export.arxiv.org/api/query?' + urllib.parse.urlencode(params)
    with urllib.request.urlopen(url, timeout=90) as r: return ET.fromstring(r.read())
for i in range(0, len(add), 40):
    chunk = add[i:i+40]
    try:
        root = api({'id_list': ','.join(chunk), 'max_results': 60})
        for e in root.findall('a:entry', NS):
            aid = base(e.find('a:id', NS).text.split('/abs/')[-1])
            meta[aid] = {'title': ' '.join(e.find('a:title', NS).text.split()),
                         'published': e.find('a:published', NS).text[:10],
                         'summary': ' '.join(e.find('a:summary', NS).text.split())}
    except Exception as ex:
        print('meta batch fail', i, ex)
    time.sleep(3.0)

json.dump(meta, open(D + 'paper_meta.json', 'w'), indent=1)
allids = sorted(existing | {i for i in add if i in meta})
open(D + 'download_ids.txt', 'w').write('\n'.join(allids) + '\n')
prov = json.load(open(D + 'download_provenance.json'))
for i in add:
    if i in meta: prov[i] = prov.get(i, '') + '+one-survey-sweep'
json.dump(prov, open(D + 'download_provenance.json', 'w'), indent=1)
print('total ids now:', len(allids))
for i in add[:24]:
    if i in meta: print(' ', i, '|', meta[i]['title'][:88])

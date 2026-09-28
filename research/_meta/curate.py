#!/usr/bin/env python3
"""Curate the download list from survey lists + arXiv sweep, resolve metadata."""
import json, os, re, time, urllib.request, urllib.parse, xml.etree.ElementTree as ET

D = os.path.expanduser('~/rubrik/research/_meta/')
NS = {'a': 'http://www.w3.org/2005/Atom'}

ruc = json.load(open(D + 'survey_RUC_list.json'))
ai9 = json.load(open(D + 'survey_AI9_list.json'))
sweep = json.load(open(D + 'arxiv_hits.json'))

def base(i): return re.sub(r'v\d+$', '', i.strip())

ruc_ids = {base(e['id']) for e in ruc}
ai9_ids = {base(e['id']) for e in ai9}
both = ruc_ids & ai9_ids
one = {}
for e in ruc + ai9:
    b = base(e['id'])
    if b not in both:
        one[b] = e
keep_one = sorted(i for i, e in one.items() if re.search(r'rubric', e['title'], re.I))
print(f'canon (both surveys): {len(both)}')
print(f'one-survey with rubric in title: {len(keep_one)}')

# sweep papers after survey coverage window, rubric/checklist in title
recent = set()
for e in sweep:
    if e['published'] >= '2026-06-01' and re.search(r'rubric|checklist', e['title'], re.I):
        recent.add(base(e['arxiv_id']))
recent -= (both | set(keep_one))
recent = sorted(recent)
print(f'post-survey sweep additions (2026-06+, rubric/checklist title): {len(recent)}')

manual = sorted({
    '2403.18771',   # CheckEval
    '2501.00274',   # LLM-Rubric (Hashemi)
    '2507.00769',   # LitBench
    '2510.04374',   # GDPval
    '2603.00077',   # Autorubric
    '2603.25133',   # RubricEval
    '2405.01535',   # Prometheus 2
})
# named works resolved by title search
named = ['WritingBench', 'TICK checklist', 'RocketEval', 'PaperBench', 'Rethinking Rubric Generation', 'RubricBench']

def api(params, tries=2):
    url = 'https://export.arxiv.org/api/query?' + urllib.parse.urlencode(params)
    for t in range(tries):
        try:
            with urllib.request.urlopen(url, timeout=60) as r:
                return ET.fromstring(r.read())
        except Exception as e:
            if t == tries - 1: raise
            time.sleep(5)

resolved = {}
for t in named:
    try:
        root = api({'search_query': f'all:"{t}"', 'max_results': 3, 'sortBy': 'relevance'})
        ents = root.findall('a:entry', NS)
        for e in ents:
            aid = base(e.find('a:id', NS).text.split('/abs/')[-1])
            title = ' '.join(e.find('a:title', NS).text.split())
            low = title.lower()
            key = t.lower().split()[0]
            if (key in low) or ('paperbench' in low and 'paperbench' in t.lower()):
                resolved[t] = (aid, title[:90])
                break
        else:
            resolved[t] = ('MISS', ents[0].find('a:title', NS).text[:70] if ents else 'no hit')
    except Exception as e:
        resolved[t] = ('ERR', str(e)[:60])
    time.sleep(3.2)
print('named resolutions:')
for t, v in resolved.items(): print('  ', t, '->', v)

all_ids = sorted(set().union(both, set(keep_one), set(recent), set(manual),
                             {v[0] for v in resolved.values() if v[0] not in ('MISS', 'ERR')}))
# fetch metadata for everything in batches
meta = {}
for i in range(0, len(all_ids), 40):
    chunk = all_ids[i:i+40]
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

missing = [i for i in all_ids if i not in meta]
print()
print(f'TOTAL curated ids: {len(all_ids)} | resolved metadata: {len(meta)} | unresolvable: {len(missing)}')
print('unresolvable:', missing)

# write outputs
with open(D + 'download_ids.txt', 'w') as f:
    for i in all_ids: f.write(i + '\n')
json.dump(meta, open(D + 'paper_meta.json', 'w'), indent=1)

# provenance of each id
prov = {}
for i in all_ids:
    tags = []
    if i in both: tags.append('survey-both')
    elif i in ruc_ids: tags.append('survey-RUC')
    elif i in ai9_ids: tags.append('survey-AI9')
    if i in keep_one: tags.append('one-survey-rubric')
    if i in recent: tags.append('sweep-2026H2')
    if i in manual: tags.append('flagship')
    if i in {v[0] for v in resolved.values()}: tags.append('flagship-named')
    prov[i] = '+'.join(tags) or '?'
json.dump(prov, open(D + 'download_provenance.json', 'w'), indent=1)

print()
print('sample of list (first 12):')
for i in all_ids[:12]:
    print(' ', i, '|', prov[i], '|', meta.get(i, {}).get('title', '??')[:80])

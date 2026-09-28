#!/usr/bin/env python3
"""Sweep arXiv for rubric-for-AI-generation papers. Saves merged hits JSON."""
import urllib.request, urllib.parse, xml.etree.ElementTree as ET, json, time, os

OUT = os.path.expanduser('~/rubrik/research/_meta/arxiv_hits.json')
NS = {'a': 'http://www.w3.org/2005/Atom'}

queries = [
    ('abs:"rubric" AND abs:"language model"', 'relevance'),
    ('abs:"rubric" AND abs:"LLM"', 'relevance'),
    ('abs:"rubrics as rewards"', 'relevance'),
    ('abs:"rubric" AND abs:"reward"', 'relevance'),
    ('abs:"rubric" AND abs:"evaluation"', 'relevance'),
    ('abs:"rubric" AND abs:"generation"', 'relevance'),
    ('abs:"rubric" AND abs:"judge"', 'relevance'),
    ('abs:"checklist" AND abs:"evaluation" AND abs:"LLM"', 'relevance'),
    ('ti:"rubric"', 'submittedDate'),
    ('all:"rubric" AND all:"evaluation"', 'relevance'),
    ('all:"auto-rubric"', 'relevance'),
    ('abs:"binary checklist"', 'relevance'),
]

seen = {}
for q, sort in queries:
    params = {'search_query': q, 'start': 0, 'max_results': 60, 'sortBy': sort, 'sortOrder': 'descending'}
    url = 'https://export.arxiv.org/api/query?' + urllib.parse.urlencode(params)
    try:
        with urllib.request.urlopen(url, timeout=60) as r:
            root = ET.fromstring(r.read())
    except Exception as e:
        print('FAIL', q, e); time.sleep(3); continue
    n = 0
    for entry in root.findall('a:entry', NS):
        eid = entry.find('a:id', NS).text.strip()
        aid = eid.split('/abs/')[-1]
        if aid in seen:
            seen[aid]['queries'].append(q); continue
        seen[aid] = {
            'arxiv_id': aid,
            'title': ' '.join(entry.find('a:title', NS).text.split()),
            'published': entry.find('a:published', NS).text[:10],
            'updated': entry.find('a:updated', NS).text[:10],
            'authors': [a.find('a:name', NS).text for a in entry.findall('a:author', NS)][:8],
            'summary': ' '.join(entry.find('a:summary', NS).text.split()),
            'cats': [c.get('term') for c in entry.findall('a:category', NS)],
            'queries': [q],
        }
        n += 1
    print(f'{q} [{sort}] -> {n} entries')
    time.sleep(3.2)

# collapse duplicate query lists
for v in seen.values():
    v['queries'] = sorted(set(v['queries']))

with open(OUT, 'w') as f:
    json.dump(list(seen.values()), f, indent=1)
print()
print('TOTAL UNIQUE:', len(seen))
recent = sorted(seen.values(), key=lambda x: x['published'], reverse=True)
print('--- 40 most recent ---')
for v in recent[:40]:
    print(v['published'], v['arxiv_id'], v['title'][:110])

#!/usr/bin/env python3
"""Add TICK (2410.03608) to the manifest with metadata."""
import json, os, re, time, urllib.request, urllib.parse, xml.etree.ElementTree as ET
D = os.path.expanduser('~/rubrik/research/_meta/'); NS = {'a': 'http://www.w3.org/2005/Atom'}
AID = '2410.03608'
ids = [l.strip() for l in open(D + 'download_ids.txt') if l.strip()]
if AID not in ids:
    ids.append(AID)
    ids.sort()
    open(D + 'download_ids.txt', 'w').write('\n'.join(ids) + '\n')
meta = json.load(open(D + 'paper_meta.json'))
if AID not in meta:
    url = 'https://export.arxiv.org/api/query?' + urllib.parse.urlencode({'id_list': AID})
    with urllib.request.urlopen(url, timeout=60) as r:
        root = ET.fromstring(r.read())
    for e in root.findall('a:entry', NS):
        meta[AID] = {'title': ' '.join(e.find('a:title', NS).text.split()),
                     'published': e.find('a:published', NS).text[:10],
                     'summary': ' '.join(e.find('a:summary', NS).text.split())}
    json.dump(meta, open(D + 'paper_meta.json', 'w'), indent=1)
prov = json.load(open(D + 'download_provenance.json'))
prov[AID] = prov.get(AID, '') + 'flagship-named'
json.dump(prov, open(D + 'download_provenance.json', 'w'), indent=1)
print('TICK added.', meta.get(AID, {}).get('title', 'FAILED')[:90], '| total ids:', len(ids))

#!/usr/bin/env python3
"""Download arXiv papers (text) for the rubric corpus. Usage: fetch_papers.py START END"""
import os, sys, json, time, re, urllib.request

D = os.path.expanduser('~/rubrik/research/')
M = D + '_meta/'
ids = [l.strip() for l in open(M + 'download_ids.txt') if l.strip()]
start, end = int(sys.argv[1]), int(sys.argv[2])
shard = ids[start:end]
os.makedirs(D + 'papers', exist_ok=True)
meta = json.load(open(M + 'paper_meta.json'))
hdr = {'User-Agent': 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0 Safari/537.36'}
import pymupdf
import html as H

def slug(t): return re.sub(r'[^a-z0-9]+', '-', t.lower()).strip('-')[:64]

log = open(M + 'download_log.tsv', 'a')
ok = fail = 0
for aid in shard:
    base = re.sub(r'v\d+$', '', aid)
    title = meta.get(aid, {}).get('title', 'x')
    fn = D + 'papers/' + base + '_' + slug(title) + '.txt'
    if os.path.exists(fn) and os.path.getsize(fn) > 3000:
        log.write(f'{base}\tSKIP-exists\t{os.path.getsize(fn)}\n'); ok += 1; continue
    txt = None
    try:
        req = urllib.request.Request(f'https://arxiv.org/pdf/{base}', headers=hdr)
        data = urllib.request.urlopen(req, timeout=150).read()
        if data[:4] == b'%PDF':
            doc = pymupdf.open(stream=data, filetype='pdf')
            txt = '\n'.join(p.get_text() for p in doc)
            pages = doc.page_count
            doc.close()
    except Exception as e:
        reason = str(e)[:70]
    if not txt or len(txt) < 3000:
        try:
            req = urllib.request.Request(f'https://arxiv.org/html/{base}', headers=hdr)
            h = urllib.request.urlopen(req, timeout=90).read().decode('utf-8', 'replace')
            h = re.sub(r'(?is)<(script|style).*?</\1>', ' ', h)
            h = re.sub(r'(?s)<[^>]+>', ' ', h)
            txt = H.unescape(re.sub(r'[ \t]+', ' ', h))
            src = 'html'
        except Exception:
            src = 'pdf'
    else:
        src = 'pdf'
    if txt and len(txt) >= 3000:
        with open(fn, 'w') as f: f.write(txt)
        log.write(f'{base}\tOK-{src}\t{len(txt)}\n'); ok += 1
    else:
        log.write(f'{base}\tFAIL\t{reason if "reason" in dir() else ""}\n'); fail += 1
    log.flush()
    time.sleep(1.1)
print(f'shard [{start}:{end}] done — ok={ok} fail={fail}')

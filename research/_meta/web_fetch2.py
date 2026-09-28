#!/usr/bin/env python3
"""Second web pass: wayback for blocked pages, PDFs, blog sources."""
import os, re, subprocess, time, json, urllib.request
D = os.path.expanduser('~/rubrik/research/web/')
M = os.path.expanduser('~/rubrik/research/_meta/')
UA = 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36'
LOG = open(M + 'web_log.tsv', 'a')
import pymupdf

def get(url, out):
    subprocess.run(['curl', '-sL', '--compressed', '--max-time', '150',
                    '-H', f'User-Agent: {UA}', url, '-o', out], capture_output=True)
    return os.path.exists(out) and os.path.getsize(out) > 0

def save(name, url, text):
    with open(D + name + '.txt', 'w') as f:
        f.write('SOURCE: ' + url + '\n\n' + text)
    LOG.write(f'{name}\tOK\t{len(text)}\n'); print(name, 'OK', len(text))

def todoc(path, url, name, minlen=2000):
    head = open(path, 'rb').read(5)
    if head[:4] == b'%PDF':
        doc = pymupdf.open(path); txt = '\n'.join(p.get_text() for p in doc); doc.close()
    else:
        txt = subprocess.run(['lynx', '-dump', '-nolist', '-width=120', path],
                             capture_output=True).stdout.decode('utf-8', 'replace')
    if len(txt) >= minlen:
        save(name, url, txt); return True
    LOG.write(f'{name}\tSMALL\t{len(txt)}\n'); print(name, 'SMALL', len(txt)); return False

# 1. daod blog
if get('https://daod.github.io/blog/rubrics/', '/tmp/daod.html'):
    todoc('/tmp/daod.html', 'https://daod.github.io/blog/rubrics/', 'blog-deep-dive-rubrics-daod')

# 2. MentalHealthBench paper PDF
u = 'https://cdn.openai.com/ctf-cdn/MentalHealthBench_A_Comprehensive_Benchmark_of_AI_Capabilities_in_Realistic_Mental_Health_Conversations.pdf'
if get(u, '/tmp/mhb.pdf') and os.path.getsize('/tmp/mhb.pdf') > 100000:
    todoc('/tmp/mhb.pdf', u.split('?')[0], 'mentalhealthbench-paper', minlen=5000)

# 3. wayback for blocked pages
targets = [
    ('openai-healthbench-blog', 'https://openai.com/index/healthbench/'),
    ('openai-gdpval-blog', 'https://openai.com/index/gdpval/'),
    ('openai-paperbench-blog', 'https://openai.com/index/paperbench/'),
    ('survey-rules-of-the-game-openreview', 'https://openreview.net/pdf?id=FnSimngGYk'),
]
for name, url in targets:
    try:
        req = urllib.request.Request(f'https://archive.org/wayback/available?url={url}',
                                     headers={'User-Agent': UA})
        av = json.load(urllib.request.urlopen(req, timeout=60))
        snap = av.get('archived_snapshots', {}).get('closest', {})
        if not snap.get('available'):
            LOG.write(f'{name}\tNOWAYBACK\n'); print(name, 'NOWAYBACK'); continue
        wurl = f"https://web.archive.org/web/{snap['timestamp']}/{url}"
        out = '/tmp/wb_' + name + '.bin'
        if get(wurl, out):
            todoc(out, wurl, name, minlen=5000)
        else:
            LOG.write(f'{name}\tWAYBACK-FETCH-FAIL\n')
    except Exception as e:
        LOG.write(f'{name}\tERR\t{str(e)[:90]}\n'); print(name, 'ERR', str(e)[:90])
    time.sleep(1)

# 4. scale labs rubric reward modeling page
if get('https://labs.scale.com/papers/rubric_reward_modeling', '/tmp/srr.html'):
    todoc('/tmp/srr.html', 'https://labs.scale.com/papers/rubric_reward_modeling',
          'scale-rubric-reward-modeling-labs', minlen=1500)

# 5. resolve the bogus survey id
ruc = json.load(open(M + 'survey_RUC_list.json'))
for e in ruc:
    if e['id'] == '2652.37442':
        print('RUC bogus entry title:', repr(e['title']), '| section:', e['sec'])
LOG.flush()
print('fetch2 done')

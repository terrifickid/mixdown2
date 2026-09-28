#!/usr/bin/env python3
"""Generate 00_INDEX.md for the corpus."""
import os, json
D = os.path.expanduser('~/rubrik/research/')
meta = json.load(open(D + '_meta/paper_meta.json'))
prov = json.load(open(D + '_meta/download_provenance.json'))
files = sorted(os.listdir(D + 'papers'))
web = sorted(os.listdir(D + 'web'))
mf = sorted(os.listdir(D + '_meta'))

L = []
L.append('# ~/rubrik/research — rubrics for AI generation: source corpus')
L.append('')
L.append('Compiled 2026-09-25. Scope: rubric-based methods across the LLM lifecycle — rubric')
L.append('construction, rubric reward modeling, rubric-driven RL/post-training, rubric-based')
L.append('evaluation and judging, benchmarks, reliability/bias/security, industry practice.')
L.append('')
tot_p = sum(os.path.getsize(D + 'papers/' + f) for f in files) / 1e6
tot_w = sum(os.path.getsize(D + 'web/' + f) for f in web) / 1e6
L.append(f'Contents: {len(files)} full-text papers ({tot_p:.1f} MB) in papers/ · '
         f'{len(web)} web sources ({tot_w:.1f} MB) in web/ · working files in _meta/. '
         f'See SYNTHESIS.md for the distilled map.')
L.append('')
L.append('Provenance tags: [B] = listed in both community surveys (canon); [S1] = RUC survey list;')
L.append('[S2] = AI9Stars survey list; [H2] = 2026-H2 arXiv sweep addition; [F] = flagship seed.')
L.append('')
L.append('## papers/ — full-text arXiv papers')
L.append('')
for f in files:
    aid = f.split('_')[0]
    t = meta.get(aid, {}).get('title', '?')
    kb = os.path.getsize(D + 'papers/' + f) // 1024
    pr = prov.get(aid, '')
    tags = []
    if 'survey-both' in pr: tags.append('B')
    if 'survey-RUC' in pr: tags.append('S1')
    if 'survey-AI9' in pr: tags.append('S2')
    if 'sweep' in pr or 'one-survey-sweep' in pr or '2026H2' in pr: tags.append('H2')
    if 'flagship' in pr: tags.append('F')
    L.append(f'- {"".join(tags) or "-":<6} {f} ({kb} KB) — {t}')
L.append('')
L.append('## web/ — blogs, docs, industry write-ups, non-arXiv PDFs')
L.append('')
for f in web:
    kb = os.path.getsize(D + 'web/' + f) // 1024
    first = ''
    try:
        head = open(D + 'web/' + f, encoding='utf-8', errors='replace').read(300)
        m = head.split('\n', 1)[0]
        first = m.replace('SOURCE: ', '')[:100]
    except Exception:
        pass
    L.append(f'- {f} ({kb} KB) — {first}')
L.append('')
L.append('## _meta/ — working files')
L.append('')
notes = {
    'survey_RUC_readme.md': 'RUC-NLPIR survey README: "The Rules of the Game: A Survey of Rubrics for LLMs" — curated paper list (87 entries, 25 sections). Full survey text is access-gated (OpenReview); paper list captured here.',
    'survey_AI9_readme.md': 'AI9Stars survey README: "From Holistic Evaluation to Structured Criteria" — curated paper list (162 entries, 16 sections). Full survey text in web/.',
    'survey_RUC_list.json': 'Parsed RUC list (id, title, section).',
    'survey_AI9_list.json': 'Parsed AI9Stars list (id, title, section).',
    'arxiv_hits.json': 'Raw arXiv sweep, 12 queries, 307 unique hits (id, title, abstract, dates).',
    'paper_meta.json': 'Metadata (title/date/abstract) for every downloaded paper.',
    'download_ids.txt': 'The curated download list (202 ids).',
    'download_provenance.json': 'Per-paper provenance tags.',
    'download_log.tsv': 'Download log (status per paper).',
    'web_log.tsv': 'Web fetch log.',
    'fetch_arxiv.py': 'arXiv sweep script.',
    'curate.py / add_more.py / tick_add.py': 'Curation scripts.',
    'fetch_papers.py': 'Paper downloader (sharded).',
    'web_fetch.py / web_fetch2.py / fix_web.py': 'Web fetchers and HTML cleaner.',
}
for f in mf:
    L.append(f'- {f} — {notes.get(f, "")}')
L.append('')
L.append('## Related corpora on this machine')
L.append('')
L.append('- /home/tk/rubric/research/ — education-rubric theory (UCD, Berkeley, Oppida) + Auto-Rubric (arXiv:2510.17314) source texts.')
L.append('- /home/tk/mixdown/generator/research/ — same four methodology sources + SYNTHESIS.md, packaged with the mixdown skill.')
L.append('')
L.append('## Using the corpus')
L.append('')
L.append('- Full-text search: `grep -rl "binary checklist" ~/rubrik/research/papers/ | head`')
L.append('- Survey-organized navigation: see _meta/survey_AI9_readme.md (16 thematic sections) and _meta/survey_RUC_readme.md.')
L.append('- Every file starts with a SOURCE: line where one exists.')
open(D + '00_INDEX.md', 'w').write('\n'.join(L) + '\n')
print('index written:', len(L), 'lines;', len(files), 'papers,', len(web), 'web files')

#!/usr/bin/env python3
"""Fetch web/industry sources (blogs, docs, PDFs) into ~/rubrik/research/web/"""
import os, re, subprocess, time, html as H
D = os.path.expanduser('~/rubrik/research/web/')
os.makedirs(D, exist_ok=True)
LOG = open(os.path.expanduser('~/rubrik/research/_meta/web_log.tsv'), 'a')

UA = 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36'

SOURCES = [
    ('anthropic-demystifying-evals', 'https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents', 'html'),
    ('openai-healthbench-blog', 'https://openai.com/index/healthbench/', 'html'),
    ('openai-gdpval-blog', 'https://openai.com/index/gdpval/', 'html'),
    ('openai-paperbench-blog', 'https://openai.com/index/paperbench/', 'html'),
    ('scale-rubrics-as-rewards', 'https://labs.scale.com/papers/rubrics_as_rewards', 'html'),
    ('scale-rubric-reward-modeling', 'https://scale.com/research/rubric_reward_modeling', 'html'),
    ('aws-nova-rubric-judge-part1', 'https://aws.amazon.com/blogs/machine-learning/evaluate-generative-ai-models-with-an-amazon-nova-rubric-based-llm-judge-on-amazon-sagemaker-ai-part-1/', 'html'),
    ('aws-nova-rubric-judge-part2', 'https://aws.amazon.com/blogs/machine-learning/evaluate-generative-ai-models-with-an-amazon-nova-rubric-based-llm-judge-on-amazon-sagemaker-ai-part-2/', 'html'),
    ('gcloud-adaptive-rubrics-docs', 'https://docs.cloud.google.com/gemini-enterprise-agent-platform/models/evaluation-overview', 'html'),
    ('encord-rubric-evaluation', 'https://encord.com/rubric-evaluation-generative-ai-assessment/', 'html'),
    ('hebbia-hybrid-rubric-agents', 'https://www.hebbia.com/blog/evaluating-ai-agents-a-hybrid-deterministic-and-rubric-based-framework', 'html'),
    ('agentnotebook-llm-as-a-judge', 'https://www.agentnotebook.dev/tutorials/llm-as-a-judge', 'html'),
    ('autorubric-site', 'https://autorubric.org/', 'html'),
    ('awesome-llm-evaluation', 'https://alopatenko.github.io/LLMEvaluation/', 'html'),
    ('survey-rules-of-the-game-preprints', 'https://www.preprints.org/manuscript/202608.0565', 'html'),
    ('itnext-healthbench-critique', 'https://itnext.io/how-i-found-mistakes-in-openais-healthbench-using-ai-0c5ff67cb5cf', 'html'),
    ('nxcode-mentalhealthbench', 'https://www.nxcode.io/resources/news/mentalhealthbench-expert-rubrics-ai-support-2026', 'html'),
]

PDFS = [
    ('survey-rules-of-the-game-openreview', 'https://openreview.net/pdf?id=FnSimngGYk'),
    ('survey-from-holistic-to-structured', 'https://arxiv.org/pdf/2606.08625'),
    ('checkeval-emnlp', 'https://aclanthology.org/2025.emnlp-main.796.pdf'),
    ('rubricbench-acl', 'https://aclanthology.org/2026.acl-long.1439.pdf'),
    ('healthbench-paper-openai', 'https://cdn.openai.com/pdf/bd7a39d5-9e9f-47b3-903c-8b847ca650c7/healthbench_paper.pdf'),
]

def curl(url, out, pdf=False):
    r = subprocess.run(['curl', '-sL', '--compressed', '--max-time', '120',
                        '-H', f'User-Agent: {UA}',
                        '-H', 'Accept: text/html,application/xhtml+xml,application/pdf,*/*;q=0.8',
                        url, '-o', out], capture_output=True)
    return os.path.exists(out) and os.path.getsize(out) > 0

for name, url, kind in SOURCES:
    out_html = f'/tmp/{name}.html'
    txt_path = f'{D}{name}.txt'
    if os.path.exists(txt_path) and os.path.getsize(txt_path) > 2000:
        LOG.write(f'{name}\tSKIP\n'); continue
    try:
        if not curl(url, out_html):
            raise RuntimeError('curl failed')
        size = os.path.getsize(out_html)
        if size < 20000:
            raise RuntimeError(f'too small ({size})')
        body = subprocess.run(['lynx', '-dump', '-nolist', '-width=120', out_html],
                              capture_output=True).stdout.decode('utf-8', 'replace')
        if len(body) < 2000:
            raise RuntimeError(f'lynx body {len(body)}')
        open(txt_path, 'w').write(f'SOURCE: {url}\n\n' + body)
        LOG.write(f'{name}\tOK\t{len(body)}\n')
    except Exception as e:
        LOG.write(f'{name}\tFAIL\t{str(e)[:90]}\n')
    LOG.flush()
    time.sleep(0.8)

import pymupdf
for name, url in PDFS:
    txt_path = f'{D}{name}.txt'
    if os.path.exists(txt_path) and os.path.getsize(txt_path) > 2000:
        LOG.write(f'{name}\tSKIP\n'); continue
    try:
        pdf_path = f'/tmp/{name}.pdf'
        if not curl(url, pdf_path):
            raise RuntimeError('curl failed')
        doc = pymupdf.open(pdf_path)
        txt = '\n'.join(p.get_text() for p in doc)
        if len(txt) < 2000:
            raise RuntimeError(f'extract {len(txt)}')
        open(txt_path, 'w').write(f'SOURCE: {url}\n\n' + txt)
        LOG.write(f'{name}\tOK\t{len(txt)}\n')
        doc.close()
    except Exception as e:
        LOG.write(f'{name}\tFAIL\t{str(e)[:90]}\n')
    LOG.flush()
    time.sleep(0.8)

print('web fetch done')

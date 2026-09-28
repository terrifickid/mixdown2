#!/usr/bin/env python3
"""Clean raw-HTML captures in web/ down to text."""
import os, re, html as H
D = os.path.expanduser('~/rubrik/research/web/')
fixed = []
for f in sorted(os.listdir(D)):
    p = D + f
    head = open(p, 'rb').read(2048)
    if b'<!DOCTYPE' not in head and b'<html' not in head:
        continue
    raw = open(p, encoding='utf-8', errors='replace').read()
    src_line = raw.split('\n', 1)[0]
    body = raw
    if body.startswith('SOURCE:'):
        body = body.split('\n', 1)[1]
    body = re.sub(r'(?is)<(script|style|noscript).*?</\1>', ' ', body)
    body = re.sub(r'(?s)<[^>]+>', ' ', body)
    body = H.unescape(body)
    body = re.sub(r'[ \t\r\f\v]+', ' ', body)
    body = re.sub(r'\n\s*\n+', '\n\n', body)
    open(p, 'w').write(src_line + '\n' + body)
    fixed.append((f, len(body)))
print('cleaned:', fixed)

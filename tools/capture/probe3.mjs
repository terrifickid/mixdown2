#!/usr/bin/env node
// FlowSpace probe 3 — resolves probe2 noise: real chip/card/row styles, blue census by text,
// nav behavior via hit-testing, and span-level animation mapping with target text.
import fs from 'node:fs';
import path from 'node:path';
import puppeteer from 'puppeteer-core';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const CHROME = `${process.env.HOME}/.cache/ms-playwright/chromium-1234/chrome-linux64/chrome`;
const outdir = '/home/tk/mixdown2-rubrics/_captures/flowspace';
const out = {};

const browser = await puppeteer.launch({
  executablePath: CHROME,
  headless: true,
  protocolTimeout: 180000,
  args: ['--no-sandbox', '--disable-dev-shm-usage', '--hide-scrollbars', '--force-color-profile=srgb'],
});
const context = await browser.createBrowserContext();
const page = await context.newPage();
await page.setViewport({ width: 1440, height: 900, deviceScaleFactor: 1 });
await page.goto('https://flowspace.framer.website/', { waitUntil: 'domcontentloaded', timeout: 120000 });

// -- 1. animation mapping with target text, polled from load --
const seen = new Map();
const t0 = Date.now();
while (Date.now() - t0 < 2300) {
  try {
    const list = await page.evaluate(() => {
      const r = [];
      document.getAnimations().forEach((a) => {
        try {
          const el = a.effect && a.effect.target;
          const t = a.effect.getTiming ? a.effect.getTiming() : {};
          r.push({
            dur: t.duration, delay: t.delay,
            props: (a.effect.getKeyframes ? a.effect.getKeyframes() : []).length ? Object.keys(a.effect.getKeyframes()[0]).filter((k) => !['offset', 'computedOffset', 'easing', 'composite'].includes(k)) : [],
            tag: el ? el.tagName : '?',
            name: el && el.getAttribute ? (el.getAttribute('data-framer-name') || '') : '',
            text: el ? (el.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 38) : '',
          });
        } catch (e) {}
      });
      return r;
    });
    for (const it of list) {
      const k = JSON.stringify([it.dur, it.delay, it.text, it.props.sort()]);
      if (!seen.has(k)) seen.set(k, it);
    }
  } catch (e) {}
  await sleep(80);
}
out.animMap = [...seen.values()];

// finish everything
await page.evaluate(() => {
  document.getAnimations().forEach((a) => {
    try { const t = a.effect && a.effect.getTiming ? a.effect.getTiming() : {}; if (t.iterations === Infinity || t.duration === Infinity) a.pause(); else { try { a.finish(); } catch (e) {} try { a.commitStyles && a.commitStyles(); } catch (e) {} } } catch (e) {}
  });
});
await sleep(400);

// -- 2. real role styles --
out.roles2 = await page.evaluate(() => {
  const S = (el) => getComputedStyle(el);
  const o = {};
  const climb = (el, pred) => { let c = el; for (let i = 0; i < 10 && c; i++) { if (pred(c)) return c; c = c.parentElement; } return null; };
  const styled = (el, keys) => { const s = S(el); const o2 = {}; keys.forEach((k) => (o2[k] = s[k])); return o2; };
  const FONT = ['fontSize', 'fontWeight', 'lineHeight', 'letterSpacing', 'fontFamily', 'color'];

  const heroSub = [...document.querySelectorAll('p,div,span')].find((el) => el.textContent.trim().startsWith('A flexible coworking space built for') && el.children.length <= 1 && parseInt(S(el).fontSize) >= 14);
  if (heroSub) o.heroSub = { t: heroSub.textContent.trim().slice(0, 30), ...styled(heroSub, FONT) };

  const chipText = [...document.querySelectorAll('div,span,p')].find((el) => el.textContent.trim() === 'Hot desks' && el.children.length === 0);
  const chip = chipText && climb(chipText, (c) => parseFloat(S(c).borderRadius) > 8 || S(c).backgroundColor !== 'rgba(0, 0, 0, 0)');
  if (chip) o.chip = { ...styled(chip, FONT), bg: S(chip).backgroundColor, rad: S(chip).borderRadius, pad: S(chip).padding, h: chip.offsetHeight, w: chip.offsetWidth, childColor: chipText ? S(chipText).color : null };

  const amenText = [...document.querySelectorAll('div,span,p')].find((el) => el.textContent.trim() === '500 Mbps Wifi');
  const amen = amenText && climb(amenText, (c) => parseFloat(S(c).borderRadius) > 8 || S(c).backgroundColor !== 'rgba(0, 0, 0, 0)');
  if (amen) o.amenity = { bg: S(amen).backgroundColor, rad: S(amen).borderRadius, pad: S(amen).padding, h: amen.offsetHeight };

  const liam = [...document.querySelectorAll('div,span,p')].find((el) => el.textContent.trim() === 'Liam R.' && el.children.length === 0);
  const tCard = liam && climb(liam, (c) => c.offsetWidth > 240 && c.offsetWidth < 500 && c.offsetHeight > 120 && c.offsetHeight < 400);
  if (tCard) o.testimonialCard = { w: tCard.offsetWidth, h: tCard.offsetHeight, bg: S(tCard).backgroundColor, rad: S(tCard).borderRadius, pad: S(tCard).padding, bd: S(tCard).border };

  const faqText = [...document.querySelectorAll('div,span,p')].find((el) => el.textContent.trim().startsWith('What are your opening hours?') && el.textContent.trim().length < 40);
  const faqRow = faqText && climb(faqText, (c) => parseInt(S(c).borderBottomWidth) > 0 || S(c).backgroundColor !== 'rgba(0, 0, 0, 0)' || c.offsetHeight > 45);
  if (faqRow) o.faqRow = { h: faqRow.offsetHeight, bg: S(faqRow).backgroundColor, bb: S(faqRow).borderBottom, rad: S(faqRow).borderRadius, textStyle: faqText ? styled(faqText, FONT) : null };

  const pop = [...document.querySelectorAll('div,span,p')].find((el) => el.textContent.trim() === 'Popular' && el.children.length === 0);
  const popPill = pop && climb(pop, (c) => parseFloat(S(c).borderRadius) > 6);
  if (popPill) o.popularBadge = { bg: S(popPill).backgroundColor, rad: S(popPill).borderRadius, pad: S(popPill).padding, h: popPill.offsetHeight, textColor: pop ? S(pop).color : null };

  const loc = [...document.querySelectorAll('div,span,p')].find((el) => el.textContent.trim() === 'Tuileries' && el.children.length === 0);
  const locCard = loc && climb(loc, (c) => c.offsetWidth > 300 && c.offsetWidth < 420 && c.offsetHeight > 200);
  if (locCard) o.locationCard = { w: locCard.offsetWidth, h: locCard.offsetHeight, rad: S(locCard).borderRadius, bg: S(locCard).backgroundColor };

  const navPill = [...document.querySelectorAll('a')].find((a) => (a.getAttribute('data-framer-name') || '').includes('Outline Primary'));
  if (navPill) {
    const inner = navPill.querySelector('div,span,p');
    o.navPill = { w: navPill.offsetWidth, h: navPill.offsetHeight, bg: S(navPill).backgroundColor, border: S(navPill).border, rad: S(navPill).borderRadius, textColor: inner ? S(inner).color : null, text: navPill.textContent.trim().slice(0, 20) };
  }
  const heroCta = [...document.querySelectorAll('a')].find((a) => a.textContent.trim().startsWith('Find Your Desk'));
  if (heroCta) {
    const txt = [...heroCta.querySelectorAll('*')].find((el) => el.textContent.trim() === 'Find Your Desk' && el.children.length === 0);
    o.heroCta = { textColor: txt ? S(txt).color : null, aColor: S(heroCta).color };
  }

  const planTitles = [...document.querySelectorAll('h3,h4,div,span,p')].filter((el) => /^(Day Pass|Resident Desk|Private offices)$/.test(el.textContent.trim()) && el.children.length === 0).map((el) => ({ t: el.textContent.trim(), ...styled(el, FONT) }));
  o.planTitles = planTitles.slice(0, 4);
  o.planCardRects = [...document.querySelectorAll('div')].filter((d) => { const s = S(d); return (s.backgroundColor === 'rgb(0, 0, 0)' || s.backgroundColor === 'rgb(247, 247, 247)' || s.backgroundColor === 'rgb(255, 255, 255)') && d.offsetHeight > 300 && d.offsetHeight < 500 && d.offsetWidth > 280 && d.offsetWidth < 420 && d.textContent.includes('$'); }).slice(0, 4).map((d) => ({ bg: S(d).backgroundColor, w: d.offsetWidth, h: d.offsetHeight, rad: S(d).borderRadius }));

  o.bodyMin = { bodyFont: S(document.body).fontFamily.split(',')[0], bodySize: S(document.body).fontSize, htmlSize: S(document.documentElement).fontSize };
  return o;
});

// -- 3. blue census restricted to direct-text, visible elements --
out.blueDirect = await page.evaluate(() => {
  const bad = [];
  document.querySelectorAll('*').forEach((el) => {
    const s = getComputedStyle(el);
    if (s.color !== 'rgb(0, 0, 238)') return;
    let direct = '';
    el.childNodes.forEach((n) => { if (n.nodeType === 3) direct += n.textContent; });
    direct = direct.trim();
    if (!direct) return;
    const vis = !!(el.offsetParent || el.getClientRects().length) && s.visibility !== 'hidden' && s.display !== 'none';
    const r = el.getBoundingClientRect();
    const names = [];
    let c = el; for (let i = 0; i < 4 && c; i++) { names.push((c.getAttribute && c.getAttribute('data-framer-name')) || c.tagName); c = c.parentElement; }
    bad.push({ text: direct.slice(0, 30), vis, w: Math.round(r.width), h: Math.round(r.height), y: Math.round(r.top + scrollY), chain: names.join(' < ') });
  });
  return bad.slice(0, 20);
});

// -- 4. nav behavior by hit-testing --
out.navHit = await page.evaluate(() => {
  const name = (x, y) => { const el = document.elementFromPoint(x, y); if (!el) return null; const t = (el.closest('a') || el); const n = []; let c = t; for (let i = 0; i < 5 && c; i++) { n.push((c.getAttribute && c.getAttribute('data-framer-name')) || c.tagName); c = c.parentElement; } return { text: (t.textContent || '').trim().slice(0, 25), chain: n.join(' < '), y: Math.round(t.getBoundingClientRect().top + scrollY) }; };
  const at = (y) => ({ p720: name(720, y === 0 ? 20 : 20), });
  const res = {};
  res.top0 = name(720, 30);
  window.scrollTo(0, 700);
  return new Promise((resolve) => setTimeout(() => {
    res.scroll700 = name(720, 30);
    window.scrollTo(0, 1400);
    setTimeout(() => {
      res.scroll1400 = name(720, 30);
      window.scrollTo(0, 3000);
      setTimeout(() => {
        res.scroll3000 = name(720, 30);
        window.scrollTo(0, 0);
        setTimeout(() => { res.back0 = name(720, 30); resolve(res); }, 500);
      }, 700);
    }, 700);
  }, 700));
});

// -- 5. image natural sizes --
out.imgs = await page.evaluate(() => {
  const m = {};
  document.querySelectorAll('img').forEach((i) => { const k = i.naturalWidth + 'x' + i.naturalHeight; m[k] = (m[k] || 0) + 1; });
  return m;
});

fs.writeFileSync(path.join(outdir, 'flowspace-probe3.json'), JSON.stringify(out, null, 2));
console.log(JSON.stringify({ ok: true, animMap: out.animMap.length, blueDirect: out.blueDirect.length, navHit: Object.keys(out.navHit || {}) }, null, 2));
await context.close();
await browser.close();

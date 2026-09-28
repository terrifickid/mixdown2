#!/usr/bin/env node
// FlowSpace probe pass 2 — fills capture gaps: hover states, role fonts, grid metrics,
// sticky nav, the rgb(0,0,238) anomaly census, animation-target identification.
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

// -- animation target identification at load (before they finish) --
await sleep(900);
try {
  out.animTargetsEarly = await page.evaluate(() => {
    const res = [];
    document.getAnimations().forEach((a) => {
      try {
        const el = a.effect && a.effect.target;
        const t = a.effect.getTiming ? a.effect.getTiming() : {};
        res.push({
          tag: el ? el.tagName : '?',
          name: el && el.getAttribute ? el.getAttribute('data-framer-name') : '',
          text: el ? (el.textContent || '').trim().slice(0, 24) : '',
          dur: t.duration, delay: t.delay,
          props: (a.effect.getKeyframes ? a.effect.getKeyframes() : []).length ? Object.keys(a.effect.getKeyframes()[0]).filter((k) => !['offset', 'computedOffset', 'easing', 'composite'].includes(k)) : [],
        });
      } catch (e) {}
    });
    return res.slice(0, 40);
  });
} catch (e) { out.animTargetsEarlyErr = String(e).slice(0, 120); }
await sleep(2600);

// finish everything, then settle at top
async function finishAll() {
  return await page.evaluate(() => {
    let f = 0, l = 0;
    document.getAnimations().forEach((a) => {
      try {
        const t = a.effect && a.effect.getTiming ? a.effect.getTiming() : {};
        if (t.iterations === Infinity || t.duration === Infinity) { a.pause(); l++; }
        else { try { a.finish(); } catch (e) {} try { a.commitStyles && a.commitStyles(); } catch (e) {} f++; }
      } catch (e) {}
    });
    return { f, l };
  });
}

// -- role fonts / heading styles --
try {
  out.roles = await page.evaluate(() => {
    const S = (el) => getComputedStyle(el);
    const one = (el) => el ? { fs: S(el).fontSize, fw: S(el).fontWeight, lh: S(el).lineHeight, ls: S(el).letterSpacing, ff: (S(el).fontFamily || '').split(',')[0], color: S(el).color } : null;
    const o = {};
    o.h1 = one(document.querySelector('h1'));
    const h2s = [...document.querySelectorAll('h2')].filter((h) => h.offsetWidth > 0);
    o.h2 = h2s[0] ? { ...one(h2s[0]), t: h2s[0].textContent.trim().slice(0, 30) } : null;
    o.h2count = h2s.length;
    const h3s = [...document.querySelectorAll('h3')].filter((h) => h.offsetWidth > 0);
    o.h3 = h3s[0] ? { ...one(h3s[0]), t: h3s[0].textContent.trim().slice(0, 30) } : null;
    const h4s = [...document.querySelectorAll('h4')].filter((h) => h.offsetWidth > 0);
    o.h4 = h4s[0] ? { ...one(h4s[0]), t: h4s[0].textContent.trim().slice(0, 30) } : null;
    const find = (txt) => [...document.querySelectorAll('p,div,span,a')].find((el) => el.textContent.trim().startsWith(txt) && el.children.length <= 2);
    o.heroSub = one(find('A flexible coworking space'));
    o.navLink = one([...document.querySelectorAll('a')].find((a) => a.textContent.trim() === 'Locations'));
    o.trusted = one(find('Trusted by 500+'));
    o.footerLink = one([...document.querySelectorAll('a')].find((a) => a.textContent.trim() === 'Instagram'));
    const chip = find('Hot desks');
    o.chip = chip ? { ...one(chip), bg: S(chip).backgroundColor, rad: S(chip).borderRadius, pad: S(chip).padding, h: S(chip).height } : null;
    const chip2 = find('500 Mbps Wifi');
    o.amenityChip = chip2 ? { ...one(chip2), bg: S(chip2).backgroundColor, rad: S(chip2).borderRadius, pad: S(chip2).padding, h: S(chip2).height } : null;
    const plan = [...document.querySelectorAll('div')].find((d) => d.textContent.includes('$350') && getComputedStyle(d).backgroundColor === 'rgb(0, 0, 0)' && d.offsetWidth > 250 && d.offsetHeight > 300);
    o.planDark = plan ? { bg: S(plan).backgroundColor, rad: S(plan).borderRadius, pad: S(plan).padding, w: plan.offsetWidth, h: plan.offsetHeight } : null;
    const badge = find('Popular');
    o.popularBadge = badge ? { ...one(badge), bg: S(badge).backgroundColor, rad: S(badge).borderRadius, pad: S(badge).padding } : null;
    const card = [...document.querySelectorAll('div')].find((d) => d.textContent.includes('I’ve tried cafés, libraries') && d.offsetWidth > 250 && d.offsetHeight > 150);
    o.testimonialCard = card ? { bg: S(card).backgroundColor, rad: S(card).borderRadius, pad: S(card).padding, w: card.offsetWidth, h: card.offsetHeight } : null;
    const faqQ = [...document.querySelectorAll('div')].find((d) => d.textContent.trim().startsWith('What are your opening hours?') && d.offsetHeight < 200);
    o.faqQ = faqQ ? { ...one(faqQ), h: faqQ.offsetHeight, bg: S(faqQ).backgroundColor, bb: S(faqQ).borderBottom } : null;
    o.bodyBg = S(document.body).backgroundColor;
    const canvas = {};
    ['Introduction', 'Spaces', 'Locations', 'Memberships', 'Testimonials', 'FAQ', 'FinalCTA'].forEach((n) => {
      const el = [...document.querySelectorAll('[data-framer-name]')].find((x) => x.getAttribute('data-framer-name') === n);
      if (el) { let c = el, bg = 'rgba(0, 0, 0, 0)'; for (let i = 0; i < 6 && c; i++) { const b = S(c).backgroundColor; if (b && b !== 'rgba(0, 0, 0, 0)') { bg = b; break; } c = c.parentElement; } canvas[n] = bg; }
    });
    o.sectionCanvas = canvas;
    return o;
  });
} catch (e) { out.rolesErr = String(e).slice(0, 160); }

// -- blue anomaly census --
try {
  out.blueCensus = await page.evaluate(() => {
    const els = [...document.querySelectorAll('*')].filter((el) => getComputedStyle(el).color === 'rgb(0, 0, 238)');
    const sample = els.slice(0, 8).map((el) => ({
      tag: el.tagName, name: el.getAttribute('data-framer-name') || '', text: (el.textContent || '').trim().slice(0, 30),
      vis: !!(el.offsetParent || el.getClientRects().length), h: el.offsetHeight,
    }));
    return { count: els.length, sample, hiddenCount: els.filter((el) => !(el.offsetParent || el.getClientRects().length)).length };
  });
} catch (e) { out.blueErr = String(e).slice(0, 120); }

// -- sticky nav check --
try {
  out.nav = await page.evaluate(() => {
    const nav = document.querySelector('nav') || [...document.querySelectorAll('div')].find((d) => d.textContent.includes('Memberships') && d.offsetHeight < 120 && d.offsetWidth > 1400);
    if (!nav) return null;
    const S = getComputedStyle(nav);
    const r = nav.getBoundingClientRect();
    return { tag: nav.tagName, pos: S.position, top: S.top, bg: S.backgroundColor, h: r.height, y: Math.round(r.top), cls: (typeof nav.className === 'string' ? nav.className : '').slice(0, 60) };
  });
  await page.evaluate(() => window.scrollTo(0, 700));
  await sleep(700);
  out.navAfterScroll = await page.evaluate(() => {
    const nav = document.querySelector('nav') || [...document.querySelectorAll('div')].find((d) => d.textContent.includes('Memberships') && d.offsetHeight < 120 && d.offsetWidth > 1400);
    if (!nav) return null;
    const S = getComputedStyle(nav);
    const r = nav.getBoundingClientRect();
    return { pos: S.position, bg: S.backgroundColor, y: Math.round(r.top), backdrop: (S.backdropFilter || '').slice(0, 40) };
  });
  await page.evaluate(() => window.scrollTo(0, 0));
  await sleep(500);
} catch (e) { out.navErr = String(e).slice(0, 120); }

// -- grid metrics --
try {
  out.grids = await page.evaluate(() => {
    const o = {};
    const viewPills = [...document.querySelectorAll('a')].filter((a) => a.textContent.trim() === 'View');
    if (viewPills.length >= 3) {
      const rs = viewPills.slice(0, 6).map((a) => a.getBoundingClientRect());
      const cardRects = viewPills.slice(0, 6).map((a) => { let c = a; for (let i = 0; i < 8 && c; i++) { c = c.parentElement; if (c && c.offsetWidth > 300) break; } const r = c.getBoundingClientRect(); return { w: Math.round(r.width), h: Math.round(r.height) }; });
      o.locationCardSize = cardRects[0];
      o.locationGapX = Math.round(rs[1].left - rs[0].right);
      o.locationGapY = rs.length > 3 ? Math.round(rs[3].top - rs[0].bottom) : null;
    }
    const btns = [...document.querySelectorAll('a')].filter((a) => /Become a member|Get a day pass|Book a tour/.test(a.textContent.trim()));
    const byText = {};
    btns.forEach((a) => { const t = a.textContent.trim(); if (!byText[t]) { const r = a.getBoundingClientRect(); byText[t] = Math.round(r.width); } });
    o.planBtnWidths = byText;
    const tCard = [...document.querySelectorAll('div')].find((d) => d.textContent.includes('I’ve tried cafés, libraries') && d.offsetWidth > 250 && d.offsetHeight > 150);
    if (tCard) { const r = tCard.getBoundingClientRect(); o.testimonialCardSize = { w: Math.round(r.width), h: Math.round(r.height) }; }
    const chip = [...document.querySelectorAll('div,span')].find((el) => el.textContent.trim().startsWith('Hot desks') && el.offsetHeight < 60 && el.offsetHeight > 10);
    if (chip) { const r = chip.getBoundingClientRect(); o.chipSize = { w: Math.round(r.width), h: Math.round(r.height) }; }
    return o;
  });
} catch (e) { out.gridErr = String(e).slice(0, 120); }

// -- hover probes --
async function hoverProbe(label, findFn) {
  const res = { label };
  try {
    const box = await page.evaluate(findFn);
    if (!box) { res.note = 'not found'; return res; }
    await page.evaluate((b) => window.scrollTo(0, Math.max(0, b.y - 400)), box);
    await sleep(600);
    const box2 = await page.evaluate(findFn);
    if (!box2) { res.note = 'not found after scroll'; return res; }
    res.before = await page.evaluate((b) => {
      const el = document.elementFromPoint(b.x, b.y);
      const t = el && el.closest ? (el.closest('a') || el) : el;
      if (!t) return null;
      const s = getComputedStyle(t);
      return { tag: t.tagName, text: (t.textContent || '').trim().slice(0, 22), bg: s.backgroundColor, color: s.color, transform: s.transform, opacity: s.opacity, boxShadow: s.boxShadow.slice(0, 60), borderRadius: s.borderRadius, transition: (s.transition || '').slice(0, 90) };
    }, box2);
    await page.mouse.move(box2.x, box2.y);
    await sleep(700);
    res.after = await page.evaluate((b) => {
      const el = document.elementFromPoint(b.x, b.y);
      const t = el && el.closest ? (el.closest('a') || el) : el;
      if (!t) return null;
      const s = getComputedStyle(t);
      return { bg: s.backgroundColor, color: s.color, transform: s.transform, opacity: s.opacity, boxShadow: s.boxShadow.slice(0, 60) };
    }, box2);
    await page.mouse.move(0, 0);
    await sleep(300);
  } catch (e) { res.err = String(e).slice(0, 120); }
  return res;
}

const findHeroCTA = () => {
  const a = [...document.querySelectorAll('a')].find((x) => x.textContent.trim().startsWith('Find Your Desk'));
  if (!a) return null;
  const r = a.getBoundingClientRect();
  return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
};
const findView = () => {
  const a = [...document.querySelectorAll('a')].filter((x) => x.textContent.trim() === 'View')[0];
  if (!a) return null;
  const r = a.getBoundingClientRect();
  return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
};
const findBookTour = () => {
  const a = [...document.querySelectorAll('a')].find((x) => x.textContent.trim().startsWith('Book a tour'));
  if (!a) return null;
  const r = a.getBoundingClientRect();
  return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
};
const findNavLink = () => {
  const a = [...document.querySelectorAll('a')].find((x) => x.textContent.trim() === 'Locations');
  if (!a) return null;
  const r = a.getBoundingClientRect();
  return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
};

out.hover = {};
out.hover.heroCTA = await hoverProbe('hero CTA (Find Your Desk)', findHeroCTA);
out.hover.viewPill = await hoverProbe('View pill', findView);
out.hover.bookTour = await hoverProbe('Book a tour', findBookTour);
out.hover.navLink = await hoverProbe('nav link Locations', findNavLink);

fs.writeFileSync(path.join(outdir, 'flowspace-probe2.json'), JSON.stringify(out, null, 2));
console.log(JSON.stringify({ ok: true, keys: Object.keys(out), hoverKeys: Object.keys(out.hover || {}) }, null, 2));
await context.close();
await browser.close();

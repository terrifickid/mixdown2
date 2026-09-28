#!/usr/bin/env node
// FlowSpace probe 5 (final) — nav behavior with visual proof, remaining leaf text styles, badge, overlays.
import fs from 'node:fs';
import path from 'node:path';
import puppeteer from 'puppeteer-core';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const CHROME = `${process.env.HOME}/.cache/ms-playwright/chromium-1234/chrome-linux64/chrome`;
const outdir = '/home/tk/mixdown2-rubrics/_captures/flowspace';
const out = {};

const browser = await puppeteer.launch({
  executablePath: CHROME, headless: true, protocolTimeout: 180000,
  args: ['--no-sandbox', '--disable-dev-shm-usage', '--hide-scrollbars', '--force-color-profile=srgb'],
});
const context = await browser.createBrowserContext();
const page = await context.newPage();
await page.setViewport({ width: 1440, height: 900, deviceScaleFactor: 1 });
await page.goto('https://flowspace.framer.website/', { waitUntil: 'domcontentloaded', timeout: 120000 });
await sleep(2800);
await page.evaluate(() => { document.getAnimations().forEach((a) => { try { const t = a.effect && a.effect.getTiming ? a.effect.getTiming() : {}; if (t.iterations === Infinity || t.duration === Infinity) a.pause(); else { try { a.finish(); } catch (e) {} try { a.commitStyles && a.commitStyles(); } catch (e) {} } } catch (e) {} }); });

// -- nav behavior --
const navAt = async (y) => {
  await page.evaluate((v) => window.scrollTo(0, v), y);
  await sleep(800);
  return await page.evaluate(() => {
    const nav = document.querySelector('nav');
    if (!nav) return null;
    const s = getComputedStyle(nav);
    const r = nav.getBoundingClientRect();
    const anc = [];
    let c = nav; for (let i = 0; i < 5 && c; i++) { const cs = getComputedStyle(c); anc.push({ tag: c.tagName, pos: cs.position, op: cs.opacity, y: Math.round(c.getBoundingClientRect().top), h: c.offsetHeight }); c = c.parentElement; }
    return { rect: { y: Math.round(r.top), h: Math.round(r.height) }, pos: s.position, opacity: s.opacity, visibility: s.visibility, transform: s.transform.slice(0, 50), ancestors: anc };
  });
};
out.nav0 = await navAt(0);
out.nav700 = await navAt(700);
out.nav1400 = await navAt(1400);
out.nav3000 = await navAt(3000);
out.navBack0 = await navAt(0);
await page.evaluate(() => window.scrollTo(0, 700));
await sleep(600);
await page.screenshot({ path: path.join(outdir, 'flowspace-navcheck-700.jpeg'), type: 'jpeg', quality: 88, clip: { x: 0, y: 0, width: 1440, height: 150 } });
await page.evaluate(() => window.scrollTo(0, 1400));
await sleep(600);
await page.screenshot({ path: path.join(outdir, 'flowspace-navcheck-1400.jpeg'), type: 'jpeg', quality: 88, clip: { x: 0, y: 0, width: 1440, height: 150 } });
await page.evaluate(() => window.scrollTo(0, 0));
await sleep(600);

// -- remaining styles --
out.styles = await page.evaluate(() => {
  const S = (el) => getComputedStyle(el);
  const font = (el) => { const s = S(el); return { fs: s.fontSize, fw: s.fontWeight, lh: s.lineHeight, ls: s.letterSpacing, ff: s.fontFamily.split(',')[0], color: s.color }; };
  const o = {};

  // hero subhead: letter-level spans
  const subLetter = [...document.querySelectorAll('span')].find((el) => el.textContent.trim().length <= 2 && el.parentElement && /flexible coworking space/.test(el.parentElement.textContent));
  if (subLetter) o.heroSubLetter = { ...font(subLetter), t: subLetter.textContent };
  // also the deepest element holding the full sentence
  const subAny = [...document.querySelectorAll('p,div')].find((el) => el.textContent.trim().startsWith('A flexible coworking space built') && el.children.length > 3 && el.offsetWidth > 400 && el.offsetWidth < 700);
  if (subAny) o.heroSubBox = { w: subAny.offsetWidth, h: subAny.offsetHeight, textAlign: S(subAny).textAlign, color: S(subAny).color };

  // section sub: deepest child containing whole line
  const deepest = (root, text) => { let best = null; const walk = (el) => { if (!el) return; for (const c of el.childNodes) { if (c.nodeType === 1) { if (c.textContent.includes(text)) { best = c; walk(c); } } } }; if (root.textContent.includes(text)) walk(root); return best; };
  const subWrap = [...document.querySelectorAll('div,p')].find((el) => el.textContent.trim().startsWith('From flexible desks to fully private offices') && el.textContent.length < 300);
  if (subWrap) { const leaf = deepest(subWrap, 'From flexible desks to') || subWrap; o.sectionSub1 = { ...font(leaf), depth: leaf.tagName }; }

  // testimonial quote
  const quote = [...document.querySelectorAll('p,div,span')].find((el) => el.textContent.includes('cafés, libraries, you name it') && el.textContent.trim().length < 200 && el.children.length <= 2);
  if (quote) { const leaf = deepest(quote, 'cafés, libraries') || quote; o.testimonialQuote = { ...font(leaf), t: leaf.textContent.trim().slice(0, 30) }; }

  // popular badge
  const pop = [...document.querySelectorAll('div,span,p')].find((el) => el.textContent.trim() === 'Popular' && el.children.length === 0);
  if (pop) {
    let c = pop, badge = null;
    for (let i = 0; i < 8 && c; i++) { const s = S(c); if (parseFloat(s.borderRadius) >= 8 && c.offsetHeight <= 60 && c.offsetHeight >= 12 && s.backgroundColor !== 'rgba(0, 0, 0, 0)') { badge = c; break; } c = c.parentElement; }
    o.popularBadge = badge ? { bg: S(badge).backgroundColor, rad: S(badge).borderRadius, pad: S(badge).padding, h: badge.offsetHeight, w: badge.offsetWidth, textColor: S(pop).color, fs: S(pop).fontSize, fw: S(pop).fontWeight } : { err: 'no bg found', textColor: S(pop).color };
  }

  // view pill inner bg
  const viewA = [...document.querySelectorAll('a')].find((x) => x.textContent.trim() === 'View');
  if (viewA) {
    const inner = [...viewA.querySelectorAll('*')].find((el) => S(el).backgroundColor !== 'rgba(0, 0, 0, 0)');
    o.viewPill = { aBg: S(viewA).backgroundColor, innerBg: inner ? S(inner).backgroundColor : null, innerTag: inner ? inner.tagName : null, rad: S(viewA).borderRadius, h: viewA.offsetHeight, pad: S(viewA).padding };
  }

  // location card overlay (gradient over photo) + name style
  const tuil = [...document.querySelectorAll('div,span,p')].find((el) => el.textContent.trim() === 'Tuileries' && el.children.length === 0);
  if (tuil) {
    o.locationName = font(tuil);
    let card = tuil; for (let i = 0; i < 8 && card; i++) { if (card.offsetWidth >= 350 && card.offsetWidth <= 380 && card.offsetHeight > 300) break; card = card.parentElement; }
    if (card) {
      const overlay = [...card.querySelectorAll('*')].find((el) => (S(el).backgroundImage || '').includes('gradient'));
      o.locationOverlay = overlay ? (S(overlay).backgroundImage || '').slice(0, 130) : 'none-found';
      o.locationCardSize = { w: card.offsetWidth, h: card.offsetHeight };
    }
  }

  // gap between location grid columns
  const cards = [...document.querySelectorAll('div')].filter((d) => d.offsetWidth > 350 && d.offsetWidth < 375 && d.offsetHeight > 380 && d.offsetHeight < 420);
  if (cards.length >= 2) { const r0 = cards[0].getBoundingClientRect(), r1 = cards[1].getBoundingClientRect(); o.locGridGap = Math.round(r1.left - r0.right); }
  return o;
});

fs.writeFileSync(path.join(outdir, 'flowspace-probe5.json'), JSON.stringify(out, null, 2));
console.log(JSON.stringify({ ok: true, nav0: out.nav0 && out.nav0.rect, nav700: out.nav700 && out.nav700.rect }, null, 2));
await context.close();
await browser.close();

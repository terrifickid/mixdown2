#!/usr/bin/env node
// Mixdown2 capture — stills of settled final states, computed styles, motion data.
// Usage: node capture.mjs <url> <outdir> [name]
// Runs on Node + puppeteer-core, driving the Chromium already on this machine.
//
// Per width (1440 / 834 / 390): load, scroll top-to-bottom to trigger everything,
// read the animation numbers, jump every animation to its end (finished, not frozen),
// then shoot the fold and the full page. Desktop also gets the style probes and text.

import fs from 'node:fs';
import path from 'node:path';
import puppeteer from 'puppeteer-core';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const CHROME = process.env.CHROME_PATH || `${process.env.HOME}/.cache/ms-playwright/chromium-1234/chrome-linux64/chrome`;

const [, , url, outdir, nameIn] = process.argv;
if (!url || !outdir) {
  console.error('usage: node capture.mjs <url> <outdir> [name]');
  process.exit(1);
}
const name = nameIn || 'site';
fs.mkdirSync(outdir, { recursive: true });

// ---------------- in-page helpers (serialized into the page) ----------------

function collectAnimations() {
  const out = [];
  try {
    document.getAnimations().forEach((a) => {
      try {
        const t = a.effect && a.effect.getTiming ? a.effect.getTiming() : {};
        const kf = a.effect && a.effect.getKeyframes ? a.effect.getKeyframes() : [];
        let target = '';
        try {
          const el = a.effect && a.effect.target;
          if (el) target = (el.getAttribute && el.getAttribute('data-framer-name')) || (el.tagName + (typeof el.className === 'string' ? '.' + el.className.slice(0, 40) : ''));
        } catch (e) {}
        out.push({
          target,
          duration: t.duration,
          delay: t.delay,
          easing: t.easing,
          iterations: t.iterations,
          fill: t.fill,
          props: kf.length ? Object.keys(kf[0]).filter((k) => !['offset', 'computedOffset', 'easing'].includes(k)) : [],
        });
      } catch (e) {}
    });
  } catch (e) {}
  return out;
}

function finishAll() {
  let total = 0, finished = 0, loopPaused = 0, committed = 0;
  try {
    const anims = document.getAnimations();
    total = anims.length;
    anims.forEach((a) => {
      try {
        const t = a.effect && a.effect.getTiming ? a.effect.getTiming() : {};
        const inf = t.iterations === Infinity || t.duration === Infinity;
        if (inf) {
          a.pause();
          try { a.currentTime = 0; } catch (e) {}
          loopPaused++;
        } else {
          try { a.finish(); } catch (e) { try { a.currentTime = t.duration || 0; } catch (e2) {} }
          try { if (typeof a.commitStyles === 'function') { a.commitStyles(); committed++; } } catch (e) {}
          finished++;
        }
      } catch (e) {}
    });
  } catch (e) {}
  return { total, finished, loopPaused, committed };
}

function cssDump() {
  const out = { keyframes: [], transRules: [] };
  for (const sheet of document.styleSheets) {
    let rules = null;
    try { rules = sheet.cssRules; } catch (e) { continue; }
    if (!rules) continue;
    for (const r of rules) {
      try {
        if (r.cssRules && r.name !== undefined) {
          out.keyframes.push({ name: r.name, frames: [...r.cssRules].map((f) => ({ key: f.keyText, css: f.style.cssText.slice(0, 160) })) });
        } else if (r.selectorText) {
          const s = r.style;
          if ((s.transition && s.transition !== 'all 0s ease 0s') || s.transitionProperty || s.animationName) {
            out.transRules.push({
              sel: r.selectorText.slice(0, 120),
              transition: s.transition || (s.transitionProperty + ' ' + s.transitionDuration + ' ' + s.transitionTimingFunction),
              animation: s.animationName || '',
            });
          }
        }
      } catch (e) {}
    }
  }
  out.keyframes = out.keyframes.slice(0, 80);
  out.transRules = out.transRules.slice(0, 150);
  return out;
}

function probeAll() {
  const S = (el) => getComputedStyle(el);
  const out = {};
  try { out.title = document.title; out.url = location.href; out.pageHeight = document.body.scrollHeight; } catch (e) {}
  try {
    out.sections = [...document.querySelectorAll('[data-framer-name]')]
      .filter((el) => el.offsetHeight > 220 && el.offsetWidth > 700)
      .map((el) => ({ n: el.getAttribute('data-framer-name'), top: Math.round(el.getBoundingClientRect().top + scrollY), hh: el.offsetHeight, bg: S(el).backgroundColor, pt: S(el).paddingTop, pb: S(el).paddingBottom }));
  } catch (e) {}
  try {
    const counts = {};
    document.querySelectorAll('*').forEach((el) => {
      const s = S(el);
      [s.backgroundColor, s.color].forEach((c) => { if (c && c !== 'rgba(0, 0, 0, 0)') counts[c] = (counts[c] || 0) + 1; });
    });
    out.palette = Object.entries(counts).sort((a, b) => b[1] - a[1]).slice(0, 30);
  } catch (e) {}
  try {
    const c = {};
    const els = document.querySelectorAll('a,span,div,p,h4,h5,h6,button');
    for (let i = 0; i < els.length && i < 2000; i++) {
      const el = els[i];
      if (el.childNodes.length !== 1 || el.firstChild.nodeType !== 3) continue;
      const t = el.textContent.trim();
      if (t.length < 2 || t.length > 45) continue;
      const s = S(el);
      const k = `${s.fontSize}|${s.fontWeight}|${s.letterSpacing}|${s.textTransform}`;
      if (!c[k]) c[k] = { n: 0, sample: t.slice(0, 38) };
      c[k].n++;
    }
    out.typeCensus = Object.entries(c).sort((a, b) => b[1].n - a[1].n).slice(0, 26);
  } catch (e) {}
  try {
    out.pills = [...document.querySelectorAll('a')]
      .filter((a) => parseFloat(S(a).borderRadius) >= 20)
      .slice(0, 12)
      .map((a) => {
        const s = S(a);
        const lab = a.querySelector('p,span') || a;
        const ls = S(lab);
        return { t: lab.textContent.trim().slice(0, 30), bg: s.backgroundColor, fs: ls.fontSize, fw: ls.fontWeight, ff: (ls.fontFamily || '').split(',')[0], pad: s.padding, h: s.height, rad: s.borderRadius };
      });
  } catch (e) {}
  try {
    const rr = [];
    document.querySelectorAll('div').forEach((el) => {
      if (rr.length >= 10) return;
      const s = S(el);
      const rad = parseFloat(s.borderRadius) || 0;
      if (rad >= 8 && el.offsetWidth > 170 && el.offsetHeight > 90) {
        rr.push({ n: (el.getAttribute('data-framer-name') || '').slice(0, 22), rad: s.borderRadius, bg: s.backgroundColor, bd: parseFloat(s.borderWidth) > 0 ? s.borderWidth + ' ' + s.borderColor : 'none', sh: (s.boxShadow || 'none').slice(0, 40) });
      }
    });
    out.cards = rr;
  } catch (e) {}
  try { let n = 0; document.querySelectorAll('div').forEach((el) => { const s = S(el); if (parseFloat(s.borderWidth) >= 1 && s.borderStyle !== 'none') n++; }); out.borderedDivs = n; } catch (e) {}
  try {
    const chain = [];
    let el = document.querySelector('h2');
    for (let i = 0; i < 5 && el; i++) { el = el.parentElement; if (!el) break; chain.push({ n: (el.getAttribute && el.getAttribute('data-framer-name')) || '', w: el.offsetWidth, mw: getComputedStyle(el).maxWidth }); }
    out.containerChain = chain;
  } catch (e) {}
  try { out.fonts = [...new Set([...document.fonts].map((f) => f.family + ' ' + f.weight))]; } catch (e) {}
  try {
    const imgs = [...document.querySelectorAll('img')];
    out.imgStats = {
      count: imgs.length,
      big: imgs.filter((i) => i.naturalWidth > 700).slice(0, 8).map((i) => ({ n: i.naturalWidth + 'x' + i.naturalHeight, src: (i.currentSrc || i.src).split('/').pop().slice(0, 55) })),
      small: imgs.filter((i) => i.naturalWidth <= 80 && i.naturalWidth > 4).length,
    };
  } catch (e) {}
  try {
    out.trustLogos = [...document.querySelectorAll('img')].filter((i) => i.naturalWidth <= 80 && i.naturalWidth > 4).slice(0, 16).map((i) => ({ src: (i.currentSrc || i.src).split('/').pop().slice(0, 45), alt: (i.alt || '').slice(0, 30) }));
  } catch (e) {}
  try { const ov = document.querySelector('[data-framer-name="Dark Overlay"]'); if (ov) out.overlay = { bgi: (S(ov).backgroundImage || '').slice(0, 140) }; } catch (e) {}
  try {
    const h1 = document.querySelector('h1');
    if (h1) out.h1 = { text: h1.textContent.trim().slice(0, 90), spans: [...h1.querySelectorAll('span')].slice(0, 14).map((sp) => { const s = S(sp); return { t: sp.textContent.trim().slice(0, 25), op: s.opacity, fil: (s.filter || '').slice(0, 40) }; }) };
  } catch (e) {}
  try { out.faq = [...document.querySelectorAll('[data-framer-name="Question"]')].slice(0, 10).map((el) => el.textContent.trim().slice(0, 70)); } catch (e) {}
  try { out.prices = [...document.querySelectorAll('h3')].map((h) => h.textContent.trim()).filter((t) => /\$/.test(t)).slice(0, 6); } catch (e) {}
  try { const f = document.querySelector('footer') || document.querySelector('[data-framer-name*="ooter"]'); if (f) out.footer = f.innerText.replace(/\n+/g, ' | ').slice(0, 400); } catch (e) {}
  try {
    const colors = {};
    document.querySelectorAll('*').forEach((el) => {
      const bg = S(el).backgroundColor;
      if (bg && bg !== 'rgba(0, 0, 0, 0)' && bg !== 'rgb(0, 0, 0)' && bg !== 'rgb(255, 255, 255)' && bg !== 'rgb(247, 247, 247)') colors[bg] = (colors[bg] || 0) + 1;
    });
    out.nonNeutralColors = Object.entries(colors).slice(0, 15);
  } catch (e) {}
  try { let hidden = 0; document.querySelectorAll('[data-framer-name]').forEach((el) => { if (S(el).opacity === '0') hidden++; }); out.hiddenAfterFinish = hidden; } catch (e) {}
  try { out.hscroll = [...document.querySelectorAll('*')].filter((el) => el.scrollWidth > el.clientWidth + 50 && el.clientWidth > 300).slice(0, 6).map((el) => ({ n: (el.getAttribute('data-framer-name') || '').slice(0, 30), sw: el.scrollWidth, cw: el.clientWidth })); } catch (e) {}
  return out;
}

// ---------------- driver ----------------

async function sampleAnimations(page, ms = 4500, every = 150) {
  const seen = new Map();
  const t0 = Date.now();
  while (Date.now() - t0 < ms) {
    try {
      const list = await page.evaluate(collectAnimations);
      const now = Date.now() - t0;
      for (const a of list) {
        const k = JSON.stringify([a.target, a.duration, a.delay, a.easing, a.props]);
        if (!seen.has(k)) seen.set(k, { ...a, firstSeenMs: now });
      }
    } catch (e) {}
    await sleep(every);
  }
  return [...seen.values()];
}

async function openPage(browser, width, height, dpr) {
  const context = await browser.createBrowserContext();
  const page = await context.newPage();
  await page.setViewport({ width, height, deviceScaleFactor: dpr });
  page.setDefaultNavigationTimeout(90000);
  page.setDefaultTimeout(60000);
  const errors = [];
  page.on('pageerror', (e) => { if (errors.length < 10) errors.push(String(e).slice(0, 200)); });
  for (let attempt = 1; attempt <= 2; attempt++) {
    try {
      await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 120000 });
      break;
    } catch (e) {
      console.log(`  goto attempt ${attempt} warning: ${String(e).slice(0, 100)}`);
      if (attempt === 1) await sleep(2000);
    }
  }
  await sleep(1500);
  const earlyAnims = await sampleAnimations(page, 4000, 150);
  return { context, page, errors, earlyAnims };
}

async function settleAndFinish(page) {
  const animsBefore = await page.evaluate(collectAnimations);
  const H = await page.evaluate(() => document.body.scrollHeight);
  const vh = (page.viewport() && page.viewport().height) || 900;
  for (let y = 0; y <= H; y += Math.floor(vh * 0.85)) {
    await page.evaluate((v) => window.scrollTo(0, v), y);
    await sleep(650);
  }
  await page.evaluate(() => window.scrollTo(0, 0));
  await sleep(800);
  const animsAfter = await page.evaluate(collectAnimations);
  const fin1 = await page.evaluate(finishAll);
  await sleep(700);
  const fin2 = await page.evaluate(finishAll);
  await sleep(400);
  return { anims: [...animsBefore, ...animsAfter], fin1, fin2 };
}

async function shoot(page, tag, foldDpr) {
  await page.screenshot({ path: path.join(outdir, `${name}-${tag}-fold.jpeg`), type: 'jpeg', quality: 90 });
  const vp = page.viewport();
  if (vp && vp.deviceScaleFactor !== 1) {
    await page.setViewport({ ...vp, deviceScaleFactor: 1 });
    await sleep(500);
    await page.evaluate(finishAll);
    await sleep(300);
  }
  await page.screenshot({ path: path.join(outdir, `${name}-${tag}-full.jpeg`), type: 'jpeg', quality: 88, fullPage: true });
}

// ---------------- main ----------------

const browser = await puppeteer.launch({
  executablePath: CHROME,
  headless: true,
  protocolTimeout: 180000,
  args: ['--no-sandbox', '--disable-dev-shm-usage', '--hide-scrollbars', '--force-color-profile=srgb'],
});

const summary = { url, name, startedAt: new Date().toISOString(), widths: {} };
try {
  const wantTags = process.argv.slice(5);
  const configs = [
    { tag: 'desktop1440', w: 1440, h: 900, dpr: 2 },
    { tag: 'tablet834', w: 834, h: 1112, dpr: 2 },
    { tag: 'mobile390', w: 390, h: 844, dpr: 3 },
  ].filter((c) => !wantTags.length || wantTags.includes(c.tag));

  for (const cfg of configs) {
   try {
    console.log(`[${cfg.tag}] loading...`);
    const { context, page, errors, earlyAnims } = await openPage(browser, cfg.w, cfg.h, cfg.dpr);
    console.log(`[${cfg.tag}] settling + finishing animations...`);
    const m = await settleAndFinish(page);
    summary.widths[cfg.tag] = { earlyAnims, anims: m.anims, fin1: m.fin1, fin2: m.fin2, errors };

    if (cfg.tag === 'desktop1440') {
      const probes = await page.evaluate(probeAll);
      const css = await page.evaluate(cssDump);
      const text = await page.evaluate(() => document.body.innerText);
      fs.writeFileSync(path.join(outdir, `${name}-styles.json`), JSON.stringify(probes, null, 2));
      fs.writeFileSync(path.join(outdir, `${name}-motion.json`), JSON.stringify({ earlyAnims, anims: m.anims, fin: [m.fin1, m.fin2], css }, null, 2));
      fs.writeFileSync(path.join(outdir, `${name}-text.txt`), text);
      console.log(`[${cfg.tag}] probes: sections=${probes.sections ? probes.sections.length : '?'} fonts=${probes.fonts ? probes.fonts.length : '?'} hiddenAfterFinish=${probes.hiddenAfterFinish}`);
    }

    await shoot(page, cfg.tag, cfg.dpr);
    console.log(`[${cfg.tag}] shots done`);
    await context.close();
   } catch (e) {
    console.error(`[${cfg.tag}] FAILED: ${String(e).slice(0, 180)}`);
    summary.widths[cfg.tag] = { ...(summary.widths[cfg.tag] || {}), failed: String(e).slice(0, 240) };
   }
  }
  summary.done = true;
} catch (e) {
  summary.done = false;
  summary.fatal = String(e).slice(0, 400);
  console.error('FATAL:', summary.fatal);
} finally {
  let prev = {};
  try { prev = JSON.parse(fs.readFileSync(path.join(outdir, `${name}-run.json`), 'utf8')); } catch (e) {}
  const merged = { ...prev, ...summary, widths: { ...(prev.widths || {}), ...(summary.widths || {}) } };
  fs.writeFileSync(path.join(outdir, `${name}-run.json`), JSON.stringify(merged, null, 2));
  await browser.close();
  console.log('capture complete:', outdir);
}

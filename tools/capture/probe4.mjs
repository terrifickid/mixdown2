#!/usr/bin/env node
// FlowSpace probe 4 — final text-style lock: hero sub, section subs, FAQ, testimonial, badge, heading roster, pill inners.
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
await sleep(3000);
await page.evaluate(() => { document.getAnimations().forEach((a) => { try { const t = a.effect && a.effect.getTiming ? a.effect.getTiming() : {}; if (t.iterations === Infinity || t.duration === Infinity) a.pause(); else { try { a.finish(); } catch (e) {} try { a.commitStyles && a.commitStyles(); } catch (e) {} } } catch (e) {} }); });

out.styles = await page.evaluate(() => {
  const S = (el) => getComputedStyle(el);
  const font = (el) => { const s = S(el); return { fs: s.fontSize, fw: s.fontWeight, lh: s.lineHeight, ls: s.letterSpacing, ff: s.fontFamily.split(',')[0], color: s.color }; };
  const leafByText = (txt, exact = true) => [...document.querySelectorAll('p,span,div,h1,h2,h3,h4,a')].find((el) => {
    const t = el.textContent.trim();
    return (exact ? t === txt : t.startsWith(txt)) && el.children.length === 0;
  });
  const leafStarts = (prefix) => [...document.querySelectorAll('p,span,div')].find((el) => el.textContent.trim().startsWith(prefix) && el.children.length <= 1 && el.textContent.trim().length < 220);
  const o = {};

  const hsub = leafStarts('A flexible coworking space');
  if (hsub) { o.heroSub = { ...font(hsub), t: hsub.textContent.trim().slice(0, 28) }; const par = hsub.closest('p,div'); if (par && par !== hsub) o.heroSubParent = font(par); }

  const introSub = leafStarts('Our coworking spaces are designed for comfort');
  if (introSub) o.introPara = font(introSub);
  const spaceSub = leafStarts('From flexible desks to fully private offices');
  if (spaceSub) o.sectionSub1 = font(spaceSub);
  const locSub = leafStarts('From the heart of the city to calmer corners');
  if (locSub) o.sectionSub2 = font(locSub);
  const planSub = leafStarts('Whether you’re dropping in for the day');
  if (planSub) o.sectionSub3 = font(planSub);

  const faqQ = leafByText('What are your opening hours?');
  if (faqQ) {
    o.faqQ = font(faqQ);
    let row = faqQ; for (let i = 0; i < 6 && row; i++) { if (row.offsetHeight > 45 && row.offsetHeight < 90) break; row = row.parentElement; }
    if (row) o.faqRow = { h: row.offsetHeight, bg: S(row).backgroundColor, bb: S(row).borderBottomWidth + ' ' + S(row).borderBottomColor, pad: S(row).padding };
  }
  const faqA = leafStarts('Absolutely. You can book a free tour');
  if (faqA) o.faqAnswer = { ...font(faqA), t: faqA.textContent.trim().slice(0, 30) };

  const quote = leafStarts('“I’ve tried cafés, libraries, you name it');
  const quote2 = quote || [...document.querySelectorAll('p,span,div')].find((el) => el.textContent.trim().startsWith('I’ve tried cafés') && el.children.length <= 1);
  if (quote2) o.testimonialQuote = { ...font(quote2), t: quote2.textContent.trim().slice(0, 30) };
  const name = leafByText('Liam R.');
  if (name) {
    o.testimonialName = font(name);
    let role = name.parentElement; for (let i = 0; i < 4 && role && !/Startup Founder/.test(role.textContent); i++) role = role.parentElement;
    const roleLeaf = [...(role ? role.querySelectorAll('p,span,div') : [])].find((el) => el.textContent.trim() === 'Startup Founder' && el.children.length === 0);
    if (roleLeaf) o.testimonialRole = font(roleLeaf);
    const rate = [...(role ? role.parentElement.parentElement.querySelectorAll('p,span,div') : [])].find((el) => /^[45](\.\d)?$/.test(el.textContent.trim()) && el.children.length === 0 && parseInt(S(el).fontSize) >= 14);
    if (rate) o.testimonialRating = { ...font(rate), t: rate.textContent.trim() };
  }

  const pop = leafByText('Popular');
  if (pop) {
    let pill = pop; for (let i = 0; i < 6 && pill; i++) { if (parseFloat(S(pill).borderRadius) >= 10 && pill.offsetHeight < 45 && pill.offsetHeight > 12) break; pill = pill.parentElement; }
    if (pill) o.popularBadge = { bg: S(pill).backgroundColor, rad: S(pill).borderRadius, pad: S(pill).padding, h: pill.offsetHeight, textColor: S(pop).color, fs: S(pop).fontSize, fw: S(pop).fontWeight };
  }

  o.h2roster = [...document.querySelectorAll('h2')].map((h) => ({ t: h.textContent.trim().slice(0, 40), ...font(h), y: Math.round(h.getBoundingClientRect().top + scrollY) }));

  const ctaInner = (a) => { const t = [...a.querySelectorAll('*')].find((el) => el.children.length === 0 && el.textContent.trim().length > 2); return t ? S(t).color : null; };
  const inner = {};
  [['heroCta', 'Find Your Desk'], ['bookTour', 'Book a tour'], ['dayPass', 'Get a day pass'], ['becomeMember', 'Become a member'], ['viewPill', 'View'], ['contactUs', 'Contact us']].forEach(([k, txt]) => {
    const a = [...document.querySelectorAll('a')].find((x) => x.textContent.trim().startsWith(txt));
    if (a) inner[k] = { bg: S(a).backgroundColor, txtColor: ctaInner(a), h: a.offsetHeight };
  });
  o.pillInners = inner;

  const navA = [...document.querySelectorAll('a')].find((x) => x.textContent.trim().startsWith('Find your desk') && x.getBoundingClientRect().top < 100);
  if (navA) o.navPillText = ctaInner(navA) || 'none-found';
  return o;
});

fs.writeFileSync(path.join(outdir, 'flowspace-probe4.json'), JSON.stringify(out, null, 2));
console.log(JSON.stringify({ ok: true, keys: Object.keys(out.styles || {}) }, null, 2));
await context.close();
await browser.close();

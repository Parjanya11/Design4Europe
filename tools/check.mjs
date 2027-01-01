// QA check. Run before every push, and in CI on every pull request.
//
//   npm run check                    run everything, exit 1 on any failure
//   npm run check:update-baseline    accept today's known accessibility issues
//
// Checks both pages (/ and /in-detail), at 360 / 390 / 768 / 1280 / 1600 px:
//   - no horizontal page scroll                    (brief: must hold at 360px)
//   - no text smaller than 11px                    (brief: site minimum)
//   - no failed requests, no console errors
//   - no axe-core accessibility violation that is not already in the
//     baseline. Known issues waiting on a design decision live in
//     axe-baseline.json; anything new fails the run.
// Also: /docs/* answers 404, a Pillar II map cell opens its quotes, and
// on phones the sign bar appears and hides where it should, and the menu
// opens, closes on Escape and is out of the tab order while closed.
// Full-page screenshots are written to tools/out/ for a visual pass.

import { chromium } from 'playwright';
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { startServer } from './serve.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.join(HERE, 'out');
const BASELINE = path.join(HERE, 'axe-baseline.json');
const WIDTHS = [360, 390, 768, 1280, 1600];
// Index ids carry no prefix, so the existing baseline entries still match.
const PAGES = [
  { path: '/', shot: 'page', axePrefix: '' },
  { path: '/in-detail', shot: 'in-detail', axePrefix: 'in-detail: ' },
];
const MIN_FONT_PX = 11;
const PORT = 8123;
const updateBaseline = process.argv.includes('--update-baseline');

mkdirSync(OUT, { recursive: true });
const axeSource = readFileSync(path.join(HERE, 'node_modules/axe-core/axe.min.js'), 'utf8');
const baseline = existsSync(BASELINE) ? new Set(JSON.parse(readFileSync(BASELINE, 'utf8'))) : new Set();

const server = await startServer(PORT);
const browser = await chromium.launch();
const failures = [];
const seenAxe = new Set();

// docs/ is working material: netlify.toml answers it with a 404.
{
  const res = await fetch(`http://localhost:${PORT}/docs/BRIEF.md`);
  if (res.status !== 404) failures.push(`/docs/BRIEF.md answered ${res.status}, expected 404`);
  console.log(`${res.status === 404 ? '✓' : '✗'} /docs/* is not served`);
}

for (const { path: pagePath, shot, axePrefix } of PAGES)
for (const width of WIDTHS) {
  const page = await browser.newPage({ viewport: { width, height: 900 } });
  const problems = [];
  page.on('console', (m) => { if (m.type() === 'error') problems.push(`console error: ${m.text()}`); });
  page.on('pageerror', (e) => problems.push(`script error: ${e.message}`));
  page.on('response', (r) => { if (r.status() >= 400) problems.push(`HTTP ${r.status()}: ${r.url()}`); });
  page.on('requestfailed', (r) => {
    // Google Fonts or other third parties would show here; the site should make none.
    problems.push(`request failed: ${r.url()}`);
  });

  await page.goto(`http://localhost:${PORT}${pagePath}`, { waitUntil: 'networkidle' });
  // Lazy images below the fold only load when scrolled to; scroll through once.
  await page.evaluate(async () => {
    for (let y = 0; y < document.body.scrollHeight; y += 700) { window.scrollTo(0, y); await new Promise((r) => setTimeout(r, 40)); }
    window.scrollTo(0, 0);
  });
  await page.waitForLoadState('networkidle');

  const layout = await page.evaluate((minPx) => {
    const doc = document.documentElement;
    const small = [...document.querySelectorAll('body *')]
      .filter((el) => el.childNodes.length && [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()))
      .filter((el) => { const cs = getComputedStyle(el); return cs.display !== 'none' && cs.visibility !== 'hidden' && parseFloat(cs.fontSize) < minPx && !el.closest('.u-sr'); })
      .map((el) => `${el.tagName.toLowerCase()}.${(el.className || '').toString().split(' ')[0]} @${getComputedStyle(el).fontSize}`);
    const thirdParty = performance.getEntriesByType('resource').map((e) => e.name).filter((u) => !u.startsWith(location.origin));
    return { scrollW: doc.scrollWidth, clientW: doc.clientWidth, small: [...new Set(small)], thirdParty };
  }, MIN_FONT_PX);

  if (layout.scrollW > layout.clientW + 1) problems.push(`horizontal scroll: page is ${layout.scrollW}px in a ${layout.clientW}px viewport`);
  if (layout.small.length) problems.push(`text under ${MIN_FONT_PX}px: ${layout.small.join(', ')}`);
  if (layout.thirdParty.length) problems.push(`third-party requests: ${[...new Set(layout.thirdParty)].join(', ')}`);

  // Phones: the sign bar shows once the hero is gone, hides at the form.
  if (pagePath === '/' && width < 900) {
    const bar = async () => page.evaluate(() => getComputedStyle(document.getElementById('signBar')).visibility);
    const wait = () => page.waitForTimeout(400);
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' })); await wait();
    const atTop = await bar();
    await page.evaluate(() => document.getElementById('case').scrollIntoView({ behavior: 'instant' })); await wait();
    const midPage = await bar();
    await page.evaluate(() => document.getElementById('sign').scrollIntoView({ behavior: 'instant' })); await wait();
    const atForm = await bar();
    await page.evaluate(() => window.scrollTo(0, 0));
    if (atTop !== 'hidden' || midPage !== 'visible' || atForm !== 'hidden') {
      problems.push(`sign bar: top ${atTop}, mid-page ${midPage}, at the form ${atForm}`);
    }
  }

  // Phones: the closed menu is out of the tab order; Escape closes it.
  if (pagePath === '/' && width < 760) {
    const menu = async () => page.evaluate(() => {
      const shown = getComputedStyle(document.getElementById('navLinks')).visibility === 'visible';
      return `${shown ? 'shown' : 'hidden'}, aria-expanded ${document.getElementById('navToggle').getAttribute('aria-expanded')}`;
    });
    const closed = await menu();
    await page.click('#navToggle'); await page.waitForTimeout(400);
    const open = await menu();
    await page.keyboard.press('Escape'); await page.waitForTimeout(400);
    const escaped = await menu();
    if (closed !== 'hidden, aria-expanded false' || open !== 'shown, aria-expanded true' || escaped !== closed) {
      problems.push(`menu: closed [${closed}], open [${open}], after Escape [${escaped}]`);
    }
  }

  // Both signatory lists are cut off, open in full, and close again.
  if (pagePath === '/') {
    const lists = await page.evaluate(async () => {
      const out = [];
      for (const [tab, id] of [['tabPeople', 'peopleCut'], ['tabOrgs', 'logoCut']]) {
        document.getElementById(tab).click();
        const cut = document.getElementById(id);
        const btn = cut.nextElementSibling;
        if (!btn || !btn.matches('.cut-more')) { out.push(`${id}: no See all button`); continue; }
        const hidden = () => cut.scrollHeight - cut.clientHeight;
        const before = hidden();
        btn.click();
        const open = hidden(), expanded = btn.getAttribute('aria-expanded');
        btn.click();
        const after = hidden();
        if (before < 50 || open > 1 || expanded !== 'true' || after !== before) {
          out.push(`${id}: hides ${before}px, then ${open}px when open (aria-expanded ${expanded}), then ${after}px`);
        }
      }
      window.scrollTo({ top: 0, behavior: 'instant' });
      return out;
    });
    problems.push(...lists);
  }

  // Organisations without a logo are listed as text, and the search covers
  // both, past the cut-off, whatever the accents, and resets.
  if (pagePath === '/') {
    const search = await page.evaluate(() => {
      const out = [];
      const expect = (what, ok) => { if (!ok) out.push(`organisations: ${what}`); };
      const field = document.getElementById('orgSearch');
      const type = (v) => { field.value = v; field.dispatchEvent(new Event('input')); };
      const shown = (sel) => [...document.querySelectorAll(sel)].filter((n) => !n.hidden).length;
      const button = document.querySelector('#panelOrgs .cut-more');
      const result = () => document.getElementById('orgResult').textContent;
      const logos = shown('#logoGrid > :not(#logoAsk)');
      expect('only the two fake ones without a logo should be listed as text', shown('#orgNames > *') === 2);
      expect('the line under the hero should give the same number as the tab', document.getElementById('signedLine').textContent.includes(`including ${document.getElementById('orgCount').textContent} organisations`));
      type('akademi');
      expect('"akademi" should find the text entry, with no See all button', shown('#orgNames > *') === 1 && shown('#logoGrid > :not(#logoAsk)') === 0 && button.hidden);
      type('delft university');
      expect('a logo should be found by the name it signed under', shown('#logoGrid > :not(#logoAsk)') === 1);
      type('zzzz');
      expect('no match should say so, and offer the logo invitation', /^No organisations found/.test(result()) && !!document.getElementById('logoAsk').offsetParent);
      type('');
      expect('clearing should restore the list', shown('#logoGrid > :not(#logoAsk)') === logos && !button.hidden && result() === '');
      return out;
    });
    problems.push(...search);
  }

  // The map: a cell opens the panel below its row, and only one is open.
  if (pagePath === '/in-detail') {
    const map = await page.evaluate(() => {
      const cell = document.getElementById('cell-comp-2');
      const other = document.getElementById('cell-neb');
      if (!cell || !other) return 'map cells missing';
      cell.click();
      const panel = document.getElementById(cell.getAttribute('aria-controls'));
      if (panel.hidden || cell.getAttribute('aria-expanded') !== 'true' || !panel.querySelector('blockquote')) return 'cell did not open its quotes';
      other.click();
      if (!panel.hidden || cell.getAttribute('aria-expanded') !== 'false') return 'opening a second cell left the first open';
      other.click();
      return document.querySelectorAll('.mp-panel:not([hidden])').length ? 'a panel stayed open after closing' : '';
    });
    if (map) problems.push(`map: ${map}`);
  }

  if (width === 360 || width === 1280) {
    // axe is injected as an inline script, which the site's own CSP rightly
    // forbids. Scan in a separate context allowed to bypass it, so the main
    // page above still runs under the real policy and reports violations.
    const axeContext = await browser.newContext({ viewport: { width, height: 900 }, bypassCSP: true });
    const axePage = await axeContext.newPage();
    await axePage.goto(`http://localhost:${PORT}${pagePath}`, { waitUntil: 'networkidle' });
    await axePage.addScriptTag({ content: axeSource });
    const res = await axePage.evaluate(async () => await window.axe.run(document, { resultTypes: ['violations'] }));
    await axeContext.close();
    for (const v of res.violations) for (const n of v.nodes) {
      const id = `${axePrefix}${v.id} | ${n.target.join(' ')}`;
      seenAxe.add(id);
      if (!baseline.has(id) && !updateBaseline) problems.push(`axe [${v.impact}] ${id}`);
    }
  }

  await page.screenshot({ path: path.join(OUT, `${shot}-${width}.png`), fullPage: true });
  await page.close();

  const unique = [...new Set(problems)];
  console.log(`${unique.length ? '✗' : '✓'} ${pagePath} ${width}px${unique.length ? '' : '  clean'}`);
  unique.forEach((p) => console.log(`    ${p}`));
  failures.push(...unique.map((p) => `${pagePath} ${width}px ${p}`));
}

await browser.close();
server.close();

if (updateBaseline) {
  writeFileSync(BASELINE, JSON.stringify([...seenAxe].sort(), null, 1) + '\n');
  console.log(`\nBaseline updated: ${seenAxe.size} known accessibility issue(s) recorded in axe-baseline.json`);
  process.exit(0);
}
const fixed = [...baseline].filter((id) => !seenAxe.has(id));
if (fixed.length) console.log(`\n${fixed.length} baseline issue(s) no longer occur. Run check:update-baseline to drop them.`);
console.log(failures.length ? `\nFAILED: ${failures.length} problem(s). Screenshots in tools/out/` : `\nAll checks passed. Screenshots in tools/out/`);
process.exit(failures.length ? 1 : 0);

// Renders tools/pdf/contributions.html to a PDF with the site's own styles
// and visuals (fp10.js). The HTML lives in tools/, which is never served,
// so it is handed to the browser under a temporary path on the local
// preview server. Usage: npm run pdf [-- out.pdf]
import { chromium } from 'playwright';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { startServer } from './serve.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const out = process.argv[2] || path.join(here, 'out', 'how-design-contributes-to-fp10.pdf');
const port = 8765;
const server = await startServer(port);
const html = await fs.readFile(path.join(here, 'pdf', 'contributions.html'), 'utf8');

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 794, height: 1123 } });
await page.route('**/__pdf.html', (r) => r.fulfill({ contentType: 'text/html', body: html }));
await page.goto(`http://localhost:${port}/__pdf.html`, { waitUntil: 'networkidle' });
await page.emulateMedia({ media: 'print' });
await fs.mkdir(path.dirname(out), { recursive: true });
await page.pdf({
  path: out, format: 'A4', printBackground: true, preferCSSPageSize: true,
  displayHeaderFooter: true, headerTemplate: '<span></span>',
  footerTemplate: '<div style="width:100%;font:8px Helvetica,Arial,sans-serif;color:#5a6890;padding:0 17mm;display:flex;justify-content:space-between"><span>How design contributes to FP10 &middot; design4europe.eu</span><span class="pageNumber"></span></div>',
});
await browser.close();
server.close?.();
console.log('PDF written to ' + out);
process.exit(0);

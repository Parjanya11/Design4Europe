// Apply corrections to signature records through admin-edit.
//
//   npm run records:edit -- out/edits.json             dry run, changes nothing
//   npm run records:edit -- out/edits.json --confirm   applies
//
// The edits file lives in tools/out/ (never committed: it holds names):
//   [ { "key": "...", "set": { "country": "Italy" }, "expect": { "country": "Italiy" },
//       "why": "Asked by email, 3 Dec" } ]
// `expect` holds the values the edit was written against. If the record no
// longer holds them, nothing at all is changed. `why` is for you; it is not sent.
//
// Set $env:EXPORT_TOKEN in this terminal first, as for spam:cleanup.

import { readFileSync } from 'node:fs';

class Stop extends Error {}
const fail = (msg) => {
  throw new Stop(msg);
};

async function main() {
  const args = process.argv.slice(2);
  const file = args.find((a) => !a.startsWith('--'));
  const confirm = args.includes('--confirm');
  const baseArg = args.find((a) => a.startsWith('--base='));
  const BASE = baseArg ? baseArg.slice('--base='.length) : 'https://design4europe.eu';

  if (!file) fail('Give the path to the edits file, e.g. npm run records:edit -- out/edits.json');
  const token = process.env.EXPORT_TOKEN;
  if (!token) fail("Set the token first, in this terminal: $env:EXPORT_TOKEN = '...'");

  let edits;
  try {
    edits = JSON.parse(readFileSync(file, 'utf8').replace(/^﻿/, ''));
  } catch (err) {
    fail(`Could not read ${file} as JSON (${err.message}).`);
  }
  if (!Array.isArray(edits) || edits.length === 0) fail('The edits file should be a list of edits.');
  if (edits.length > 50) fail('At most 50 edits per run.');
  const payload = edits.map(({ key, set, expect }) => ({ key, set, expect }));

  async function call(really) {
    const res = await fetch(`${BASE}/.netlify/functions/admin-edit`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${token}` },
      body: JSON.stringify(really ? { edits: payload, confirm: true } : { edits: payload }),
    });
    const body = await res.json().catch(() => ({}));
    if (res.status === 401) fail('The token was refused. Check $env:EXPORT_TOKEN.');
    if (!res.ok) fail(`admin-edit answered ${res.status}: ${body.error || JSON.stringify(body)}`);
    return body;
  }

  const show = (v) => JSON.stringify(v);
  const body = await call(confirm);
  console.log(`Target: ${BASE}\n`);
  for (const [i, e] of body.edits.entries()) {
    console.log(`${e.name}${edits[i].why ? `  (${edits[i].why})` : ''}`);
    for (const field of Object.keys(e.after)) console.log(`  ${field}: ${show(e.before[field])} -> ${show(e.after[field])}`);
  }
  console.log(
    confirm
      ? `\n✓ Applied ${body.edited} edit(s). The old values are kept in each record's editHistory.`
      : '\nDry run: nothing changed. Run again with --confirm to apply.',
  );
}

main().catch((err) => {
  console.error(`\n✗ ${err instanceof Stop ? err.message : err.stack}`);
  process.exitCode = 1;
});

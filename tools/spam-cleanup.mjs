// Delete the link-spam records from the live signature store.
//
//   npm run spam:cleanup -- out/export.json             dry run, deletes nothing
//   npm run spam:cleanup -- out/export.json --confirm   deletes
//
// 1. Save the JSON export (README runbook, with &format=json) as
//    tools/out/export.json. tools/out/ is never committed.
// 2. In the same terminal, set the token. It is read from the environment
//    so it never appears in a command line, a URL or this script's output:
//      $env:EXPORT_TOKEN = '...'
// 3. Run the dry run. It picks the records with the same rule the site
//    uses (netlify/lib/spam.js), asks admin-delete what each key holds
//    right now, and stops if any of them no longer looks like spam.
// 4. Run again with --confirm.
//
// admin-delete takes 50 keys per call, so this sends them in batches.
// Deleted keys (never names or emails) are written to tools/out/ as a log.

import { readFileSync, writeFileSync } from 'node:fs';
import { looksLikeSpam } from '../netlify/lib/spam.js';

const args = process.argv.slice(2);
const file = args.find((a) => !a.startsWith('--'));
const confirm = args.includes('--confirm');
const baseArg = args.find((a) => a.startsWith('--base='));
const BASE = baseArg ? baseArg.slice('--base='.length) : 'https://design4europe.eu';
const BATCH = 50;

// Calling process.exit() while fetch still holds a connection crashes Node
// on Windows, so every exit is a return from main() or a thrown Stop.
class Stop extends Error {}
const fail = (msg) => {
  throw new Stop(msg);
};

async function main() {
  if (!file) fail('Give the path to the JSON export, e.g. npm run spam:cleanup -- out/export.json');
  const token = process.env.EXPORT_TOKEN;
  if (!token) fail("Set the token first, in this terminal: $env:EXPORT_TOKEN = '...'");

  let exported;
  try {
    exported = JSON.parse(readFileSync(file, 'utf8').replace(/^﻿/, ''));
  } catch (err) {
    fail(`Could not read ${file} as JSON (${err.message}). Use the export with &format=json, not the CSV.`);
  }
  const records = exported?.signatures;
  if (!Array.isArray(records)) fail('That file has no "signatures" list. Is it the JSON export?');
  if (records.some((r) => !r.key)) fail('Some records have no "key". Export again; this export is too old.');

  const spam = records.filter(looksLikeSpam);
  const dates = spam.map((r) => r.submittedAt).sort();
  console.log(`${records.length} records in the export: ${spam.length} spam, ${records.length - spam.length} kept.`);
  if (spam.length === 0) {
    console.log('Nothing to delete.');
    return;
  }
  console.log(`Spam submitted between ${dates[0]} and ${dates.at(-1)}.`);
  console.log(`Target: ${BASE}\n`);

  async function call(keys, really) {
    const res = await fetch(`${BASE}/.netlify/functions/admin-delete`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${token}` },
      body: JSON.stringify(really ? { keys, confirm: true } : { keys }),
    });
    const body = await res.json().catch(() => ({}));
    if (res.status === 401) fail('The token was refused. Check $env:EXPORT_TOKEN.');
    if (!res.ok) fail(`admin-delete answered ${res.status}: ${JSON.stringify(body)}`);
    return body;
  }

  const batches = [];
  for (let i = 0; i < spam.length; i += BATCH) batches.push(spam.slice(i, i + BATCH).map((r) => r.key));

  // --- Dry run every batch first. Nothing is deleted unless all pass. ---
  let found = 0;
  let gone = 0;
  for (const [i, keys] of batches.entries()) {
    const body = await call(keys, false);
    for (const r of body.records) {
      if (!r.found) {
        gone++;
        continue;
      }
      // What the store holds now, not what the export said.
      if (!looksLikeSpam({ name: r.name, organisation: r.organisation })) {
        fail(`Key ${r.key} no longer looks like spam in the live store. Stopping; nothing deleted.`);
      }
      found++;
    }
    console.log(`  checked batch ${i + 1}/${batches.length}`);
  }
  console.log(`Dry run: ${found} spam records found in the live store${gone ? `, ${gone} already gone` : ''}.`);

  if (!confirm) {
    console.log('\nNothing deleted. Run again with --confirm to delete them.');
    return;
  }

  // --- Delete ---
  const deleted = [];
  for (const [i, keys] of batches.entries()) {
    const body = await call(keys, true);
    deleted.push(...body.keys);
    if (body.failed) console.error(`  batch ${i + 1}: ${body.failed} failed`, body.errors);
    console.log(`  deleted batch ${i + 1}/${batches.length}`);
  }
  const log = `out/spam-deleted-${new Date().toISOString().slice(0, 10)}.json`;
  writeFileSync(log, JSON.stringify({ deletedAt: new Date().toISOString(), base: BASE, keys: deleted }, null, 2));
  console.log(`\n✓ Deleted ${deleted.length} spam records. Keys logged to tools/${log}.`);
  console.log('The public list already hides them; this removes them from the store and the export.');
}

main().catch((err) => {
  console.error(`\n✗ ${err instanceof Stop ? err.message : err.stack}`);
  process.exitCode = 1;
});

// Delete repeat signatures: the same person signing the same way twice.
//
//   npm run duplicates:cleanup -- out/export.json             dry run, deletes nothing
//   npm run duplicates:cleanup -- out/export.json --confirm   deletes
//
// Same setup as spam-cleanup.mjs: save the JSON export as tools/out/export.json
// and set $env:EXPORT_TOKEN in this terminal first.
//
// Two records are a repeat only when all of these hold:
//   - the same email address (case and spaces ignored)
//   - both signed as an individual, or both for an institution
//   - the same organisation, allowing for punctuation, one being blank, or
//     one name containing the other ("BNO" and "BNO / Dutch Designers Association")
// The newest record of each repeat is kept: it is the person's latest word on
// their role, spelling and whether their name may be shown.
//
// Left alone on purpose:
//   - someone signing as themselves and again for their institution; the site
//     lists those in two places, so both count
//   - someone signing for two different institutions
//   - the same name with two email addresses; it may be two people
//
// The dry run checks every key against the live store, and stops if a record
// to delete has changed or the record to keep is gone, so a person can never
// lose every copy of their signature.

import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { looksLikeSpam } from '../netlify/lib/spam.js';

const INSTITUTION = 'On behalf of an institution';

const email = (r) => (r.email || '').trim().toLowerCase();
const org = (r) =>
  (r.organisation || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
const sameOrg = (a, b) => !a || !b || a === b || a.includes(b) || b.includes(a);

// Returns { repeats: [{ keep, remove: [] }], leftAlone: [{ records, reason }] }.
export function findDuplicates(records) {
  const real = records.filter((r) => r && r.approved !== 'removed' && !looksLikeSpam(r));
  const byEmail = new Map();
  for (const r of real) {
    if (!email(r)) continue;
    if (!byEmail.has(email(r))) byEmail.set(email(r), []);
    byEmail.get(email(r)).push(r);
  }

  const repeats = [];
  const leftAlone = [];
  for (const group of byEmail.values()) {
    if (group.length < 2) continue;
    // Split by how they signed, then gather records whose organisations match.
    const clusters = [];
    for (const r of group) {
      const inst = r.signingAs === INSTITUTION;
      const home = clusters.find((c) => c.inst === inst && c.records.every((o) => sameOrg(org(o), org(r))));
      if (home) home.records.push(r);
      else clusters.push({ inst, records: [r] });
    }
    for (const c of clusters) {
      if (c.records.length < 2) continue;
      const sorted = [...c.records].sort((a, b) => a.submittedAt.localeCompare(b.submittedAt));
      repeats.push({ keep: sorted.at(-1), remove: sorted.slice(0, -1) });
    }
    if (clusters.length > 1) {
      const mixed = new Set(clusters.map((c) => c.inst)).size > 1;
      leftAlone.push({
        records: group,
        reason: mixed ? 'signed as an individual and for an institution' : 'signed for different institutions',
      });
    }
  }
  return { repeats, leftAlone };
}

// --- Command line ----------------------------------------------------------

// Calling process.exit() while fetch still holds a connection crashes Node
// on Windows, so every exit is a return from main() or a thrown Stop.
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
  const BATCH = 50;

  if (!file) fail('Give the path to the JSON export, e.g. npm run duplicates:cleanup -- out/export.json');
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

  const { repeats, leftAlone } = findDuplicates(records);
  const removeCount = repeats.reduce((n, g) => n + g.remove.length, 0);

  console.log(`${repeats.length} people signed the same way more than once: ${removeCount} extra records.`);
  for (const g of repeats) {
    console.log(`  keep ${g.keep.name} (${g.keep.submittedAt.slice(0, 10)}), delete ${g.remove.length} older`);
  }
  if (leftAlone.length) {
    console.log(`\nLeft alone, both signatures count:`);
    for (const g of leftAlone) console.log(`  ${g.records.at(-1).name}: ${g.reason}`);
  }
  if (removeCount === 0) {
    console.log('\nNothing to delete.');
    return;
  }
  console.log(`\nTarget: ${BASE}\n`);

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
  const batchesOf = (keys) => {
    const out = [];
    for (let i = 0; i < keys.length; i += BATCH) out.push(keys.slice(i, i + BATCH));
    return out;
  };

  // --- Dry run: what the store holds now, not what the export said. ---
  const expected = new Map();
  for (const g of repeats) for (const r of [g.keep, ...g.remove]) expected.set(r.key, r);
  const live = new Map();
  for (const keys of batchesOf([...expected.keys()])) {
    for (const r of (await call(keys, false)).records) live.set(r.key, r);
  }

  const toDelete = [];
  let gone = 0;
  for (const g of repeats) {
    const kept = live.get(g.keep.key);
    if (!kept?.found) {
      fail(`The record to keep for ${g.keep.name} is no longer in the store. Export again; nothing deleted.`);
    }
    for (const r of g.remove) {
      const now = live.get(r.key);
      if (!now?.found) {
        gone++;
        continue;
      }
      if (email(now) !== email(r) || (now.name || '') !== (r.name || '')) {
        fail(`Key ${r.key} has changed since the export. Export again; nothing deleted.`);
      }
      toDelete.push(r.key);
    }
  }
  console.log(`Dry run: ${toDelete.length} repeat records found in the live store${gone ? `, ${gone} already gone` : ''}.`);

  if (!confirm) {
    console.log('\nNothing deleted. Run again with --confirm to delete them.');
    return;
  }
  if (toDelete.length === 0) return;

  // --- Delete ---
  const deleted = [];
  for (const [i, keys] of batchesOf(toDelete).entries()) {
    const body = await call(keys, true);
    deleted.push(...body.keys);
    if (body.failed) console.error(`  batch ${i + 1}: ${body.failed} failed`, body.errors);
  }
  const log = `out/duplicates-deleted-${new Date().toISOString().slice(0, 10)}.json`;
  writeFileSync(log, JSON.stringify({ deletedAt: new Date().toISOString(), base: BASE, keys: deleted }, null, 2));
  console.log(`\n✓ Deleted ${deleted.length} repeat records. Keys logged to tools/${log}.`);
  console.log('The public list and count catch up within about five minutes.');
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((err) => {
    console.error(`\n✗ ${err instanceof Stop ? err.message : err.stack}`);
    process.exitCode = 1;
  });
}

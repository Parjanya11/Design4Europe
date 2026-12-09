// =====================================================================
// Correct signature records: a misspelt country, a renamed organisation,
// a missing last name. Signatories ask for these by email.
//
// Built like admin-delete, so it is as hard to fire by accident:
//   - POST only, and requires the export token
//   - edits only explicitly named keys, at most 50 per call
//   - only the fields in EDITABLE; never email, dates or keys
//   - dry run unless { "confirm": true } is sent, showing before and after
//   - an edit can carry `expect`, the values it was written against; if
//     the record no longer holds them, the whole call is refused
//
// Every applied edit keeps the old values in the record's `editHistory`,
// so a mistake can be put back by hand.
//
//   { "edits": [ { "key": "...", "set": { "country": "Italy" },
//                  "expect": { "country": "Italiy" } } ],
//     "confirm": true }
// =====================================================================

import { signatureStore, indexStore } from '../lib/stores.js';
import { INDEX_KEY, slim } from '../lib/signature-index.js';

const MAX_PER_CALL = 50;
const MAX_LENGTH = 200;
const TEXT = ['name', 'role', 'organisation', 'country', 'category', 'signingAs'];
const FLAGS = ['namePublic', 'logoPermission'];
const EDITABLE = new Set([...TEXT, ...FLAGS]);

export default async (req, context) => {
  if (req.method !== 'POST') {
    return json({ ok: false, error: 'Method not allowed. This endpoint changes data, so it is POST only.' }, 405);
  }

  // --- Access control ---------------------------------------------------
  const expected = process.env.EXPORT_TOKEN;
  if (!expected) {
    return json({ ok: false, stage: 'config', reason: 'EXPORT_TOKEN is not set.' }, 500);
  }
  const header = req.headers.get('authorization') || '';
  const provided = header.replace(/^Bearer\s+/i, '');
  if (provided !== expected) {
    return json({ ok: false, reason: 'Token missing or incorrect.' }, 401);
  }

  // --- Payload ----------------------------------------------------------
  let body;
  try {
    body = await req.json();
  } catch {
    return json({ ok: false, error: 'Send JSON: { "edits": [{ "key": "...", "set": { ... } }] }' }, 400);
  }
  const edits = Array.isArray(body?.edits) ? body.edits : [];
  if (edits.length === 0) return json({ ok: false, error: 'No edits supplied.' }, 400);
  if (edits.length > MAX_PER_CALL) {
    return json({ ok: false, error: `Too many edits. Maximum ${MAX_PER_CALL} per call.` }, 400);
  }
  for (const [i, e] of edits.entries()) {
    const problem = checkEdit(e);
    if (problem) return json({ ok: false, error: `Edit ${i + 1}: ${problem}` }, 400);
  }

  // --- Read and check every record before changing any -----------------
  const store = signatureStore(context);
  const plan = [];
  for (const e of edits) {
    let record = null;
    try {
      record = await store.get(e.key, { type: 'json' });
    } catch {
      /* treated as missing */
    }
    if (!record) return json({ ok: false, error: `No record with key ${e.key}. Nothing changed.` }, 404);
    for (const [field, value] of Object.entries(e.expect || {})) {
      if ((record[field] ?? '') !== value) {
        return json(
          {
            ok: false,
            error: `Record ${e.key} has changed: ${field} is now ${JSON.stringify(record[field] ?? '')}. Nothing changed.`,
          },
          409,
        );
      }
    }
    const before = {};
    const after = {};
    for (const [field, value] of Object.entries(e.set)) {
      before[field] = record[field] ?? '';
      after[field] = typeof value === 'string' ? value.trim() : value;
    }
    plan.push({ key: e.key, record, before, after });
  }

  const summary = plan.map(({ key, record, before, after }) => ({ key, name: record.name, before, after }));
  if (body.confirm !== true) {
    return json({ ok: true, dryRun: true, edits: summary, next: 'Check these, then resend with "confirm": true.' });
  }

  // --- Apply ------------------------------------------------------------
  const at = new Date().toISOString();
  const updated = {};
  for (const { key, record, before, after } of plan) {
    const next = {
      ...record,
      ...after,
      editHistory: [...(Array.isArray(record.editHistory) ? record.editHistory : []), { at, before }],
    };
    await store.setJSON(key, next);
    updated[key] = next;
  }

  // The public list reads a cached index that is only rebuilt every few
  // hours, so patch the edited entries now. If this fails the edits stand;
  // the list catches up at the next rebuild.
  try {
    const index = indexStore(context);
    const cached = await index.get(INDEX_KEY, { type: 'json' });
    if (cached?.entries) {
      for (const [key, record] of Object.entries(updated)) {
        if (key in cached.entries) cached.entries[key] = slim(record);
      }
      await index.setJSON(INDEX_KEY, cached);
    }
  } catch (err) {
    console.error('Edits saved, but the public index was not updated:', err.message);
  }

  console.log(
    `Edited ${plan.length} signature record(s):`,
    plan.map((p) => `${p.key} (${Object.keys(p.after).join(', ')})`).join('; '),
  );
  return json({ ok: true, edited: plan.length, edits: summary });
};

function checkEdit(e) {
  if (!e || typeof e.key !== 'string' || !e.key) return 'needs a "key".';
  if (!e.set || typeof e.set !== 'object' || Object.keys(e.set).length === 0) return 'needs "set" with at least one field.';
  for (const [field, value] of Object.entries(e.set)) {
    if (!EDITABLE.has(field)) return `"${field}" cannot be edited. Editable: ${[...EDITABLE].join(', ')}.`;
    if (FLAGS.includes(field) && typeof value !== 'boolean') return `"${field}" must be true or false.`;
    if (TEXT.includes(field) && (typeof value !== 'string' || value.length > MAX_LENGTH)) {
      return `"${field}" must be text of at most ${MAX_LENGTH} characters.`;
    }
  }
  if (e.expect !== undefined && (typeof e.expect !== 'object' || e.expect === null)) return '"expect" must be an object.';
  return null;
}

function json(body, status = 200) {
  return new Response(JSON.stringify(body, null, 2), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
  });
}

// Offline tests for the Netlify Functions.
//
//   npm run test:functions        (from tools/)
//
// Bundles each function with @netlify/blobs swapped for an in-memory fake,
// then exercises it in production and preview contexts. No network, no
// real data, no email: SMTP points at a closed local port, so sends fail
// fast and are logged, exactly as a real SMTP outage would be.

import { build } from 'esbuild';
import { execSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '../..');
const OUT = path.join(HERE, '../out/test-bundle');
mkdirSync(OUT, { recursive: true });

async function bundle(name, source) {
  const outfile = path.join(OUT, `${name}.mjs`);
  await build({
    ...(source
      ? { stdin: { contents: source, resolveDir: path.join(ROOT, 'netlify/functions'), loader: 'js' } }
      : { entryPoints: [path.join(ROOT, `netlify/functions/${name}.js`)] }),
    bundle: true,
    platform: 'node',
    format: 'esm',
    outfile,
    logLevel: 'error',
    alias: { '@netlify/blobs': path.join(HERE, 'fake-blobs.js') },
    nodePaths: [path.join(ROOT, 'node_modules')],
  });
  return (await import(pathToFileURL(outfile).href)).default;
}

const fake = await import(pathToFileURL(path.join(HERE, 'fake-blobs.js')).href);
const prod = { deploy: { context: 'production' } };
const preview = { deploy: { context: 'deploy-preview' } };
const unknown = {};
process.env.EXPORT_TOKEN = 'test-token';
process.env.SMTP_HOST = '127.0.0.1';
process.env.SMTP_PORT = '9';
// The functions log every failed email; that is expected here, so mute it.
console.error = () => {};

// Cloudflare Turnstile is stood in for by a fake fetch for the whole run;
// nothing leaves the machine. `cloudflare.answer` sets its reply.
const cloudflare = { answer: { success: true }, sent: [] };
globalThis.fetch = async (url, init) => {
  cloudflare.sent.push({ url: String(url), body: new URLSearchParams(init.body) });
  if (cloudflare.answer === 'down') throw new Error('connect ECONNREFUSED');
  return new Response(JSON.stringify(cloudflare.answer));
};
// What the test widget on a preview sends.
const DUMMY = { 'cf-turnstile-response': 'XXXX.DUMMY.TOKEN.XXXX' };

const signon = await bundle('signon');
const signatories = await bundle('signatories');
const exporter = await bundle('export');
const editor = await bundle('admin-edit');
// The list endpoint as it was before the index, to prove the refactor changed
// nothing visible. Refactor guard only: when the list's output is meant to
// change (e.g. how institutional signatories are shown), delete this and the
// 'matches the previous implementation' test below.
const oldSource = execSync('git show 08b8f7b:netlify/functions/signatories.js', { cwd: ROOT }).toString();
const signatoriesBefore = await bundle('signatories-before', oldSource);

let passed = 0;
const test = async (name, fn) => {
  await fn();
  passed++;
  console.log(`  ✓ ${name}`);
};
const form = (fields) => {
  const fd = new FormData();
  for (const [k, v] of Object.entries(fields)) fd.append(k, v);
  return new Request('http://x/.netlify/functions/signon', { method: 'POST', body: fd });
};
const person = (i, extra = {}) => ({
  name: `Person ${i}`,
  role: 'Researcher',
  country: ['Netherlands', 'nederland', 'Germany'][i % 3],
  category: 'Design Research faculty',
  email: `p${i}@example.org`,
  signing_as: i % 4 === 0 ? 'On behalf of an institution' : 'An individual',
  organisation: i % 4 === 0 ? `Institute ${i % 7}` : i % 2 ? '' : `Uni ${i}`,
  name_visibility: i % 3 === 0 ? 'private' : 'public',
  ...extra,
});
const get = async (fn, ctx, url = 'http://x/') => {
  const r = await fn(new Request(url), ctx);
  return { status: r.status, headers: r.headers, body: await r.json() };
};
const store = (n) => [...(globalThis.__fakeStores.get(n) || new Map()).values()];

console.log('sign-on');
await test('production writes to the live store', async () => {
  const r = await signon(form(person(1)), prod);
  assert.equal(r.status, 200);
  assert.equal(store('signatures').length, 1);
});
await test('preview writes to its own store and sends no email', async () => {
  const r = await (await signon(form(person(2, DUMMY)), preview)).json();
  assert.deepEqual(r, { ok: true, preview: true });
  assert.equal(store('signatures').length, 1);
  assert.equal(store('signatures-preview').length, 1);
});
await test('an unknown context behaves as production', async () => {
  await signon(form(person(3)), unknown);
  assert.equal(store('signatures').length, 2);
});
await test('the honeypot stores nothing', async () => {
  await signon(form(person(4, { _gotcha: 'bot' })), prod);
  assert.equal(store('signatures').length, 2);
});

const SPAM = '@sofi_feed: Are you online? https://share.google/0fDJbJLeOg7v0Mq3i';
await test('link spam is answered 200 but stores nothing', async () => {
  const r = await signon(form(person(4, { name: SPAM, organisation: SPAM, country: SPAM })), prod);
  assert.deepEqual(await r.json(), { ok: true });
  assert.equal(store('signatures').length, 2);
});
await test('a handle alone, or a link in any text field, is refused', async () => {
  await signon(form(person(4, { name: 'Chat with @sofi_live' })), prod);
  await signon(form(person(4, { role: 'see http://spam.example' })), prod);
  assert.equal(store('signatures').length, 2);
});
await test('real names, emails and web addresses still sign', async () => {
  await signon(form(person(4, { name: "Dr. Anna-Louisa O'Neill", organisation: 'www.center-rog.si' })), prod);
  await signon(form(person(4, { organisation: 'University of Sussex/Malmö University' })), prod);
  assert.equal(store('signatures').length, 4);
  globalThis.__fakeStores.get('signatures').clear(); // keep the counts below unchanged
  await signon(form(person(1)), prod);
  await signon(form(person(3)), unknown);
});

console.log('turnstile');
{
  const { sent } = cloudflare;
  process.env.TURNSTILE_SECRET = 'live-secret';
  const count = () => store('signatures').length;
  const start = count();
  const withToken = (i, token) => form(person(i, token ? { 'cf-turnstile-response': token } : {}));

  await test('production refuses a sign-on with no token, and stores nothing', async () => {
    const r = await signon(withToken(10), prod);
    assert.equal(r.status, 400);
    assert.equal((await r.json()).turnstile, true);
    assert.equal(count(), start);
  });
  await test('production refuses a token Cloudflare rejects', async () => {
    cloudflare.answer = { success: false, 'error-codes': ['invalid-input-response'] };
    const r = await signon(withToken(11, 'forged'), prod);
    assert.equal(r.status, 400);
    assert.equal(count(), start);
  });
  await test('production accepts a token Cloudflare confirms, checked with the live secret', async () => {
    cloudflare.answer = { success: true };
    sent.length = 0;
    const r = await signon(withToken(12, 'good-token'), prod);
    assert.equal(r.status, 200);
    assert.equal(count(), start + 1);
    assert.equal(sent[0].url, 'https://challenges.cloudflare.com/turnstile/v0/siteverify');
    assert.equal(sent[0].body.get('secret'), 'live-secret');
    assert.equal(sent[0].body.get('response'), 'good-token');
  });
  await test('previews check with the published test secret, never the live one', async () => {
    sent.length = 0;
    await signon(withToken(13, 'XXXX.DUMMY.TOKEN.XXXX'), preview);
    assert.equal(sent[0].body.get('secret'), '1x0000000000000000000000000000000AA');
  });
  await test('if Cloudflare is unreachable, the signature still goes through', async () => {
    cloudflare.answer = 'down';
    const r = await signon(withToken(14, 'any'), prod);
    assert.equal(r.status, 200);
    assert.equal(count(), start + 2);
  });
  await test('without TURNSTILE_SECRET the check is skipped, not failed closed', async () => {
    delete process.env.TURNSTILE_SECRET;
    cloudflare.answer = { success: false };
    const r = await signon(withToken(15), prod);
    assert.equal(r.status, 200);
    assert.equal(count(), start + 3);
  });
  await test('link spam is still dropped silently, before Cloudflare is asked', async () => {
    process.env.TURNSTILE_SECRET = 'live-secret';
    sent.length = 0;
    const r = await signon(form(person(16, { name: SPAM, 'cf-turnstile-response': 'good-token' })), prod);
    assert.deepEqual(await r.json(), { ok: true });
    assert.equal(sent.length, 0);
    assert.equal(count(), start + 3);
  });

  // Put the store and environment back as the tests below expect them.
  const m = globalThis.__fakeStores.get('signatures');
  for (const [k, v] of [...m.entries()]) if (/^p1[2-5]@/.test(v.email)) m.delete(k);
  delete process.env.TURNSTILE_SECRET;
  cloudflare.answer = { success: true };
  globalThis.__fakeStores.get('signatures-preview').clear();
  await signon(form(person(2, DUMMY)), preview);
}

console.log('public list');
for (let i = 5; i < 848; i++) await signon(form(person(i)), prod); // 845 in total
await test('output matches the previous implementation, minus the internal field', async () => {
  const before = await get(signatoriesBefore, prod);
  const after = await get(signatories, prod);
  const strip = (b) => ({ ...b, signatories: b.signatories.map(({ institutional, ...r }) => r) });
  assert.deepEqual(after.body, strip(before.body));
  assert.ok(after.body.signatories.length > 400);
  assert.ok(after.body.signatories.every((r) => !('institutional' in r)));
});
await test('never returns an email address', async () => {
  const { body } = await get(signatories, prod);
  assert.ok(!JSON.stringify(body).includes('@'));
});
await test('a repeat request reads only the index: 1 read, not 845', async () => {
  fake.reads.count = 0;
  await get(signatories, prod);
  assert.equal(fake.reads.count, 1);
});
await test('a new signature is fetched on its own and appears', async () => {
  await signon(form(person(9001, { name: 'Brand New' })), prod);
  fake.reads.count = 0;
  const { body } = await get(signatories, prod);
  assert.equal(fake.reads.count, 2); // the index, plus the one new record
  assert.ok(body.signatories.some((r) => r.name === 'Brand New'));
});
await test('a deleted signature disappears', async () => {
  const m = globalThis.__fakeStores.get('signatures');
  const key = [...m.entries()].find(([, v]) => v.name === 'Brand New')[0];
  m.delete(key);
  const { body } = await get(signatories, prod);
  assert.ok(!body.signatories.some((r) => r.name === 'Brand New'));
});
await test('the index never holds an email address', async () => {
  assert.ok(!JSON.stringify(store('signatures-index')).includes('@example.org'));
});
await test('responses opt into the durable edge cache', async () => {
  const { headers } = await get(signatories, prod);
  assert.match(headers.get('netlify-cdn-cache-control'), /durable/);
});
await test('stored link spam is left out of the list and every count', async () => {
  const before = (await get(signatories, prod)).body;
  globalThis.__fakeStores.get('signatures').set('2026-12-01T00:00:00.000Z-spam0001', {
    name: SPAM, organisation: SPAM, country: SPAM, category: 'Design Research faculty',
    signingAs: 'An individual', namePublic: true, approved: false, email: 'victim@example.org',
  });
  const { body } = await get(signatories, prod);
  assert.ok(!JSON.stringify(body).includes('share.google'));
  for (const k of ['total', 'listed', 'unlisted', 'countries', 'organisations']) {
    assert.equal(body[k], before[k], k);
  }
  globalThis.__fakeStores.get('signatures').delete('2026-12-01T00:00:00.000Z-spam0001');
});
await test('a preview lists only preview signatures', async () => {
  const { body } = await get(signatories, preview);
  assert.equal(body.total, 1);
});

console.log('export');
await test('exports the live store with the right token', async () => {
  const r = await exporter(new Request('http://x/?token=test-token&format=json'), prod);
  assert.equal((await r.json()).count, 845);
});
await test('refuses a wrong token', async () => {
  const r = await exporter(new Request('http://x/?token=nope'), prod);
  assert.equal(r.status, 401);
});

console.log('admin edit');
const edit = async (body, token = 'test-token', ctx = prod) => {
  const r = await editor(
    new Request('http://x/', {
      method: 'POST',
      headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
      body: JSON.stringify(body),
    }),
    ctx,
  );
  return { status: r.status, body: await r.json() };
};
const liveStore = () => globalThis.__fakeStores.get('signatures');
const someKey = () =>
  [...liveStore().entries()].find(([, v]) => v.namePublic && v.signingAs === 'An individual')[0];
await test('refuses a wrong token and a GET', async () => {
  assert.equal((await edit({ edits: [{ key: someKey(), set: { country: 'Italy' } }] }, 'nope')).status, 401);
  assert.equal((await editor(new Request('http://x/'), prod)).status, 405);
});
await test('refuses fields that are not editable', async () => {
  const sets = [{ email: 'x@example.org' }, { submittedAt: 'now' }, { namePublic: 'yes' }, { name: 'x'.repeat(201) }];
  for (const set of sets) {
    assert.equal((await edit({ edits: [{ key: someKey(), set }], confirm: true })).status, 400);
  }
});
await test('a dry run shows before and after and changes nothing', async () => {
  const key = someKey();
  const was = structuredClone(liveStore().get(key));
  const { status, body } = await edit({ edits: [{ key, set: { country: 'Finland' } }] });
  assert.equal(status, 200);
  assert.equal(body.dryRun, true);
  assert.deepEqual(body.edits[0].before, { country: was.country });
  assert.deepEqual(body.edits[0].after, { country: 'Finland' });
  assert.deepEqual(liveStore().get(key), was);
});
await test('a changed record or an unknown key refuses the whole call', async () => {
  const key = someKey();
  const was = structuredClone(liveStore().get(key));
  const set = { country: 'Finland' };
  assert.equal((await edit({ edits: [{ key, set, expect: { country: 'Atlantis' } }], confirm: true })).status, 409);
  assert.equal((await edit({ edits: [{ key, set }, { key: 'nope', set }], confirm: true })).status, 404);
  assert.deepEqual(liveStore().get(key), was);
});
await test('a confirmed edit is saved, keeps the old value, and shows on the list at once', async () => {
  const key = someKey();
  const was = structuredClone(liveStore().get(key));
  await get(signatories, prod); // index up to date
  const { status } = await edit({
    edits: [{ key, set: { name: '  Edited Name ', country: 'Finland' }, expect: { name: was.name } }],
    confirm: true,
  });
  assert.equal(status, 200);
  const now = liveStore().get(key);
  assert.equal(now.name, 'Edited Name');
  assert.equal(now.email, was.email);
  assert.deepEqual(now.editHistory.at(-1).before, { name: was.name, country: was.country });
  fake.reads.count = 0;
  const { body } = await get(signatories, prod);
  assert.equal(fake.reads.count, 1); // the patched index, no rebuild
  assert.ok(body.signatories.some((r) => r.name === 'Edited Name' && r.country === 'Finland'));
  assert.ok(!JSON.stringify(store('signatures-index')).includes('@example.org'));
});
await test('a preview edits only the preview store', async () => {
  const r = await edit({ edits: [{ key: someKey(), set: { country: 'Finland' } }] }, 'test-token', preview);
  assert.equal(r.status, 404);
});

console.log(`\n${passed} passed`);

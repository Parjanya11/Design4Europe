// =====================================================================
// Cloudflare Turnstile: the check that a person, not a script, sent the
// sign-on form.
//
// The page loads Cloudflare's widget only once a visitor starts filling
// in the form (script.js), and sends its one-time token with the form as
// "cf-turnstile-response". This asks Cloudflare whether that token is
// genuine. Without it, a script can post straight to the sign-on endpoint.
//
// Keys:
//   - production: TURNSTILE_SECRET, a Netlify environment variable
//   - previews: Cloudflare's published test secret, which accepts the
//     test widget the page shows on any host other than design4europe.eu
//
// Deliberately lets a signature through in two cases, and logs both:
//   - TURNSTILE_SECRET is not set (so a deploy before the secret is
//     saved cannot lock everyone out)
//   - Cloudflare cannot be reached (a bot cannot cause that, and a real
//     signature turned away is lost for good)
// The link-spam rule (spam.js) and the honeypot still apply in both.
// =====================================================================

import { isPreview } from './stores.js';

const VERIFY_URL = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';
// Published by Cloudflare for testing; always passes. Not a secret.
const TEST_SECRET = '1x0000000000000000000000000000000AA';
const TIMEOUT_MS = 5000;

// Returns { ok: true } or { ok: false, reason }.
export async function verifyTurnstile(token, context) {
  const secret = isPreview(context) ? TEST_SECRET : process.env.TURNSTILE_SECRET;

  if (!secret) {
    console.error('TURNSTILE_SECRET is not set: sign-on is not checking for bots.');
    return { ok: true, skipped: 'no-secret' };
  }

  if (!token) return { ok: false, reason: 'missing' };

  let result;
  try {
    const res = await fetch(VERIFY_URL, {
      method: 'POST',
      body: new URLSearchParams({ secret, response: token }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    result = await res.json();
  } catch (err) {
    console.error('Turnstile could not be reached; letting this signature through:', err.message);
    return { ok: true, skipped: 'unreachable' };
  }

  if (result.success === true) return { ok: true };
  return { ok: false, reason: (result['error-codes'] || []).join(',') || 'rejected' };
}

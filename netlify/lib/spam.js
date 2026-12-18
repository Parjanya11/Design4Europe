// =====================================================================
// Link spam in the sign-on form.
//
// In December 2026 we found a bot had been submitting the form with a spam
// message in every text field, e.g.
//   "@sofi_feed: Are you online? https://share.google/..."
// The point is not our list: each submission made us send a "thank you
// for signing" email, quoting that text, to an address the bot chose.
// Our mailbox was delivering their links.
//
// A real name, role, organisation or country does not contain a full
// web link or a social-media handle, so either one marks the submission
// as spam.
// Used in two places:
//   - signon.js refuses such a submission before storing or emailing
//   - signatories.js leaves stored spam out of the public list and counts
// =====================================================================

// Fields a person types free text into. Email is excluded: it contains
// an "@" by definition.
const TEXT_FIELDS = ['name', 'role', 'organisation', 'country', 'category', 'category_other'];

// Not "www.": at least one real signatory gave their organisation as its
// web address ("www.center-rog.si"). Every spam entry so far has a full
// https:// link.
const LINK = /https?:\/\/|share\.google/i;
// "@" at the start of a word: a handle, not an email address (a@b.com).
const HANDLE = /(^|[\s(:])@[\w.]/;

export function looksLikeSpam(fields) {
  return TEXT_FIELDS.some((key) => {
    const value = fields?.[key];
    return typeof value === 'string' && (LINK.test(value) || HANDLE.test(value));
  });
}

# Design for Europe

The campaign site at **[design4europe.eu](https://design4europe.eu)**: an open letter asking the European Commission to give Design a structural role in FP10, with a sign-on form and a public list of signatories.

## How it fits together

| Part | Where | What it does |
|---|---|---|
| Page | `index.html`, `styles.css`, `script.js` | Static, no build step, no front-end dependencies. |
| FP10 visuals | `fp10.js` | Timeline, trilogue, structure map, theme cards and quotes. **All their content is the `FP10` object at the top of the file**; editing it needs no code. |
| Sign-on | `netlify/functions/signon.js` | Checks for bots (a honeypot, a link-spam rule, Cloudflare Turnstile), stores each signature in Netlify Blobs, then emails the signatory and the campaign mailbox. Storing comes first, so a mail outage never loses a signature. |
| Public list | `netlify/functions/signatories.js` | Names of people who chose to be listed. Never returns an email address. Served from a cached index (`netlify/lib/signature-index.js`). |
| Export | `netlify/functions/export.js` | The full list, including emails. Token-protected. |
| Delete | `netlify/functions/admin-delete.js` | Removes named records. Token-protected, dry run by default. |
| Edit | `netlify/functions/admin-edit.js` | Corrects named fields of named records. Token-protected, dry run by default, keeps the old values. |
| Tools | `tools/` | Local preview, checks, logo and share-image scripts. **Never deployed.** |

Hosting is Netlify, deploying `main` to production. Every pull request gets a preview link.

## Working on it

The repo lives at `C:\dev\design4europe`, **not** in OneDrive. Syncing a `.git` folder corrupts it.

```
cd tools
npm install                 # once
npm run serve               # site on http://localhost:8000, with fake signatories
npm run check               # screenshots + layout, accessibility, CSP checks
npm run test:functions      # the sign-on, list and export functions, offline
```

The local preview answers the functions with **fake data** from `tools/fixtures/`. It never touches the live signature store.

`npm run check` fails on horizontal scroll at any of 360/768/1280/1600px, text under 11px, failed requests, console errors, any third-party request, or a new accessibility issue. Screenshots go to `tools/out/`. Known issues waiting on a design decision are listed in `tools/axe-baseline.json`. After fixing some, run `npm run check:update-baseline` to drop them.

GitHub runs both checks on every pull request.

### Previews are safe to click

On a deploy preview, the form writes to a separate `signatures-preview` store and sends **no email**. Anyone can test it. The preview's signatory list shows only preview signatures. Export and delete do not work on previews, because `EXPORT_TOKEN` is set for production only.

## Runbook

### Export the signatory list

```
https://design4europe.eu/.netlify/functions/export?token=YOUR_EXPORT_TOKEN
```

Downloads a CSV. Add `&format=json` to read it in the browser; the `count` at the top is the total. The file contains email addresses: keep it off shared drives, and never paste the full link (it contains the token) into chat or email.

### Delete signatures (test data, or a GDPR erasure request)

1. Find the record's `key` in the JSON export.
2. Dry run, which shows whose records these are and deletes nothing:
   ```
   curl -X POST "https://design4europe.eu/.netlify/functions/admin-delete?token=YOUR_EXPORT_TOKEN" \
        -H "content-type: application/json" -d '{"keys":["KEY1","KEY2"]}'
   ```
3. If they're right, repeat with `"confirm": true` in the body.

The public list catches up within about five minutes.

### Correct a signature (a typo, a renamed organisation)

1. Write the edits as a list in `tools/out/edits.json` (never committed: it holds names). Take each `key` from the JSON export, and put what the record says now under `expect`, so nothing changes if it has changed since:
   ```json
   [{ "key": "KEY", "set": { "country": "Italy" }, "expect": { "country": "Italiy" }, "why": "Asked by email" }]
   ```
   Editable: `name`, `role`, `organisation`, `country`, `category`, `signingAs`, `namePublic`, `logoPermission`. Never the email.
2. In `tools/`, with `$env:EXPORT_TOKEN` set: `npm run records:edit -- out/edits.json` shows each change and changes nothing.
3. `npm run records:edit -- out/edits.json --confirm` applies them. The public list shows them within about five minutes. Each record keeps its old values in `editHistory`.

### Delete link spam

Sign-on refuses submissions with a web link or an `@handle` in a name field, and the public list hides any that got in before (`netlify/lib/spam.js`). To remove them from the store as well:

1. Save the JSON export as `tools/out/export.json`.
2. In `tools/`, set the token for this terminal only: `$env:EXPORT_TOKEN = '...'`
3. `npm run spam:cleanup -- out/export.json` is a dry run. It checks every key against the live store and deletes nothing.
4. `npm run spam:cleanup -- out/export.json --confirm` deletes. The deleted keys are logged in `tools/out/`.

### Delete repeat signatures

Some people signed twice the same way. `npm run duplicates:cleanup -- out/export.json` finds them (same email, same way of signing, same organisation) and keeps each person's newest record. Set up and run it exactly like the spam cleanup above: dry run first, then `--confirm`.

It leaves alone anyone who signed as themselves and again for their institution, or for two different institutions, since those are listed separately and both count. It also leaves alone the same name with two email addresses. Delete any of those by hand only once Hilbrand and Jeroen confirm it.

### Rotate the export token

`EXPORT_TOKEN` is a Netlify secret: once saved, **it cannot be read back**. Store it in a password manager first.

1. Generate one: `-join ((48..57) + (65..90) + (97..122) | Get-Random -Count 40 | % {[char]$_})` in PowerShell.
2. Netlify, then Site configuration, then Environment variables, then `EXPORT_TOKEN`. Choose **Options**, then **Edit**, and replace the **Production** value.
3. **Redeploy** (Deploys, then Trigger deploy). Functions only see new values after a deploy.

### Add a signatory logo

1. Drop the file you were sent into `assets/new logos/`. It's a local inbox and isn't committed. Logos can also arrive through `logo-inbox/`, where people without the tools (Leon) upload them in the GitHub website; see `logo-inbox/README.md`. Process those on the uploader's pull request branch and `git rm` the inbox file there, so the inbox stays empty.
2. Look for a cleaner official file, ideally an SVG: view the source of the organisation's site and search for "logo", or try Wikimedia Commons. Only use it if it's the same design as the one you were sent.
3. Add an entry to `tools/logo-sources.json`: `url` for a web file, or `supplied` with the inbox filename if there's no web version. The `note` field records why.
4. In `tools/`, run `npm run logos:fetch -- SLUG`, then `npm run logos`. The first downloads the file or trims the supplied one into `assets/source/logos/`. It refuses SVGs with scripts or external references and rejects logos that render blank on white. It also writes a review sheet to `tools/out/logo-sheet.png`. Check that sheet before going on. The second writes the resized WebP to `assets/logos/`.
5. Paste the line that `logos:fetch` prints into the **Organisations grid** (`#logoGrid`) in `index.html`. Order doesn't matter: `script.js` sorts the grid by name, and the count follows. The "Want to see your logo here?" tile (`#logoAsk`) always stays last and is not counted.
   ```html
   <div class="logo-tile"><img src="assets/logos/NAME.webp" alt="Organisation name" loading="lazy" /></div>
   ```

Organisations on the public list **without a logo** are listed as text under the grid, automatically. When you add a logo for one, and it signed under a different name than the `alt` text, put that name in `data-signed="..."` on the image (several names: separate them with `; `). Otherwise it stays in the text list too. Repeats, and sign-ups still to be confirmed, are kept out of the text list and the organisation count by two short lists in `script.js` (`ORG_REPEATS`, `ORG_TO_CONFIRM`).

The **banner under the hero** has three rows: the core backers Hilbrand named, other universities, and a selection of about 20 companies and other organisations. Each logo is written once: in the banner or in the grid, never both. The script copies the banner's logos into the grid. To move one up, cut its tile from the grid and add it to the banner as `<div class="logo-chip"><img src="..." alt="..." /></div>`, with `logo-chip wide` for long wordmarks.

### Change where the signatory lists are cut off

Both lists fade out with a "See all" button. The heights are in `styles.css`: `--rows` under `.cut-logos` (rows of logos) and `max-height` under `.cut-people`, each with a phone value below it.

### Update FP10 content

Edit the `FP10` object at the top of `fp10.js`: dates, window names, quotes, themes. Timeline status (past / now / next) is worked out from today's date. Euro figures are deliberately `null` until the budget numbers are confirmed.

### Update the share image

Edit `tools/social/card.html`, then run `npm run social` in `tools/`. That writes `assets/social-preview.png`. LinkedIn caches previews, so use its Post Inspector to refresh one.

## Environment variables (Netlify, production)

| Name | Used for |
|---|---|
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS` | Sending confirmation and notification emails |
| `NOTIFY_TO` | The campaign mailbox that receives notifications and replies |
| `EXPORT_TOKEN` | Export and delete |
| `TURNSTILE_SECRET` | The secret half of the Cloudflare Turnstile key. The public site key is `TURNSTILE_SITEKEY` in `script.js`. |

No secrets live in this repo.

## Security and privacy

- A Content Security Policy in `netlify.toml` allows only this domain, plus Cloudflare Turnstile for the bot check on the form. Fonts are self-hosted. Turnstile loads only once a visitor starts filling in the form, so reading the page sends nothing to a third party. The local preview applies the same headers, so `npm run check` catches anything the policy would block.
- Netlify publishes the repo root, so `netlify.toml` answers the docs, `tools/`, `parked/`, `netlify/`, `logo-inbox/` and `assets/source/` with a 404. Add any new non-site file or folder to that list.
- Names typed by the public are inserted as text, never as HTML. Email content is escaped.
- People who chose to stay private are counted in the totals but never named.

## Branches

`main` is production. Work happens on short-lived branches, reviewed through the preview, then merged. Old branches were archived as tags (`archive/pdf`, `archive/table`) before deletion.

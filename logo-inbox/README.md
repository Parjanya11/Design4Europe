# Logo inbox

Upload signatory logos here. Nothing in this folder appears on the site by
itself: Parjanya checks each logo, prepares it and adds it to the page.

## Adding logos (about two minutes, all in the browser)

1. **Check the organisation may be shown.** Only add a logo if the
   organisation signed the letter and agreed to its logo being used.
2. **Get the best file you can.** In order of preference: an SVG, then a
   large PNG (at least 500 px wide), then a JPG. It must be the dark or
   full-colour version. A white logo disappears on the site's white chips.
3. **Name the file after the organisation**, for example
   `Danish Design Center.svg`. This name is how we tell logos apart.
4. **Upload it.** On this page, click **Add file** (top right), then
   **Upload files**. Drag in one or more logos.
5. **Describe it.** Under "Commit changes", write one line, for example
   `Add logos: Danish Design Center, EKIP`. GitHub will offer to
   **create a new branch and start a pull request**. Keep that selected,
   then click **Propose changes**, then **Create pull request**.
6. **Add details in the pull request**, one line per logo:
   - the organisation's full name as it should read on the site,
   - **institution** (university, school, council, association) or
     **studio / company**,
   - where the file came from (sent by them, their website, etc.).

That's it. You'll get an email when it's live. You can't break the site
from here: every upload waits for review before anything is published.

## Don't

- Don't upload anything other than logos to this folder.
- Don't edit other files in the repository.
- Don't upload a logo for an organisation that hasn't agreed to it.

## For whoever processes the inbox

See "Add a signatory logo" in the main `README.md`. In short: add a
`supplied` entry in `tools/logo-sources.json` with the inbox filename, run
`npm run logos:fetch -- SLUG` and `npm run logos` in `tools/`, check the
sheet, paste the chip into `index.html`, then `git rm` the inbox file in
the same pull request. The processed copy lives in `assets/source/logos/`.

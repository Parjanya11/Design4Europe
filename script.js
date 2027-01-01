// =================================================================
//  Design for Europe (FP10) — small, dependency-free interactions.
// =================================================================

// --- Mobile nav toggle ---------------------------------------------------
const navToggle = document.getElementById('navToggle');
const navLinks = document.getElementById('navLinks');

const setNav = (open) => {
  navLinks.classList.toggle('open', open);
  navToggle.setAttribute('aria-expanded', String(open));
  navToggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
};
navToggle.addEventListener('click', () => setNav(!navLinks.classList.contains('open')));
// Escape closes the open menu and hands focus back to its button.
document.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape' || !navLinks.classList.contains('open')) return;
  setNav(false);
  navToggle.focus();
});
navLinks.querySelectorAll('a').forEach((link) => {
  link.addEventListener('click', () => setNav(false));
});

// --- Long lists, cut off --------------------------------------------------
// A list taller than its .cut wrapper fades out at the bottom, with a button
// under it that opens the rest. The heights are in styles.css. Once open, the
// button sticks to the bottom of the screen, so a reader part-way down 700
// names can always close the list again. Returns a function that fits the cut
// to new content: a list short enough to show whole gets no fade or button.
function addCutoff(cut, label) {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'cut-more';
  btn.setAttribute('aria-controls', cut.id);
  const set = (open) => {
    cut.classList.toggle('is-open', open);
    btn.textContent = open ? 'Show fewer' : label;
    btn.setAttribute('aria-expanded', String(open));
  };
  btn.addEventListener('click', () => {
    const open = !cut.classList.contains('is-open');
    set(open);
    // Closing removes thousands of pixels above the reader: bring them back
    // to the list instead of leaving them wherever the page lands.
    if (!open) cut.closest('.signatories').scrollIntoView({ behavior: 'instant' });
  });
  // The browser's own find scrolls inside the cut list; open it then.
  cut.addEventListener('scroll', () => {
    if (!cut.scrollTop || cut.classList.contains('is-open')) return;
    cut.scrollTop = 0;
    set(true);
  });
  cut.classList.add('is-cut');
  set(false);
  cut.after(btn);
  return (newLabel) => {
    label = newLabel;
    set(false);
    cut.classList.remove('is-short');
    const short = cut.scrollHeight - cut.clientHeight <= 1;
    cut.classList.toggle('is-short', short);
    btn.hidden = short;
  };
}

// --- Organisations tab ----------------------------------------------------
// Each logo is written once in index.html: in the banner under the hero, or
// in this grid. Copy the banner's into the grid and sort by name. Done before
// the marquee setup below, which clones the banner chips.
const logoGrid = document.getElementById('logoGrid');
const orgNames = document.getElementById('orgNames');
const orgSearch = document.getElementById('orgSearch');
const byName = (a, b) => a.replace(/^the /i, '').localeCompare(b.replace(/^the /i, ''), 'en', { sensitivity: 'base' });

for (const img of document.querySelectorAll('.logo-banner .logo-chip img')) {
  const tile = document.createElement('div');
  tile.className = 'logo-tile';
  const copy = img.cloneNode(false);
  // Far down the page: no need to fetch until the reader gets there.
  copy.loading = 'lazy';
  tile.appendChild(copy);
  logoGrid.appendChild(tile);
}
const logoAsk = document.getElementById('logoAsk');
const logoTiles = [...logoGrid.children].filter((tile) => tile !== logoAsk)
  .sort((a, b) => byName(a.firstElementChild.alt, b.firstElementChild.alt));
logoGrid.append(...logoTiles, logoAsk);

// Organisations without a logo, from the public signatory list, as text.
// Compared on letters and digits only, so case, accents and punctuation do
// not make one organisation look like two.
const plain = (text) => searchable(text).replace(/[^\p{L}\p{N}]/gu, '');
// Signed twice under different names and no logo to hang them on: these are
// left out in favour of their other entry.
const ORG_REPEATS = [
  'Department of Design, Linnaeus University',
  'Norwich University of the Arts, Norwich, UK',
  'SUPSI design Institute',
];
// Neither named nor counted until the sign-up is confirmed. Spelled as on
// the public list.
const ORG_TO_CONFIRM = [
  'Booniq Designers',
  'Creatvise Systems',
  'Escuela de Arte Cruz Novilll',
  'Inholland University of Applied Sciences',
  'Naturabit',
  'NTNU',
  'Symbiotic Design',
  'University of Applied Sciences Trier/Germany',
  'University of Aveiro',
];

// The organisations to list as text: on the public list, without a logo.
function organisationNames(list) {
  const seen = new Set([...ORG_REPEATS, ...ORG_TO_CONFIRM].map(plain));
  for (const { firstElementChild: img } of logoTiles) {
    for (const name of [img.alt, ...(img.dataset.signed || '').split('; ')]) seen.add(plain(name));
  }
  const names = [];
  for (const { name } of list) {
    if (!plain(name) || seen.has(plain(name))) continue;
    seen.add(plain(name));
    names.push(name.replace(/[\s,]+$/, ''));
  }
  return names.sort(byName);
}

function addOrganisationNames(list) {
  const names = organisationNames(list);
  for (const name of names) {
    const li = document.createElement('li');
    li.textContent = name;
    orgNames.appendChild(li);
  }
  document.getElementById('orgCount').textContent = logoTiles.length + names.length;
  searchOrganisations();
}

// The search covers logos and names alike, and what the cut-off hides.
// "Umea" finds "Umeå"; a logo is also found by the names it signed under.
function searchable(text) {
  const letters = { ø: 'o', ł: 'l', đ: 'd', ß: 'ss', æ: 'ae', œ: 'oe', ı: 'i' };
  return text.toLowerCase().normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[øłđßæœı]/g, (c) => letters[c]);
}

const fitOrganisations = addCutoff(document.getElementById('logoCut'), '');

function searchOrganisations() {
  const query = orgSearch.value.trim();
  const words = searchable(query).split(/\s+/).filter(Boolean);
  const filter = (nodes, textOf) => {
    let found = 0;
    for (const node of nodes) {
      const text = searchable(textOf(node));
      node.hidden = !words.every((w) => text.includes(w));
      if (!node.hidden) found++;
    }
    return found;
  };
  const logos = filter(logoTiles, ({ firstElementChild: img }) => img.alt + ' ' + (img.dataset.signed || ''));
  const names = filter(orgNames.children, (li) => li.textContent);
  document.getElementById('orgMore').hidden = !names;
  // Only text found: drop the logo invitation too, so the answer comes first.
  logoGrid.hidden = !logos && names > 0;

  const total = logos + names;
  const count = total + (total === 1 ? ' organisation' : ' organisations');
  document.getElementById('orgResult').textContent = !query ? ''
    : (total ? count : 'No organisations') + ' found for \u201c' + query + '\u201d';
  fitOrganisations('See all ' + count);
}
orgSearch.addEventListener('input', searchOrganisations);
orgSearch.hidden = false;
document.getElementById('orgCount').textContent = logoTiles.length;
searchOrganisations();

// --- Signatory tabs -------------------------------------------------------
// WAI-ARIA tabs: click or arrow keys switch, only the selected tab is in the
// tab order, and the hidden panel is out of the accessibility tree.
const sigTabs = [...document.querySelectorAll('.sig-tab')];
const selectTab = (tab, focus) => {
  for (const t of sigTabs) {
    const selected = t === tab;
    t.setAttribute('aria-selected', String(selected));
    t.tabIndex = selected ? 0 : -1;
    document.getElementById(t.getAttribute('aria-controls')).hidden = !selected;
  }
  if (focus) tab.focus();
};
sigTabs.forEach((tab, i) => {
  tab.addEventListener('click', () => selectTab(tab, false));
  tab.addEventListener('keydown', (e) => {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (step) {
      e.preventDefault();
      selectTab(sigTabs[(i + step + sigTabs.length) % sigTabs.length], true);
    } else if (e.key === 'Home' || e.key === 'End') {
      e.preventDefault();
      selectTab(sigTabs[e.key === 'Home' ? 0 : sigTabs.length - 1], true);
    }
  });
});

// --- Seamless logo marquee ----------------------------------------------
// Duplicate each row so the -50% keyframe loops without a visible jump. A
// short row is first repeated until it is wider than any likely screen, or
// the loop would show a gap at its end.
// Clones are marked aria-hidden: they exist only to make the loop seamless,
// and without this a screen reader would announce every logo twice per row.
// Duration follows the row's length, so every row moves at the same speed
// however many logos it holds.
const MARQUEE_PX_PER_SECOND = 60;
const MARQUEE_MIN_LOOP_PX = 3900;
document.querySelectorAll('.marquee-track').forEach((track) => {
  const chips = [...track.children];
  const repeats = 2 * Math.ceil(MARQUEE_MIN_LOOP_PX / track.scrollWidth);
  for (let i = 1; i < repeats; i++) {
    chips.forEach((chip) => {
      const clone = chip.cloneNode(true);
      clone.setAttribute('aria-hidden', 'true');
      track.appendChild(clone);
    });
  }
  const loopWidth = track.scrollWidth / 2;
  track.style.animationDuration = (loopWidth / MARQUEE_PX_PER_SECOND).toFixed(1) + 's';
});

// Moving content needs a way to stop it that works without a mouse
// (WCAG 2.2.2). styles.css hides the button when motion is reduced.
const marqueePause = document.getElementById('marqueePause');
marqueePause.hidden = false;
marqueePause.addEventListener('click', () => {
  const paused = marqueePause.parentElement.classList.toggle('is-paused');
  marqueePause.textContent = paused ? 'Play logos' : 'Pause logos';
});

// --- Category "Other" free-text field -----------------------------------
// Visible and required only while "Other" is selected. Disabled otherwise,
// so browsers skip its validation and leave it out of the submission.
const categorySelect = document.getElementById('categorySelect');
const categoryOtherLabel = document.getElementById('categoryOtherLabel');
const categoryOtherInput = document.getElementById('categoryOtherInput');

categorySelect.addEventListener('change', () => {
  const isOther = categorySelect.value === 'Other';
  categoryOtherLabel.classList.toggle('hidden', !isOther);
  categoryOtherInput.disabled = !isOther;
  categoryOtherInput.required = isOther;
  if (isOther) categoryOtherInput.focus();
});

// --- Signing as: individual or institution -------------------------------
// An individual may genuinely have no institution, so forcing one only
// produces junk data. The logo question is institutional by nature, so it
// is hidden entirely for individuals rather than asked pointlessly.
const signingAs = document.getElementById('signingAs');
const organisationLabel = document.getElementById('organisationLabel');
const organisationInput = document.getElementById('organisationInput');
const logoPermissionBlock = document.getElementById('logoPermissionBlock');
const logoPermissionInput = document.getElementById('logoPermissionInput');

signingAs.addEventListener('change', () => {
  const isInstitution = signingAs.value === 'On behalf of an institution';

  organisationLabel.textContent = isInstitution ? 'Organisation' : 'Affiliation (optional)';
  organisationInput.required = isInstitution;
  organisationInput.placeholder = isInstitution
    ? 'University / company name'
    : 'University or company, if any';

  logoPermissionBlock.classList.toggle('hidden', !isInstitution);
  // Unchecked when hidden, so a hidden field can never submit a stale yes.
  if (!isInstitution) logoPermissionInput.checked = false;
});

// --- Sign-on form -------------------------------------------------------
// Posts to our own Netlify Function, which stores the signature and sends
// both the confirmation and the notification email.
// Success: hide the form, reveal the thank-you panel.
// Failure: show an inline error and keep everything the visitor typed.
const SIGNON_ENDPOINT = '/.netlify/functions/signon';
const form = document.getElementById('signonForm');
const thanks = document.getElementById('signThanks');
const errorMsg = document.getElementById('signError');
const signSub = document.getElementById('signSub');

// --- Bot check (Cloudflare Turnstile) -------------------------------------
// Loaded only once a visitor starts on the form, so someone who only reads
// the page never contacts Cloudflare. Invisible unless Cloudflare is unsure,
// then a checkbox appears above the button. Its one-time token goes with
// the form; netlify/lib/turnstile.js checks it.
//
// The site key is public by design. Any other host (deploy previews,
// localhost) gets Cloudflare's test key, which always passes, so previews
// stay testable. To switch the check off, empty TURNSTILE_SITEKEY *and* remove
// TURNSTILE_SECRET in Netlify: a secret without a site key refuses everyone.
const TURNSTILE_SITEKEY = '0x4AAAAAAGl8ao4kBHYpX9Mv';
const TURNSTILE_TEST_SITEKEY = '1x00000000000000000000AA';
const isLiveHost = /(^|\.)design4europe\.eu$/.test(location.hostname);
const turnstileKey = isLiveHost ? TURNSTILE_SITEKEY : TURNSTILE_TEST_SITEKEY;
const turnstileBox = document.getElementById('turnstileBox');

let turnstileToken = null;
let turnstileWidget = null;
let turnstileWaiters = [];
let turnstileRequested = false;

function setTurnstileToken(token) {
  turnstileToken = token;
  if (token) {
    turnstileWaiters.forEach((resolve) => resolve(token));
    turnstileWaiters = [];
  }
}

// The full-size checkbox needs 300px of room inside the form's padding;
// anything narrower gets the compact square.
function turnstileSize() {
  const cs = getComputedStyle(form);
  const room = form.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
  return room < 300 ? 'compact' : 'flexible';
}
let turnstileDrawnSize = null;

function renderTurnstile() {
  turnstileDrawnSize = turnstileSize();
  turnstileWidget = window.turnstile.render(turnstileBox, {
    sitekey: turnstileKey,
    action: 'signon',
    appearance: 'interaction-only',
    size: turnstileDrawnSize,
    // The site is light only; Cloudflare would otherwise follow the
    // visitor's dark-mode setting.
    theme: 'light',
    callback: setTurnstileToken,
    'expired-callback': () => setTurnstileToken(null),
    'error-callback': () => setTurnstileToken(null),
  });
}

function loadTurnstile() {
  if (turnstileRequested || !turnstileKey) return;
  turnstileRequested = true;
  window.onTurnstileLoad = () => {
    renderTurnstile();
    // Cloudflare fixes the widget's size when it is drawn. If the form
    // later gets narrower or wider than the full-size checkbox (a phone
    // turned, a window resized), draw it again at the size that fits,
    // unless the visitor has already passed the check.
    let resizeTimer;
    window.addEventListener('resize', () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => {
        if (turnstileToken || turnstileSize() === turnstileDrawnSize) return;
        window.turnstile.remove(turnstileWidget);
        renderTurnstile();
      }, 250);
    });
  };
  const s = document.createElement('script');
  s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit&onload=onTurnstileLoad';
  s.async = true;
  document.head.appendChild(s);
}
form.addEventListener('focusin', loadTurnstile);
form.addEventListener('pointerdown', loadTurnstile);

// Resolves with a token, or null if none arrives in time (the visitor may
// still need to tick the checkbox).
function waitForTurnstile(ms) {
  if (!turnstileKey) return Promise.resolve(null);
  if (turnstileToken) return Promise.resolve(turnstileToken);
  loadTurnstile();
  return new Promise((resolve) => {
    turnstileWaiters.push(resolve);
    setTimeout(() => resolve(turnstileToken), ms);
  });
}

// Tokens are single use: after any attempt, ask for a fresh one.
function resetTurnstile() {
  setTurnstileToken(null);
  if (turnstileWidget !== null && window.turnstile) window.turnstile.reset(turnstileWidget);
}

form.addEventListener('submit', async (e) => {
  e.preventDefault();

  const submitBtn = form.querySelector('.btn-submit');
  errorMsg.classList.add('hidden');
  submitBtn.disabled = true;

  try {
    const body = new FormData(form);
    const token = await waitForTurnstile(8000);
    if (token) body.set('cf-turnstile-response', token);

    const response = await fetch(SIGNON_ENDPOINT, {
      method: 'POST',
      body,
      headers: { Accept: 'application/json' },
    });

    if (!response.ok) {
      throw new Error('Sign-on endpoint responded with status ' + response.status);
    }

    form.classList.add('hidden');
    // "sign on below" makes no sense once the form it refers to is gone.
    signSub.classList.add('hidden');
    thanks.classList.remove('hidden');
    thanks.scrollIntoView({ behavior: 'smooth', block: 'center' });
  } catch (err) {
    resetTurnstile();
    submitBtn.disabled = false;
    errorMsg.classList.remove('hidden');
    errorMsg.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }
});


// --- Public signatory list ----------------------------------------------
// Fetched rather than baked in, so the list reflects new signatures without
// a redeploy. The endpoint returns only people who chose to be named, and
// only their name, organisation, country and category - never an email.
(async () => {
  const listEl = document.getElementById('rollList');
  if (!listEl) return;

  const ledeEl = document.getElementById('rollLede');
  const noteEl = document.getElementById('rollNote');
  const num = (n) => n.toLocaleString('en');

  // Built as DOM nodes, never an HTML string: these are names typed by the
  // public, and must not be parsed as markup.
  const el = (tag, className, text) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text) node.textContent = text;
    return node;
  };

  try {
    const res = await fetch('/.netlify/functions/signatories', {
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) throw new Error('status ' + res.status);
    const data = await res.json();

    addOrganisationNames(data.organisationList || []);

    const people = data.signatories || [];
    document.getElementById('peopleCount').textContent = num(people.length);

    ledeEl.textContent = '';
    ledeEl.append(
      'Endorsed by ',
      el('strong', null, num(data.total)),
      ' signatories from across Europe.',
    );

    const frag = document.createDocumentFragment();
    for (const p of people) {
      const entry = el('div', 'roll-entry');
      entry.appendChild(el('div', 'roll-name', p.name));
      const meta = [p.organisation, p.country].filter(Boolean).join(', ');
      if (meta) entry.appendChild(el('div', 'roll-meta', meta));
      frag.appendChild(entry);
    }
    listEl.appendChild(frag);
    // A short list (a preview's, for one) needs no cut.
    if (people.length > 24) {
      addCutoff(document.getElementById('peopleCut'), 'See all ' + num(people.length) + ' individuals');
    }

    // Account for people who signed but asked not to be named, so the
    // headline total is not contradicted by a shorter list beneath it.
    if (data.unlisted > 0) {
      noteEl.textContent =
        'A further ' + num(data.unlisted) +
        ' signatories asked not to be listed publicly. They are included in the total above.';
      noteEl.hidden = false;
    }
  } catch (err) {
    ledeEl.textContent =
      'The list of signatories could not be loaded. Please refresh to try again.';
  }
})();


// --- Signed-by line over the logos ---------------------------------------
// Reads the same public counts as the list below, in its own request so
// the signatory list code stays untouched. Hidden unless the counts load.
(async () => {
  const line = document.getElementById('signedLine');
  if (!line) return;
  try {
    const res = await fetch('/.netlify/functions/signatories', {
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) return;
    const data = await res.json();
    // "0 signatures" helps nobody; the preview store starts empty.
    if (!data.total) return;
    const strong = (text) => {
      const node = document.createElement('strong');
      node.textContent = text;
      return node;
    };
    // Counted as in the Organisations tab, so the two figures agree: the raw
    // list holds the same organisation under several names.
    const list = data.organisationList || [];
    const orgs = list.length && logoTiles.length + organisationNames(list).length;
    line.textContent = '';
    // The total already counts organisations, so they are part of it, not
    // on top of it.
    line.append(strong(Number(data.total).toLocaleString('en')), ' signatures');
    if (orgs) line.append(', including ', strong(orgs.toLocaleString('en')), ' organisations');
    line.hidden = false;
  } catch (err) {
    // The line is optional; the list below reports its own failure.
  }
})();

// --- Sticky sign bar (phones) --------------------------------------------
// Shown once the hero has scrolled away, hidden again while the form is
// on screen. The CSS only displays it below 900px.
const signBar = document.getElementById('signBar');
if (signBar && 'IntersectionObserver' in window) {
  const hero = document.getElementById('top');
  const signSection = document.getElementById('sign');
  let heroOnScreen = true;
  let formOnScreen = false;
  const update = () => signBar.classList.toggle('is-visible', !heroOnScreen && !formOnScreen);
  new IntersectionObserver((entries) => {
    heroOnScreen = entries[entries.length - 1].isIntersecting;
    update();
  }).observe(hero);
  new IntersectionObserver((entries) => {
    formOnScreen = entries[entries.length - 1].isIntersecting;
    update();
  }).observe(signSection);
}

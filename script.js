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

// --- Signatory logos, second appearance -----------------------------------
// The logo list is written once, in the banner under the hero. Copy it into
// the Organisations tab as a grid rather than keeping a second hand-maintained
// list. Done before the marquee setup below, which clones the banner chips.
const logoGrid = document.getElementById('logoGrid');
if (logoGrid) {
  const sortKey = (img) => img.alt.toLowerCase().replace(/^the /, '');
  const logos = [...document.querySelectorAll('.logo-banner .logo-chip img')]
    .sort((a, b) => sortKey(a).localeCompare(sortKey(b), 'en'));
  for (const img of logos) {
    const tile = document.createElement('div');
    tile.className = 'logo-tile';
    const copy = img.cloneNode(false);
    // Far down the page: no need to fetch until the reader gets there.
    copy.loading = 'lazy';
    tile.appendChild(copy);
    logoGrid.appendChild(tile);
  }
  document.getElementById('orgCount').textContent = logos.length;

  // Phones show the first few logos and a button for the rest; the CSS
  // hides the extra tiles below 900px only, so desktop is unchanged.
  const LOGOS_ON_PHONE = 8;
  if (logos.length > LOGOS_ON_PHONE) {
    const more = document.createElement('button');
    more.type = 'button';
    more.className = 'logo-more';
    more.setAttribute('aria-controls', 'logoGrid');
    more.setAttribute('aria-expanded', 'false');
    const label = () => {
      const open = logoGrid.classList.contains('is-expanded');
      more.textContent = open ? 'Show fewer' : 'Show all ' + logos.length;
      more.setAttribute('aria-expanded', String(open));
    };
    more.addEventListener('click', () => {
      logoGrid.classList.toggle('is-expanded');
      label();
    });
    label();
    logoGrid.after(more);
  }
}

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
// Duplicate each row so the -50% keyframe loops without a visible jump.
// Clones are marked aria-hidden: they exist only to make the loop seamless,
// and without this a screen reader would announce every logo twice per row.
// Duration follows the row's length, so every row moves at the same speed
// however many logos it holds.
const MARQUEE_PX_PER_SECOND = 60;
document.querySelectorAll('.marquee-track').forEach((track) => {
  [...track.children].forEach((chip) => {
    const clone = chip.cloneNode(true);
    clone.setAttribute('aria-hidden', 'true');
    track.appendChild(clone);
  });
  const loopWidth = track.scrollWidth / 2;
  track.style.animationDuration = (loopWidth / MARQUEE_PX_PER_SECOND).toFixed(1) + 's';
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
    const orgs = (data.organisationList || []).length;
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

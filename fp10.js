// =====================================================================
//  FP10 DATA  —  edit this object, the page updates itself.
//
//  Everything the FP10 sections display lives in FP10 below. Nothing in
//  this file needs programming knowledge to change: the text between
//  quotes is what appears on the page.
//
//  Rendering code starts further down, under "RENDERING".
// =====================================================================

const FP10 = {
  // Shown on the In detail page as "Updated ...".
  lastUpdated: '2026-12-19',

  // The building on page 1: roof and base labels.
  programme: { name: 'FP10', years: '2028\u20132034', status: 'Being negotiated now' },

  // TODO: confirm with Jeroen. Deck says €154B but the pillar sum is €175B
  // (44.1 + 75.8 + 38.8 + 16.3). Deliberately NOT rendered anywhere until
  // the figures are reconciled.
  budget: {
    headline: null,
    pillars: null,
  },

  // --- Legislative timeline -------------------------------------------
  // "date" is the sort/compare key. "ends" is optional, for steps that
  // span days. "ongoing: true" keeps a step current until it is edited,
  // for steps with no known end. Status (past / now / future) is computed
  // from today.
  timeline: [
    { date: '2025-07-01', label: 'Jul 2025', step: 'Commission publishes FP10 proposal', actor: 'European Commission' },
    { date: '2026-06-01', label: 'Jun 2026', step: 'Council agrees its FP10 position', actor: 'Council of the EU' },
    { date: '2026-11-10', label: '10 Nov 2026', step: 'ITRE committee votes on compromise amendment', actor: 'European Parliament' },
    { date: '2026-11-23', label: '23 Nov 2026', step: 'Parliament plenary vote', actor: 'European Parliament' },
    { date: '2026-11-26', ends: '2026-11-27', label: '26–27 Nov 2026', step: 'EU heads of government meet', actor: 'European Council' },
    // 2 Dec meeting: the Council did not agree the EU budget (MFF), and
    // trilogue cannot start until it does. No December expectation.
    // Open-ended: stays "We are here" until the Council agrees the budget.
    // When it does, replace `ongoing: true` with the real `ends` date and
    // give Trilogue its confirmed start, or the marker moves too early.
    { date: '2026-12-01', ongoing: true, label: 'Since Dec 2026', step: 'Council seeks agreement on the EU budget', actor: 'Council of the EU' },
    { date: '2027-01-01', label: 'Early 2027', step: 'Trilogue negotiations', actor: 'Commission + Parliament + Council' },
    // TODO: exact timing from Jeroen's email on the Council meeting.
  ],

  timelineCta: {
    text: 'Trilogue is expected in early 2027. Sign while the text can still change.',
    linkText: 'Add your signature',
    // Root-relative, so the link works from both pages.
    href: '/#sign',
  },

  // --- Trilogue: who settles the final text -----------------------------
  // Each institution arrives with a position already agreed. Officials'
  // names and photos from the deck are deliberately omitted.
  trilogue: {
    heading: 'Three institutions settle the final text',
    centre: { name: 'Trilogue', timing: 'Early 2027' },
    actors: [
      { name: 'European Commission', brings: 'Its original FP10 proposal', when: 'July 2025' },
      // Not "which names Design": the brief (section 5) says neither text
      // names Design as a discipline, and that gap is the campaign's point.
      { name: 'European Parliament', brings: 'Its compromise text', when: 'Plenary vote 23 Nov 2026' },
      { name: 'Council of the EU', brings: 'Its agreed FP10 position', when: 'June 2026' },
    ],
  },

  // --- The four pillars ------------------------------------------------
  // "design" marks where Design appears, using the keys of designLegend
  // below. Pillar II's windows carry the same keys as their "state".
  pillars: [
    {
      id: 'I',
      name: 'Excellent Science',
      summary: 'European Research Council, Marie Skłodowska-Curie Actions, Joint Research Centre',
      items: [
        { name: 'European Research Council (ERC)', design: 'grants' },
        { name: 'Marie Skłodowska-Curie Actions (MSCA)', design: 'grants' },
        { name: 'Joint Research Centre / Science for Policy' },
        { name: 'EU Policy Lab', design: 'initiative', sub: true },
        { name: 'European support for Researchers at Risk' },
        { name: 'Fast Track to Excellence' },
      ],
    },
    {
      id: 'II',
      name: 'Competitiveness and Society',
      summary: 'Four Competitiveness windows, four Society windows, a Horizontal window and Fast Track to Innovation',
      expanded: true,
      // Its windows are FP10.pillarTwo.cells, below: one list for the
      // structure map, the building on page 1 and the map in section C.
      windowsFrom: 'pillarTwo',
      extra: [{ name: 'Fast Track to Innovation' }],
    },
    {
      id: 'III',
      name: 'Innovation',
      summary: 'European Innovation Council, EU innovation ecosystems',
      items: [
        { name: 'European Innovation Council (EIC)' },
        { name: 'EU Innovation Ecosystems' },
        // TODO: confirm with Jeroen. The deck writes this with a question
        // mark, i.e. expected rather than settled.
        { name: 'EIT Culture & Creativity', design: 'initiative', sub: true, note: 'Expected, not yet named in the draft text' },
      ],
    },
    {
      id: 'IV',
      name: 'European Research Area',
      summary: 'Widening participation, research and technology infrastructures, reform of the R&I system',
      items: [
        { name: 'Widening participation and ERA integration' },
        { name: 'Research and technology infrastructures' },
        { name: 'Reforming and enhancing the European R&I system' },
      ],
    },
  ],

  // Linked to FP10 but a separate fund. Never draw as a fifth pillar.
  ecf: {
    name: 'European Competitiveness Fund (ECF)',
    // Regulation, Recital 3. Not a mirror of the Competitiveness Windows.
    note: 'A separate EU fund, tightly linked to FP10. It helps roll out the most successful FP10 results.',
  },

  // Jeroen's legend, "Opportunities for design research": four ways
  // design appears in the structure. Order matters: it is the order of
  // the legend and of the colour strength on the map. Pillar II's windows
  // use the first two; 'unmarked' is the one window with neither.
  designLegendTitle: 'Opportunities for design research',
  designLegend: [
    { key: 'vertical', label: 'Design research: a place of its own' },
    { key: 'horizontal', label: 'Design applied in the window\u2019s own sector' },
    { key: 'initiative', label: 'Design-related initiatives already running' },
    { key: 'grants', label: 'Personal grants open to design research' },
  ],
  unmarked: { key: 'unmarked', label: 'Not marked' },

  designNote:
    'Every box above is a route into FP10. The European Competitiveness Fund is a separate EU fund, tightly linked to FP10, that helps roll out its most successful results.',

  // --- Three roles of design (2 Dec meeting; "How design contributes to
  // FP10", v1.299). Short lines are ours, drafted for the visual, and
  // need Valentijn's and Jeroen's OK. "more" is the page 2 text.
  rolesIntro: 'FP10 is the EU\u2019s research and innovation programme for 2028 to 2034. Design contributes to it in three ways.',
  rolesAxis: 'Design research grows vertically, as a discipline of its own. Applied design works horizontally, across every window.',
  roles: [
    { n: 1, key: 'vertical', title: 'Design research, the foundation',
      line: 'Builds and tests the methods design uses to create, collaborate and implement, so design stays evidence-based as challenges change.',
      where: 'Competitiveness II \u00b7 Society II \u00b7 NEB \u00b7 SSHA pilot',
      more: 'Design research, by design scientists, design practitioners and artists, develops the knowledge, methods and practices that make design an effective driver of innovation: how to create, collaborate and implement together with societal and technological partners. That foundation has to be continually reflected on, evaluated and expanded to stay relevant to Europe\u2019s challenges. We propose that FP10 supports design research as a field that develops vertically, as a discipline of its own.' },
    { n: 2, key: 'horizontal', title: 'Design between society and technology',
      line: 'Turns society\u2019s needs into research questions, and new technology into things people adopt and use.',
      where: 'All 8 windows',
      more: 'Design links societal needs, technological development and real-world implementation, in two directions. It translates society\u2019s needs, values and priorities into requirements for research and innovation. And it translates new technology into applications and experiences that people adopt, accept and keep using. This works horizontally: design applied in every Competitiveness and Society window, with researchers, industry, policymakers, public organisations and citizens.' },
    { n: 3, key: 'bridge', title: 'Design as a bridge in FP10',
      line: 'Connects the programme\u2019s parts so FP10 can reach its aims.',
      where: 'Four bridges' },
  ],

  // --- Role 3: where design bridges FP10's parts -------------------------
  // "at" places the numbered badge in the diagram. Numbered in the order
  // of "How design contributes to FP10" (v1.299), sections C1 to C4.
  connections: [
    { n: 1, at: 'windows', text: 'Between the Competitiveness and Society windows: the technology Europe needs, shaped by what society needs.' },
    { n: 2, at: 'ssha', text: 'Between the social sciences and humanities and the arts, in the SSHA Sectoral Plan.' },
    { n: 3, at: 'ecf', text: 'Between Pillar II and the European Competitiveness Fund: from research to the economy.' },
    { n: 4, at: 'pillars', text: 'Across Pillars I, II and III: from science to innovation and scale-up.' },
  ],

  // --- Example research themes, per window pair ------------------------
  themePairs: [
    {
      competitiveness: 'Clean Energy & Industrial Decarbonisation',
      society: 'Just Green Transition',
      themes: ['Circular Design', 'Transition Design'],
    },
    {
      competitiveness: 'Biotechnology, Agriculture, Health & Sustainable Transition',
      society: 'Sustainable, Inclusive & Healthy Societies',
      themes: ['Smart & Inclusive Mobility', 'Healthy Lifestyles'],
    },
    {
      competitiveness: 'Digital Leadership',
      society: 'Inclusive Digital Societies',
      themes: ['eHealth', 'Inclusive Responsible AI'],
    },
    {
      competitiveness: 'Critical Raw Materials, Security & Space',
      society: 'Resilient Societies',
      themes: ['Smart Materials', 'Community Design'],
    },
  ],

  // --- Pillar II, window by window --------------------------------------
  // One entry per window. Both the building on page 1 and the map in
  // section C of the In detail page are drawn from this list, so the two
  // pictures can never disagree.
  //
  //   pillarGroup  'competitiveness' | 'society' | 'horizontal'
  //   row          'I'..'IV' for the paired windows; null for horizontal
  //   name         window name as in the Specific Programme (SP)
  //   short        the name as it fits in a map cell
  //   state        'vertical' | 'horizontal' | 'unmarked' (Jeroen's legend)
  //   detail       a line under the name in the structure map (section A)
  //   note         what the panel says when there is no quote
  //   propose      what we propose design contributes here: our one-line
  //                reading of "How design contributes to FP10" (v1.299),
  //                draft until Jeroen and Valentijn approve it
  //   hint         a few words shown in the cell, taken from its quotes
  //   topic        the SP topic the quotes sit under, where there is one
  //   quotes       exact text and reference (brief, section 6)
  //
  // States follow Jeroen's latest deck (25 Nov), coloured as agreed on
  // 2 Dec: green 'vertical' where design research has a place of its own,
  // light blue 'horizontal' where design is applied to another sector, and the Metrology Partnership alone unmarked. The
  // quotes are the text evidence; a window can be 'horizontal' with no
  // design wording in the text yet.
  pillarTwo: {
    cells: [
      { id: 'comp-1', pillarGroup: 'competitiveness', row: 'I', state: 'horizontal',
        name: 'Clean Energy and Industrial Decarbonisation',
        short: 'Clean Energy & Industrial Decarbonisation',
        propose: 'Design helps new production and clean energy technologies get adopted, through circular design, product-service systems and citizens taking part in their energy systems.',
        quotes: [] },
      { id: 'soc-1', pillarGroup: 'society', row: 'I', state: 'horizontal',
        name: 'Just Green Transition',
        short: 'Just Green Transition',
        hint: 'circular product design',
        propose: 'Design involves citizens in the transition and co-creates sustainable ways of living that are fair, inclusive and affordable.',
        quotes: [
          { text: 'circular product design', ref: 'Specific Programme, Art. 11e, p. 23' },
        ] },
      { id: 'comp-2', pillarGroup: 'competitiveness', row: 'II', state: 'vertical',
        name: 'Biotechnology, Agriculture, Health, and Sustainable Transition',
        short: 'Biotechnology, Agriculture, Health & Sustainable Transition',
        hint: 'Cultural and Creative Industries',
        topic: 'Cultural and Creative Industries',
        propose: 'Design turns advances in health, biotechnology and food into products and services people use, through co-creation, prototyping and implementation research.',
        quotes: [
          { text: 'Creative and design methods may also be developed and tested as inputs to industrial innovation, where they contribute to product differentiation.', ref: 'Specific Programme, Art. 11b, p. 18' },
          { text: '…include design from the early stages of the innovation journey, while promoting cultural diversity and socio-cultural value.', ref: 'Specific Programme, Art. 11b, p. 18' },
          { text: '[T]he tools, technologies and methods on which European cultural and creative sectors, organisations, creators and businesses can build. This includes artistic research methodologies and non-commercial forms of cultural and artistic creation.', ref: 'Specific Programme, Art. 11b, p. 18' },
          { text: 'Activities may address production, capture, rendering, translation and distribution technologies across audiovisual and games production, publishing, music, design, architecture, fashion and craft…', ref: 'Specific Programme, Art. 11b, p. 18' },
        ] },
      { id: 'soc-2', pillarGroup: 'society', row: 'II', state: 'vertical',
        name: 'Sustainable, Inclusive and Healthy Societies',
        short: 'Sustainable, Inclusive & Healthy Societies',
        hint: 'Culture and creative sectors',
        topic: 'Culture, Cultural Heritage, including the Cultural Heritage Cloud and Creative Sectors',
        propose: 'Design develops accessible, person-centred care, services and policies together with citizens, patients and professionals.',
        quotes: [
          { text: 'support the vitality of its cultural and creative sectors', ref: 'Specific Programme, Art. 11f, p. 26' },
          { text: 'the economic and social contribution of the cultural and creative sectors in Europe', ref: 'Specific Programme, Art. 11f, p. 26' },
          { text: 'New models for public health care should prioritise human-centred design', ref: 'Specific Programme, Art. 11f (Health Care Systems), p. 24' },
          { text: 'the planning and design of urban spaces', ref: 'Specific Programme, Art. 11f (Communities and Cities), p. 25–26' },
        ] },
      { id: 'comp-3', pillarGroup: 'competitiveness', row: 'III', state: 'horizontal',
        name: 'Digital Leadership',
        short: 'Digital Leadership',
        propose: 'Design makes AI and digital technology trustworthy and usable, and connects it to real contexts of use so that it is adopted.',
        quotes: [] },
      { id: 'soc-3', pillarGroup: 'society', row: 'III', state: 'horizontal',
        name: 'Inclusive Digital Societies',
        short: 'Inclusive Digital Societies',
        hint: 'human-centred digital environments',
        topic: 'Human-centred Digital Environments, including Social Media and Addictive Algorithmic Design Patterns',
        propose: 'Design makes digital services accessible and meaningful for everyone, so that no one is left behind in the digital transition.',
        quotes: [
          // The broadline's title. No page: the brief does not give one.
          { text: 'Human-centred Digital Environments, including Social Media and Addictive Algorithmic Design Patterns', ref: 'Specific Programme, Art. 11g' },
        ] },
      { id: 'comp-4', pillarGroup: 'competitiveness', row: 'IV', state: 'horizontal',
        name: 'Critical Raw Materials, Security and Space',
        short: 'Critical Raw Materials, Security & Space',
        hint: 'design for recovery',
        propose: 'Design shapes safe and reliable interaction between people and security, materials and space technology, and fits it into how organisations work.',
        quotes: [
          // No page: the brief does not give one for this passage.
          { text: 'design for recovery', ref: 'Specific Programme, Art. 11d' },
        ] },
      { id: 'soc-4', pillarGroup: 'society', row: 'IV', state: 'horizontal',
        name: 'Resilient Societies',
        short: 'Resilient Societies',
        propose: 'Design helps communities find shared values and build trust, strengthening their capacity to respond to crises.',
        quotes: [] },
      { id: 'missions', pillarGroup: 'horizontal', row: null, state: 'horizontal',
        name: 'Missions',
        short: 'Missions',
        detail: 'Adaptation to Climate Change; Cancer; Restore our Ocean and Waters; 100 Climate-neutral and Smart Cities; A Soil Deal for Europe',
        quotes: [] },
      { id: 'neb', pillarGroup: 'horizontal', row: null, state: 'vertical',
        name: 'New European Bauhaus (NEB) Facility',
        short: 'New European Bauhaus',
        quotes: [
          { text: 'the transformation of neighbourhoods into sustainable, inclusive and beautiful places', ref: 'Specific Programme, Art. 11i(b), p. 29' },
          { text: 'through sustainable, innovative, creative and inclusive design', ref: 'Regulation, Recital 12, p. 8' },
        ] },
      { id: 'metrology', pillarGroup: 'horizontal', row: null, state: 'unmarked',
        name: 'Metrology Partnership',
        short: 'Metrology Partnership',
        quotes: [] },
      { id: 'ssha', pillarGroup: 'horizontal', row: null, state: 'vertical',
        name: 'Pilot for an SSHA Sectoral Plan',
        short: 'SSHA Sectoral Plan pilot',
        detail: 'Social Sciences, Humanities and the Arts',
        quotes: [
          { text: 'in form of a SSHA Sectoral Plan', ref: 'Specific Programme, Art. 11k, p. 30–31; Regulation, Art. 15d' },
        ] },
    ],
  },

  // --- Evidence: section D of the In detail page ------------------------
  // Exact quotes and references (brief, section 6).
  evidence: {
    quotes: [
      { text: '…include design from the early stages of the innovation journey, while promoting cultural diversity and socio-cultural value.', ref: 'Specific Programme, Art. 11b, p. 18' },
      { text: '…provide for the integration of social sciences, humanities and the arts (SSHA) across all components under the Programme', ref: 'Regulation, Art. 5(a), p. 27' },
      { text: '…promote co-creation and co-design through the engagement of citizens and civil society', ref: 'Regulation, Art. 5(cb), p. 28' },
    ],
    gap: 'Neither document names Design as a discipline of its own. That is what we ask Parliament, Council and Commission to add.',
    // TODO: titles and years for the statistics' sources.
    sources: [
      'Regulation establishing Horizon Europe 2028–2034, 2025/0543 (COD), Parliament’s compromise text',
      'Specific Programme implementing Horizon Europe, 2025/0544 (CNS), Parliament’s compromise text',
      // Hidden until the title and year are known (Parjanya, 18 Dec):
      // 'McKinsey Design Index: revenue growth and shareholder returns of design-led companies (title and year to add)',
      // Hidden until the title and year are known (Parjanya, 18 Dec):
      // 'European Commission: the cultural and creative industries’ share of EU GDP value added and of employment (title and year to add)',
      // Hidden until the title is known, like the two above:
      // 'European Commission, 2009: the link between the use of design and national competitiveness (title to add)',
    ],
  },
};

// =====================================================================
//  RENDERING  —  below here is code. Editing the data above is enough
//  for normal updates.
// =====================================================================

(() => {
  'use strict';

  // Text nodes only, never innerHTML: all of this is policy text that
  // should never be parsed as markup.
  const el = (tag, cls, text) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  };

  // --- 1. Timeline -----------------------------------------------------
  // "now" is the first step whose end date has not fully passed.
  const timelineSteps = () => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const steps = FP10.timeline.map((s) => {
      const end = new Date(s.ends || s.date);
      end.setHours(23, 59, 59, 999);
      return { ...s, passed: !s.ongoing && end < today };
    });
    return { steps, nowIndex: steps.findIndex((s) => !s.passed) };
  };

  function renderTimeline() {
    const host = document.getElementById('fp10Timeline');
    if (!host) return;

    const { steps, nowIndex } = timelineSteps();

    const list = el('ol', 'tl-track');
    steps.forEach((s, i) => {
      const state = i === nowIndex ? 'now' : s.passed ? 'past' : 'future';
      const li = el('li', `tl-step tl-${state}`);

      li.appendChild(el('span', 'tl-dot'));
      if (state === 'now') {
        const flag = el('span', 'tl-here', 'We are here');
        li.appendChild(flag);
      }
      li.appendChild(el('span', 'tl-date', s.label));
      li.appendChild(el('span', 'tl-step-name', s.step));
      li.appendChild(el('span', 'tl-actor', s.actor));
      if (state === 'past') li.appendChild(el('span', 'u-sr', '(completed)'));
      list.appendChild(li);
    });

    host.textContent = '';
    host.appendChild(list);


    const cta = document.getElementById('fp10TimelineCta');
    if (cta) {
      cta.textContent = '';
      cta.append(FP10.timelineCta.text + ' ');
      const a = el('a', 'tl-cta-link', FP10.timelineCta.linkText + ' →');
      a.href = FP10.timelineCta.href;
      cta.appendChild(a);
    }
  }

  // --- 1b. Trilogue diagram --------------------------------------------
  // Three actors converging on one node. The connectors are children of
  // the centre node and extend outwards into the grid gaps, so they stay
  // attached to it at any width - a fixed-coordinate SVG stretched over
  // the grid does not. Decorative, so hidden from assistive tech: the
  // relationship is already carried by the text and reading order.
  function renderTrilogue() {
    const host = document.getElementById('fp10Trilogue');
    if (!host) return;
    const t = FP10.trilogue;

    host.textContent = '';
    host.appendChild(el('h3', 'tg-heading', t.heading));

    const stage = el('div', 'tg-stage');

    t.actors.forEach((a, i) => {
      const card = el('div', 'tg-actor tg-actor-' + (i + 1));
      card.appendChild(el('span', 'tg-actor-name', a.name));
      card.appendChild(el('span', 'tg-actor-brings', a.brings));
      card.appendChild(el('span', 'tg-actor-when', a.when));
      stage.appendChild(card);
    });

    const centre = el('div', 'tg-centre');
    ['top', 'left', 'right'].forEach((dir) => {
      const link = el('span', 'tg-link tg-link-' + dir);
      link.setAttribute('aria-hidden', 'true');
      centre.appendChild(link);
    });
    centre.appendChild(el('span', 'tg-centre-name', t.centre.name));
    centre.appendChild(el('span', 'tg-centre-when', t.centre.timing));
    stage.appendChild(centre);

    host.appendChild(stage);
  }

  // --- 2. Bridge diagram (role 3; page 1 and In detail) -----------------
  // FP10's four pillars in one frame, the ECF outside it under Pillar II.
  // Numbered badges mark where each of FP10.connections sits ("at"):
  //   pillars  a bracket over Pillars I to III (science to innovation)
  //   windows  between the Competitiveness and Society windows
  //   ssha     on the SSHA Sectoral Plan pilot, inside Pillar II
  //   ecf      on the link from Pillar II down to the ECF
  // The diagram is one image to assistive tech; the numbered list after it
  // carries the content. On phones the diagram drops the badges and inner
  // detail (CSS), and the list does the explaining.
  function renderConnectors() {
    document.querySelectorAll('[data-fp10-connectors]').forEach(renderConnectorsInto);
  }
  function renderConnectorsInto(host) {
    const C = {};
    FP10.connections.forEach((c) => { C[c.at] = c; });
    const badge = (at) => el('span', 'cx-badge', String(C[at].n));
    const pillar = (id) => FP10.pillars.find((p) => p.id === id);

    const diagram = el('div', 'cx-diagram');
    diagram.setAttribute('role', 'img');
    diagram.setAttribute('aria-label',
      'Diagram: FP10’s four pillars inside one frame, and the European Competitiveness Fund outside it, below Pillar II. ' +
      'Numbers 1 to ' + FP10.connections.length + ' mark where design bridges them; the list below explains each.');

    const frame = el('div', 'cx-frame');
    frame.appendChild(el('span', 'cx-boundary-label', 'FP10'));

    if (C.pillars) {
      const span = el('div', 'cx-span');
      span.appendChild(badge('pillars'));
      frame.appendChild(span);
    }

    ['I', 'II', 'III', 'IV'].forEach((id) => {
      const p = pillar(id);
      const box = el('div', 'cx-pillar cx-p' + id);
      box.appendChild(el('span', 'cx-pillar-id', 'Pillar ' + id));
      box.appendChild(el('span', 'cx-pillar-name', p.name));
      if (id === 'II') {
        const pair = el('div', 'cx-pair');
        pair.appendChild(el('span', 'cx-sub', 'Competitiveness windows'));
        if (C.windows) pair.appendChild(badge('windows'));
        pair.appendChild(el('span', 'cx-sub', 'Society windows'));
        box.appendChild(pair);
        const ssha = FP10.pillarTwo.cells.find((c) => c.id === 'ssha');
        if (ssha && C.ssha) {
          const s = el('div', 'cx-sub cx-ssha');
          s.appendChild(badge('ssha'));
          s.appendChild(document.createTextNode(ssha.short));
          box.appendChild(s);
        }
      }
      frame.appendChild(box);
    });

    const out = el('div', 'cx-out');
    const fund = el('div', 'cx-fund');
    if (C.ecf) {
      const link = el('div', 'cx-link');
      link.appendChild(badge('ecf'));
      fund.appendChild(link);
    }
    const ecf = el('div', 'cx-ecf');
    ecf.appendChild(el('span', 'cx-ecf-name', FP10.ecf.name));
    ecf.appendChild(el('span', 'cx-ecf-note', FP10.ecf.note));
    fund.appendChild(ecf);
    out.appendChild(fund);

    diagram.append(frame, out);

    const list = el('ol', 'cx-list');
    FP10.connections.forEach((c) => {
      const li = el('li');
      li.appendChild(el('span', 'cx-num', String(c.n)));
      li.appendChild(el('span', 'cx-text', c.text));
      list.appendChild(li);
    });

    host.textContent = '';
    host.appendChild(diagram);
    host.appendChild(el('p', 'cx-caption-head', 'Design bridges FP10 in four places:'));
    host.appendChild(list);
  }

  // --- 2b. Roles 1 and 2 in one picture (page 1 and In detail) -----------
  // Pillar II's eight windows as columns, Competitiveness I-IV then
  // Society I-IV. Role 1 rises vertically through the two windows it is
  // linked to; role 2 runs horizontally across all eight. Built from
  // FP10.pillarTwo.cells (state 'vertical') so it follows the same data
  // as the map. data-fp10-roles="detail" adds the longer page 2 text.
  function renderRoles() {
    document.querySelectorAll('[data-fp10-roles]').forEach((host) => {
      const detail = host.getAttribute('data-fp10-roles') === 'detail';
      const R = {};
      FP10.roles.forEach((r) => { R[r.key] = r; });
      const order = ['competitiveness', 'society'].flatMap((g) =>
        ['I', 'II', 'III', 'IV'].map((row) => FP10.pillarTwo.cells.find((c) => c.pillarGroup === g && c.row === row)));
      const vNames = order.filter((c) => c.state === 'vertical')
        .map((c) => (c.pillarGroup === 'competitiveness' ? 'Competitiveness ' : 'Society ') + c.row);

      const fig = el('figure', 'rv');
      const chart = el('div', 'rv-chart');
      chart.setAttribute('role', 'img');
      chart.setAttribute('aria-label',
        'Diagram: Pillar II’s eight windows as columns, Competitiveness I to IV and Society I to IV. ' +
        'Role 1, design research, rises as a tall green column in ' + vNames.join(' and ') + '. ' +
        'Role 2, design between society and technology, is a light blue band across all eight.');

      const cols = el('div', 'rv-cols');
      order.forEach((c, i) => {
        if (i === 4) cols.appendChild(el('span', 'rv-gap'));
        const col = el('div', 'rv-col');
        const bar = el('div', 'rv-bar' + (c.state === 'vertical' ? ' rv-bar-v' : ''));
        if (c.state === 'vertical') bar.appendChild(el('span', 'rv-badge rv-badge-v', '1'));
        col.appendChild(bar);
        cols.appendChild(col);
      });
      const band = el('div', 'rv-band');
      band.appendChild(el('span', 'rv-badge rv-badge-h', '2'));
      cols.appendChild(band);
      chart.appendChild(cols);

      const axis = el('div', 'rv-axis');
      axis.setAttribute('aria-hidden', 'true');
      order.forEach((c, i) => {
        if (i === 4) axis.appendChild(el('span'));
        axis.appendChild(el('span', 'rv-tick', c.row));
      });
      const groups = el('div', 'rv-groups');
      groups.setAttribute('aria-hidden', 'true');
      groups.append(el('span', null, 'Competitiveness'), el('span', null, 'Society'));
      chart.append(axis, groups);
      fig.appendChild(chart);

      const list = el('ol', 'rv-roles');
      ['vertical', 'horizontal'].forEach((k) => {
        const r = R[k];
        const li = el('li', 'rv-role rv-role-' + k);
        li.appendChild(el('span', 'rv-badge rv-badge-' + (k === 'vertical' ? 'v' : 'h'), String(r.n)));
        const body = el('div', 'rv-role-body');
        body.appendChild(el('h3', 'rv-role-title', r.title));
        body.appendChild(el('p', 'rv-role-line', detail && r.more ? r.more : r.line));
        body.appendChild(el('p', 'rv-role-where', r.where));
        li.appendChild(body);
        list.appendChild(li);
      });
      fig.appendChild(list);
      const cap = el('figcaption', 'rv-caption', FP10.rolesAxis);
      fig.appendChild(cap);

      host.textContent = '';
      host.appendChild(fig);
    });
    document.querySelectorAll('[data-fp10-role3]').forEach((host) => {
      const r = FP10.roles.find((x) => x.key === 'bridge');
      host.textContent = '';
      const head = el('div', 'rv-role rv-role-bridge');
      head.appendChild(el('span', 'rv-badge rv-badge-b', String(r.n)));
      const body = el('div', 'rv-role-body');
      body.appendChild(el('h3', 'rv-role-title', r.title));
      body.appendChild(el('p', 'rv-role-line', r.line));
      head.appendChild(body);
      host.appendChild(head);
    });
    document.querySelectorAll('[data-fp10-roles-intro]').forEach((host) => { host.textContent = FP10.rolesIntro; });
  }

  // --- 3. Structure map (In detail, section A) ---------------------------
  // The four pillars side by side, each entry coded with Jeroen's four
  // categories (FP10.designLegend). Pillar II's windows come from
  // FP10.pillarTwo.cells, the same list as the section C map. The ECF sits
  // beside Pillar II, drawn dashed: a separate fund, not a fifth pillar.
  // Each pillar is a <details>, so on narrow screens it collapses to its
  // heading; on wide screens all are open.
  function renderStructure() {
    const host = document.getElementById('fp10Structure');
    if (!host) return;

    const legendLabel = {};
    FP10.designLegend.forEach((l) => { legendLabel[l.key] = l.label; });

    // The colour is the only visible carrier of the category, so each
    // coded box also states it in text for screen readers.
    const box = (entry) => {
      const li = el('li', 'sm-window'
        + (entry.design ? ' sm-' + entry.design : '')
        + (entry.sub ? ' sm-sub' : ''));
      li.appendChild(el('span', 'sm-window-name', entry.name));
      if (entry.design && legendLabel[entry.design]) {
        li.appendChild(el('span', 'u-sr', '(' + legendLabel[entry.design] + ')'));
      }
      if (entry.note) li.appendChild(el('span', 'sm-window-note', entry.note));
      return li;
    };
    const boxList = (entries) => {
      const ul = el('ul', 'sm-windows');
      entries.forEach((e) => ul.appendChild(box(e)));
      return ul;
    };

    // Pillar II's windows, as structure entries.
    const windowEntry = (c) => ({
      name: c.row ? c.row + ' ‘' + c.name + '’' : c.name,
      design: legendLabel[c.state] ? c.state : null,
      note: c.state === 'vertical' ? (c.topic || c.detail) : c.detail,
    });
    const pillarTwoGroups = [
      ['Competitiveness Windows', 'competitiveness'],
      ['Society Windows', 'society'],
      ['Horizontal Window', 'horizontal'],
    ];

    const grid = el('div', 'sm-grid');
    const panels = [];

    FP10.pillars.forEach((p) => {
      const key = p.windowsFrom === 'pillarTwo';
      const d = el('details', 'sm-pillar' + (key ? ' sm-key' : ''));

      const sum = el('summary', 'sm-summary');
      sum.appendChild(el('span', 'sm-pillar-id', 'Pillar ' + p.id));
      sum.appendChild(el('span', 'sm-pillar-name', p.name));
      d.appendChild(sum);

      const body = el('div', 'sm-body');
      if (p.items) body.appendChild(boxList(p.items));
      if (key) {
        pillarTwoGroups.forEach(([label, group]) => {
          body.appendChild(el('div', 'sm-group-name', label));
          const cells = group === 'horizontal' ? cellsFor('horizontal') : pairedCells().filter((c) => c.pillarGroup === group);
          body.appendChild(boxList(cells.map(windowEntry)));
        });
      }
      if (p.extra) body.appendChild(boxList(p.extra));
      if (key) {
        const zoom = el('a', 'sm-zoom', 'Zoom into Pillar II ↓');
        zoom.href = '#c';
        body.appendChild(zoom);
      }

      d.appendChild(body);
      grid.appendChild(d);
      panels.push({ node: d, expanded: !!p.expanded });

      if (key) {
        const ecf = el('div', 'sm-ecf');
        ecf.appendChild(el('span', 'sm-ecf-tag', 'Separate fund'));
        ecf.appendChild(el('span', 'sm-ecf-name', FP10.ecf.name));
        ecf.appendChild(el('span', 'sm-ecf-note', FP10.ecf.note));
        grid.appendChild(ecf);
      }
    });

    const legend = el('div', 'sm-legend-wrap');
    legend.appendChild(el('p', 'sm-legend-title', FP10.designLegendTitle));
    const ul = el('ul', 'sm-legend');
    FP10.designLegend.forEach((l) => {
      const li = el('li', 'sm-legend-item');
      li.appendChild(el('span', `sm-swatch sm-${l.key}`));
      li.appendChild(el('span', null, l.label));
      ul.appendChild(li);
    });
    legend.appendChild(ul);

    host.textContent = '';
    host.appendChild(grid);
    host.appendChild(legend);
    host.appendChild(el('p', 'sm-note', FP10.designNote));

    // Open everything on wide screens, collapse to the key pillar on narrow
    // ones. Re-run only when the breakpoint is actually crossed, so a reader
    // who has opened a pillar by hand keeps it open while they scroll.
    const wide = window.matchMedia('(min-width: 761px)');
    const sync = () => panels.forEach((x) => { x.node.open = wide.matches || x.expanded; });
    sync();
    wide.addEventListener('change', sync);
  }

  // --- 4. Theme cards --------------------------------------------------
  function renderThemes() {
    const host = document.getElementById('fp10Themes');
    if (!host) return;

    const grid = el('div', 'tc-grid');
    FP10.themePairs.forEach((p) => {
      const card = el('article', 'tc-card');

      const pair = el('div', 'tc-pair');
      const c = el('div', 'tc-window');
      c.appendChild(el('span', 'tc-window-kind', 'Competitiveness'));
      c.appendChild(el('span', 'tc-window-name', p.competitiveness));
      const s = el('div', 'tc-window');
      s.appendChild(el('span', 'tc-window-kind', 'Society'));
      s.appendChild(el('span', 'tc-window-name', p.society));
      pair.appendChild(c);
      pair.appendChild(s);
      card.appendChild(pair);

      const chips = el('div', 'tc-chips');
      p.themes.forEach((t) => chips.appendChild(el('span', 'tc-chip', t)));
      card.appendChild(chips);

      const foot = el('a', 'tc-link', 'Your field is here. Add your signature →');
      foot.href = '#sign';
      card.appendChild(foot);

      grid.appendChild(card);
    });

    host.textContent = '';
    host.appendChild(grid);
  }

  // --- 5. "Now" line (page 1) ------------------------------------------
  // The current step of the timeline, so the line moves on by itself.
  function renderNow() {
    const host = document.getElementById('fp10Now');
    if (!host) return;
    const { steps, nowIndex } = timelineSteps();
    const now = steps[nowIndex];
    if (!now) { host.closest('.now-line').hidden = true; return; }
    // Mid-sentence here, so "Since Dec 2026" reads "since Dec 2026".
    host.textContent = now.step + ', ' + now.label.replace(/^Since /, 'since ');
  }

  // --- 6. The building (page 1) ----------------------------------------
  // FP10 drawn as a building: roof, four pillars, base. Pillar II holds
  // its windows as small cells, coloured by state. The figure is one
  // image to assistive tech, described by a generated aria-label.
  const cellsFor = (group) => FP10.pillarTwo.cells.filter((c) => c.pillarGroup === group);
  // A window's state label, from Jeroen's legend.
  const stateLabel = (key) => (FP10.designLegend.find((l) => l.key === key) || FP10.unmarked).label;
  const pairedCells = () => {
    // Reading order of the map: row I Competitiveness, row I Society, ...
    const out = [];
    ['I', 'II', 'III', 'IV'].forEach((row) => {
      ['competitiveness', 'society'].forEach((g) => {
        const c = FP10.pillarTwo.cells.find((x) => x.row === row && x.pillarGroup === g);
        if (c) out.push(c);
      });
    });
    return out;
  };

  function renderBuilding() {
    const host = document.getElementById('fp10Building');
    if (!host) return;
    const P = FP10.programme;
    const count = (k) => FP10.pillarTwo.cells.filter((c) => c.state === k).length;
    const total = FP10.pillarTwo.cells.length;

    host.setAttribute('role', 'img');
    host.setAttribute('aria-label',
      'FP10 drawn as a building: a roof marked ' + P.years.replace('–', ' to ') +
      ', four pillars with Pillar II, Competitiveness and Society, widest and highlighted, and a base reading ' +
      P.status.toLowerCase() + '. Inside Pillar II are its ' + total + ' windows: ' + count('vertical') +
      ' are green, where design research has a place of its own, and ' + count('horizontal') +
      ' are light blue, where design is applied to the window\u2019s sector.');

    const roof = el('div', 'bd-roof');
    roof.appendChild(el('span', 'bd-roof-name', P.name));
    roof.appendChild(el('span', 'bd-roof-years', P.years));

    const pillars = el('div', 'bd-pillars');
    FP10.pillars.forEach((p) => {
      const col = el('div', 'bd-pillar' + (p.id === 'II' ? ' bd-key' : ''));
      col.appendChild(el('b', 'bd-id', p.id));
      if (p.id === 'II') {
        const pairs = el('div', 'bd-cells');
        pairedCells().forEach((c) => pairs.appendChild(el('span', 'bd-cell bd-' + c.state)));
        const horiz = el('div', 'bd-cells bd-cells-h');
        cellsFor('horizontal').forEach((c) => horiz.appendChild(el('span', 'bd-cell bd-' + c.state)));
        col.appendChild(pairs);
        col.appendChild(horiz);
      }
      col.appendChild(el('span', 'bd-name', p.name));
      pillars.appendChild(col);
    });

    const base = el('div', 'bd-base');
    base.appendChild(el('span', 'bd-base-dot'));
    base.appendChild(document.createTextNode(P.status));

    host.textContent = '';
    host.append(roof, el('div', 'bd-beam'), pillars, base);
  }

  // --- 8. Pillar II map (In detail, section C) ----------------------------
  // Competitiveness | Society in rows I-IV, then the Horizontal window as
  // a row. Each cell is a button
  // that opens its quotes in a panel directly below its row. One open at
  // a time; opening another closes the first.
  const groupLabel = { competitiveness: 'Competitiveness', society: 'Society', horizontal: 'Horizontal window' };
  const cellTitle = (c) => (c.row ? groupLabel[c.pillarGroup] + ' ' + c.row : groupLabel.horizontal) + ': ' + c.name;

  // The text's own words first, then what we propose. A window with no
  // design wording says so as a proposal, not as a gap (2 Dec meeting).
  const quoteList = (c) => {
    const frag = document.createDocumentFragment();
    if (!c.quotes.length && c.note) frag.appendChild(el('p', 'mp-empty', c.note));
    c.quotes.forEach((q) => {
      const fig = el('figure', 'mp-quote');
      fig.appendChild(el('blockquote', 'mp-quote-text', '“' + q.text + '”'));
      fig.appendChild(el('figcaption', 'mp-quote-ref', q.ref));
      frag.appendChild(fig);
    });
    if (c.state !== 'unmarked') {
      const box = el('div', 'mp-propose');
      box.appendChild(el('span', 'mp-propose-head',
        c.quotes.length ? 'What we propose' : 'We propose design be included in this window'));
      if (c.propose) box.appendChild(el('p', 'mp-propose-text', c.propose));
      frag.appendChild(box);
    }
    return frag;
  };

  function renderMap() {
    const host = document.getElementById('fp10Map');
    if (!host) return;
    const buttons = [];
    const panels = [];

    const cellButton = (c, panelId) => {
      const b = el('button', 'mp-cell mp-' + c.state);
      b.type = 'button';
      b.id = 'cell-' + c.id;
      b.setAttribute('aria-expanded', 'false');
      b.setAttribute('aria-controls', panelId);
      if (c.row) {
        b.appendChild(el('span', 'u-sr', groupLabel[c.pillarGroup] + ' window '));
        b.appendChild(el('span', 'mp-cell-row', c.row));
      }
      b.appendChild(el('span', 'mp-cell-name', c.short));
      if (c.hint) b.appendChild(el('span', 'mp-cell-hint', c.hint));
      b.appendChild(el('span', 'u-sr', '(' + stateLabel(c.state) + ')'));
      b.addEventListener('click', () => toggle(c, b));
      buttons.push(b);
      return b;
    };

    const panel = (id) => {
      const p = el('div', 'mp-panel');
      p.id = id;
      p.hidden = true;
      panels.push(p);
      return p;
    };

    const toggle = (c, b) => {
      const wasOpen = b.getAttribute('aria-expanded') === 'true';
      buttons.forEach((x) => x.setAttribute('aria-expanded', 'false'));
      panels.forEach((p) => { p.hidden = true; p.textContent = ''; });
      if (wasOpen) return;
      const p = document.getElementById(b.getAttribute('aria-controls'));
      p.className = 'mp-panel mp-panel-' + c.state;
      p.appendChild(el('p', 'mp-panel-head', cellTitle(c) + (c.topic ? ' · ' + c.topic : '')));
      p.appendChild(quoteList(c));
      p.hidden = false;
      b.setAttribute('aria-expanded', 'true');
    };

    const map = el('div', 'mp');
    map.setAttribute('role', 'group');
    map.setAttribute('aria-label', 'Map of Pillar II windows');

    const heads = el('div', 'mp-heads');
    heads.setAttribute('aria-hidden', 'true');
    heads.append(el('span', null, groupLabel.competitiveness), el('span', null, groupLabel.society));
    map.appendChild(heads);

    ['I', 'II', 'III', 'IV'].forEach((row) => {
      const panelId = 'mp-panel-' + row;
      const r = el('div', 'mp-row');
      ['competitiveness', 'society'].forEach((g) => {
        const c = FP10.pillarTwo.cells.find((x) => x.row === row && x.pillarGroup === g);
        r.appendChild(cellButton(c, panelId));
      });
      map.appendChild(r);
      map.appendChild(panel(panelId));
    });

    map.appendChild(el('p', 'mp-head-h', groupLabel.horizontal));
    const h = el('div', 'mp-row mp-row-h');
    cellsFor('horizontal').forEach((c) => h.appendChild(cellButton(c, 'mp-panel-h')));
    map.appendChild(h);
    map.appendChild(panel('mp-panel-h'));
    const extra = FP10.pillars.find((p) => p.id === 'II').extra || [];
    if (extra.length) map.appendChild(el('p', 'mp-also', 'Pillar II also includes ' + extra.map((x) => x.name).join(', ') + '.'));

    host.textContent = '';
    host.appendChild(map);
  }

  // Legend for the map: the two states Pillar II's windows use and the one
  // unmarked window.
  function renderLegend() {
    const host = document.getElementById('fp10Legend');
    if (!host) return;
    const ul = el('ul', 'mp-legend');
    const item = (swatch, ...text) => {
      const li = el('li', 'mp-legend-item');
      li.appendChild(swatch);
      const t = el('span');
      t.append(...text);
      li.appendChild(t);
      ul.appendChild(li);
    };
    ['vertical', 'horizontal'].forEach((k) => item(el('span', 'mp-swatch mp-' + k), stateLabel(k)));
    const unmarked = FP10.pillarTwo.cells.filter((c) => c.state === 'unmarked').map((c) => c.name);
    if (unmarked.length) item(el('span', 'mp-swatch mp-unmarked'), FP10.unmarked.label + ': ' + unmarked.join(', '));
    const box = el('div', 'mp-legend-box');
    box.append(el('p', 'mp-legend-title', FP10.designLegendTitle), ul);
    host.textContent = '';
    host.appendChild(box);
  }

  // "All quotes, window by window": everything the map holds, as a list.
  function renderAllQuotes() {
    const host = document.getElementById('fp10AllQuotes');
    if (!host) return;
    const order = pairedCells().concat(cellsFor('horizontal'));
    const count = document.getElementById('fp10AllQuotesCount');
    if (count) count.textContent = String(order.length);
    const list = el('ol', 'aq-list');
    order.forEach((c) => {
      const li = el('li', 'aq-item');
      const head = el('p', 'aq-head');
      head.append(el('span', 'mp-swatch mp-' + c.state), cellTitle(c));
      li.appendChild(head);
      li.appendChild(el('p', 'aq-state', stateLabel(c.state) + (c.topic ? ' · ' + c.topic : '')));
      li.appendChild(quoteList(c));
      list.appendChild(li);
    });
    host.textContent = '';
    host.appendChild(list);
  }

  // --- 9. Evidence (In detail, section D) --------------------------------
  function renderEvidence() {
    const host = document.getElementById('fp10Evidence');
    if (!host) return;
    const E = FP10.evidence;
    host.textContent = '';
    E.quotes.forEach((q) => {
      const fig = el('figure', 'ev-quote');
      fig.appendChild(el('blockquote', 'ev-quote-text', '“' + q.text + '”'));
      fig.appendChild(el('figcaption', 'ev-quote-ref', q.ref));
      host.appendChild(fig);
    });
    const gap = el('p', 'ev-gap');
    gap.append(el('strong', null, 'What the text does not yet say: '), E.gap);
    host.appendChild(gap);
    host.appendChild(el('h3', 'ev-sources-head', 'Sources'));
    const ul = el('ul', 'ev-sources');
    E.sources.forEach((s) => ul.appendChild(el('li', null, s)));
    host.appendChild(ul);
  }

  function renderUpdated() {
    const host = document.getElementById('fp10Updated');
    if (!host) return;
    const d = new Date(FP10.lastUpdated + 'T12:00:00');
    host.textContent = 'Updated ' + d.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
  }

  const start = () => {
    renderTimeline();
    renderTrilogue();
    renderRoles();
    renderConnectors();
    renderStructure();
    renderThemes();
    renderNow();
    renderBuilding();
    renderLegend();
    renderMap();
    renderAllQuotes();
    renderEvidence();
    renderUpdated();
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start);
  } else {
    start();
  }
})();

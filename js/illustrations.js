/* =========================================================
   Page interne Illustrations (illustrations.html) — inventaire des illustrations en matrice de points
   Une ligne par illustration : [clé, nom, emplacements, réglages de la vignette (facultatif)]
     clé          : valeur de l'attribut data-… du composant, ou nom du fichier
     emplacements : [page (PAGES, avec #ancre de section si elle en a une), « section · carte »]
   À tenir à jour quand une illustration est ajoutée, déplacée ou retirée d'une page.
   Chargé avant reveal.js et les composants en points : ils initialisent les cartes créées ici.
   ========================================================= */
(() => {
  'use strict';

  const PAGES = {
    home: ['Accueil', 'index.html'],
    factory: ['Factory built', 'factory-built.html'],
    datacenter: ['Data center', 'data-center.html'],
    pharma: ['Science & Pharma', 'science-life-and-pharma.html'],
    energy: ['Energy', 'energy.html'],
    chemical: ['Chemical & Petrochemical', 'chemical-petrochemical.html'],
    about: ['About', 'about.html'],
    newsroom: ['Newsroom', 'newsroom.html'],
    resources: ['Resources', 'resources.html'],
    careers: ['Careers', 'careers.html'],
    spontaneous: ['Spontaneous application', 'spontaneous-application.html'],
    working: ['Travailler chez VERDON', 'work-at-verdon.html'],
    onboarding: ['Intégration, formation & évolution', 'integration-formation-evolution.html'],
    contact: ['Contact', 'contact.html'],
  };
  const FOOTER = Object.keys(PAGES).filter((p) => p !== 'working' && p !== 'onboarding').map((p) => [p, 'Footer']);
  const FIGURES = [['working#chiffres', 'Verdon en quelques chiffres']];

  const GROUPS = [
    { title: 'Pictogrammes', note: 'js/components/service-dots.js', type: 'picto', items: [
      ['skid', 'Skid technique', [['home', 'Our services · Integrated skids'], ['pharma', 'Selected projects · Pharmaceutical process skids'], ['resources', 'Process skids']]],
      ['support', 'Portique support de tuyauterie', [['home', 'Our services · Support structures'], ['energy#solutions', 'Systems & solutions · Steel structures'], ['about', 'A manufacturing partner · EN 1090: Structural Compliance'], ['resources', 'Pipe supports & racks'], ['resources', 'EN 1090 certificate']]],
      ['lowvoltage', 'Tableau basse tension', [['home', 'Our services · Low-voltage systems'], ['resources', 'Low-voltage switchboards']]],
      ['pipework', 'Conduites, coudes et vanne', [['home', 'Our services · Cooling and process pipework'], ['resources', 'Prefabricated pipework']]],
      ['aisle', 'Allée froide confinée', [['home', 'Our services · Aisle containment & cross-aisles'], ['resources', 'Cold aisle containment']]],
      ['power', 'Schéma unifilaire', [['home', 'Our services · Power distribution'], ['resources', 'Electrical rooms — single-line diagrams']]],
      ['liquid', 'Goutte et plaque froide', [['home', 'Our services · Liquid cooling'], ['resources', 'Liquid cooling assemblies']]],
      ['instrumentation', 'Transmetteurs, vanne et armoire', [['home', 'Our services · Instrumentation & control'], ['energy#solutions', 'Systems & solutions · Electrical & instrumentation'], ['resources', 'Instrumentation & control']]],
      ['hotaisle', 'Allée chaude confinée', [['home', 'Our services · Hot aisle containment'], ['resources', 'Hot aisle containment']]],
      ['fire', 'Sprinklers', [['home', 'Our services · Fire protection'], ['resources', 'Fire protection systems']]],
      ['pharma', 'Double hélice d’ADN', [['home', 'A manufacturing partner · Life science & pharmaceuticals'], ['about#sectors', 'Industrial capacity · Life science & pharmaceuticals'], ['resources', 'Science & Pharma sector brochure']]],
      ['energy', 'Pylône électrique', [['home', 'A manufacturing partner · Energy'], ['about#sectors', 'Industrial capacity · Energy'], ['resources', 'Energy sector brochure']]],
      ['datacenter', 'Baies de data center', [['home', 'A manufacturing partner · Data centers'], ['about#sectors', 'Industrial capacity · Data centers'], ['resources', 'Data center sector brochure']]],
      ['semiconductor', 'Wafer', [['home', 'A manufacturing partner · Semiconductors'], ['about#sectors', 'Industrial capacity · Semiconductors'], ['resources', 'Semiconductors sector brochure']]],
      ['leadtime', 'Chronomètre', [['factory', 'The Factory-Built advantage · Predictable lead times'], ['energy', 'The Verdon advantage · More predictable schedules'], ['resources', 'Factory-built vs. site-built: managing schedule risk']]],
      ['quality', 'Bouclier et coche', [['factory', 'The Factory-Built advantage · Factory-controlled quality'], ['energy', 'The Verdon advantage · Controlled quality'], ['about', 'A manufacturing partner · ISO 9001: Quality Management'], ['resources', 'ISO 9001 certificate']]],
      ['safety', 'Casque de chantier', [['energy', 'The Verdon advantage · Safer site execution'], ['chemical', 'The Verdon advantage · Safer site execution'], ['about', 'A manufacturing partner · MASE: Safety Excellence'], ['resources', 'MASE certificate']]],
      ['contractor', 'Gilet haute visibilité', [['about', 'A manufacturing partner · VCA: Contractor Safety']]],
      ['onsite', 'Grue à tour', [['factory', 'The Factory-Built advantage · Reduced on-site complexity'], ['datacenter#approach', 'Our approach · Site-ready integration'], ['pharma', 'The Verdon difference · Shorter on-site installation'], ['resources', 'Data hall cooling pipework — Belgium'], ['working#experience', 'Pourquoi nous rejoindre · Un impact visible']]],
      ['scale', 'Piles de modules', [['factory', 'The Factory-Built advantage · Built to scale'], ['resources', 'Factory-built systems']]],
      ['engineer', 'Module en perspective coté', [['factory#process', 'Our process · Engineer early'], ['datacenter#approach', 'Our approach · Early engineering'], ['resources', 'Aisle containment — BIM objects']]],
      ['procure', 'Fournisseurs vers l’entrepôt', [['factory#process', 'Our process · Anticipate procurement'], ['datacenter#approach', 'Our approach · Procurement forecasting'], ['resources', 'Planning long-lead equipment']]],
      ['manufacture', 'Usine à sheds', [['factory#process', 'Our process · Manufacture & validate'], ['datacenter#approach', 'Our approach · Factory-built quality'], ['resources', 'Designing systems for off-site manufacturing']]],
      ['deliver', 'Camion et module', [['factory#process', 'Our process · Deliver & integrate'], ['resources', 'Delivering modules across Europe']]],
      ['step-engineering', 'Clé à molette', [['factory', 'One integrated chain · Early engineering'], ['factory', 'Steps · Early engineering']]],
      ['step-procurement', 'Calendrier', [['factory', 'One integrated chain · Forecasting & procurement'], ['factory', 'Steps · Forecasting & procurement']]],
      ['step-manufacturing', 'Bras robotisé', [['factory', 'One integrated chain · Off-site manufacturing'], ['factory', 'Steps · Off-site manufacturing']]],
      ['step-testing', 'Manomètre', [['factory', 'One integrated chain · Factory testing'], ['factory', 'Steps · Factory testing']]],
      ['step-storage', 'Modules stockés et camion', [['factory', 'One integrated chain · Storage and logistics'], ['factory', 'Steps · Storage and logistics']]],
      ['step-installation', 'Module au crochet', [['factory', 'One integrated chain · Site installation'], ['factory', 'Steps · Site installation']]],
      ['step-commissioning', 'Module raccordé et coche', [['factory', 'One integrated chain · Commissioning support'], ['factory', 'Steps · Commissioning support']]],
      ['fb-standard', 'Un modèle, trois formats', [['factory', 'Industrial scale · Standardised processes'], ['resources', 'Pipe supports — standard details']]],
      ['fb-repeat', 'Trois usines identiques', [['factory', 'Industrial scale · Repeatable manufacturing'], ['resources', 'Verdon company brochure']]],
      ['fb-europe', 'Anneau de douze étoiles', [['factory', 'Industrial scale · Coordinated delivery'], ['resources', 'Electrical rooms for three sites — France']]],
      ['ph-pid', 'Schéma P&ID', [['pharma#approach', 'Our delivery model · Engineering']]],
      ['ph-orbital', 'Soudage orbital', [['pharma#approach', 'Our delivery model · Off-site manufacturing']]],
      ['ph-inspect', 'Loupe sur une soudure', [['pharma#approach', 'Our delivery model · Quality control']]],
      ['ph-fat', 'Liste de recette (FAT)', [['pharma#approach', 'Our delivery model · Factory acceptance testing']]],
      ['ph-install', 'Module descendu dans le bâtiment', [['pharma#approach', 'Our delivery model · Installation & qualification support']]],
      ['ph-lifecycle', 'Engrenage et flèche circulaire', [['pharma#approach', 'Our delivery model · Lifecycle maintenance'], ['energy#solutions', 'Systems & solutions · Maintenance & asset lifecycle'], ['chemical', 'Selected projects · Long-term maintenance partnerships']]],
      ['ph-clean', 'Flux laminaire et flacon', [['pharma', 'The Verdon difference · Reduced contamination risks']]],
      ['ph-capex', 'Dépenses sur la droite prévue', [['pharma', 'The Verdon difference · Greater CAPEX predictability'], ['energy', 'The Verdon advantage · Secured capital investment'], ['chemical', 'The Verdon advantage · Better CAPEX control']]],
      ['ph-docs', 'Liasse de documents', [['pharma', 'The Verdon difference · Qualification-ready systems'], ['pharma', 'Quality without compromise · Technical documentation'], ['chemical', 'Proven capabilities · Traceability']]],
      ['ph-partner', 'Un centre, quatre métiers', [['pharma', 'The Verdon difference · One integrated partner'], ['energy', 'The Verdon advantage · Integrated accountability'], ['chemical', 'The Verdon advantage · One coordinated partner']]],
      ['ph-cert', 'Certificat et sceau', [['pharma', 'Quality without compromise · Certifications & standards'], ['energy', 'Industrial capabilities · Certifications & technical standards'], ['chemical', 'Proven capabilities · Credentials & standards']]],
      ['ph-freeze', 'Lyophilisateur', [['pharma', 'Selected projects · Turnkey freeze-dryer cooling system']]],
      ['ph-vessel', 'Cuve à double enveloppe', [['pharma', 'Selected projects · High-purity piping & hygienic vessels']]],
      ['en-gas', 'Poste gaz', [['energy#solutions', 'Systems & solutions · Gas systems & skids']]],
      ['en-h2', 'Électrolyseur et stockage hydrogène', [['energy#solutions', 'Systems & solutions · Hydrogen systems']]],
      ['en-utility', 'Trois réseaux d’utilités', [['energy#solutions', 'Systems & solutions · Utility networks']]],
      ['en-vessel', 'Réservoir sous pression', [['energy#solutions', 'Systems & solutions · Pressure vessels & piping']]],
      ['en-uptime', 'Courbe de disponibilité', [['energy', 'The Verdon advantage · Lifecycle continuity'], ['chemical', 'The Verdon advantage · Greater asset availability']]],
      ['ch-shutdown', 'Vanne consignée', [['chemical#expertise', 'Areas of expertise · Shutdowns & turnarounds']]],
      ['ch-predictive', 'Pompe et capteur de vibrations', [['chemical#expertise', 'Areas of expertise · Industrial maintenance']]],
      ['ch-live', 'Dérivation sur collecteur en marche', [['chemical#expertise', 'Areas of expertise · Interventions on operating units']]],
      ['ch-cryo', 'Bouchon cryogénique', [['chemical', 'Selected projects · Cryogenic line plugging']]],
      ['ch-reactor', 'Réacteur de polymérisation', [['chemical', 'Selected projects · Polymerisation reactor']]],
      ['ch-site', 'Site pétrochimique', [['chemical', 'Selected projects · Operating petrochemical facility']]],
      ['cr-projects', 'Baie, fiole et pylône', [['careers#why', 'Why Verdon · Projects that matter'], ['spontaneous', 'Why Verdon · Projects that matter'], ['working#experience', 'Pourquoi nous rejoindre · Des défis techniques stimulants']]],
      ['cr-freedom', 'Ampoule', [['careers#why', 'Why Verdon · The freedom to make things happen'], ['spontaneous', 'Why Verdon · The freedom to make things happen'], ['working#experience', 'Pourquoi nous rejoindre · Une autonomie concrète']]],
      ['cr-grow', 'Marches et fanion', [['careers#why', 'Why Verdon · Grow with the company'], ['spontaneous', 'Why Verdon · Grow with the company'], ['working#experience', 'Pourquoi nous rejoindre · Des perspectives d’évolution']]],
      ['cr-team', 'Trois personnes et coche', [['careers#why', 'Why Verdon · A team focused on solutions'], ['spontaneous', 'Why Verdon · A team focused on solutions']]],
      ['if-leadership', 'Responsable et équipe', [['onboarding#academy', 'Verdon Academy · Leadership']]],
      ['if-metiers', 'Torche de soudage', [['onboarding#academy', 'Verdon Academy · Métiers']]],
      ['if-softskills', 'Bulles de dialogue', [['onboarding#academy', 'Verdon Academy · Soft skills']]],
      ['if-culture', 'Bouclier et cœur', [['onboarding#academy', 'Verdon Academy · Culture']]],
      ['if-jeunes', 'Jeune pousse', [['onboarding#academy', 'Verdon Academy · Jeunes']]],
    ] },
    { title: 'Scènes isométriques animées', note: 'js/components/iso-dots.js', type: 'iso', wide: true, items: [
      ['schedule', 'Planning compressé', [['datacenter', 'The growth of Data Centres · Increasing Schedule Pressure']]],
      ['integration', 'Systèmes assemblés autour des baies', [['datacenter', 'The growth of Data Centres · Complex Technical Integration']]],
      ['quality', 'Portique de mesure laser', [['datacenter', 'The growth of Data Centres · Uncompromising Quality Requirements']]],
      ['scale', 'Un module livré sur trois sites', [['datacenter', 'The growth of Data Centres · Deployment at Scale']]],
      ['invest', 'Piles de pièces', [['pharma', 'Industry challenges · Investment under pressure']]],
      ['annex', 'Salle propre', [['pharma', 'Industry challenges · Increasing regulatory requirements']]],
      ['continuity', 'Lignes en marche, module raccordé', [['pharma', 'Industry challenges · Operational continuity']]],
      ['qualify', 'Skid et dossier de qualification', [['pharma', 'Industry challenges · Qualification readiness']]],
      ['grid', 'Ligne haute tension', [['energy', 'Industry challenges · Grid investment']]],
      ['transformer', 'Transformateur et calendrier', [['energy', 'Industry challenges · Equipment lead time']]],
      ['overrun', 'Piles de coût au-delà du budget', [['energy', 'Industry challenges · Cost overruns']]],
      ['delay', 'Chantier en retard', [['energy', 'Industry challenges · Project delays']]],
      ['gasprice', 'Deux lignes, deux factures de gaz', [['chemical', 'The challenge · Rising energy costs']]],
      ['power', 'Presse des marges', [['chemical', 'The challenge · Pressure on Belgian industry']]],
      ['queue', 'File de raccordement au réseau', [['chemical', 'The challenge · Delayed electrification']]],
      ['closures', 'Complexe chimique, une unité fermée', [['chemical', 'The challenge · Industrial capacity under threat']]],
    ] },
    { title: 'Maquettes 3D interactives', note: 'js/components/package-3d.js — aperçus fixes ici, maquette manipulable sur la page', type: 'shot', wide: true, items: [
      ['package', 'Package factory-built (data hall)', [['home', 'One integrated package'], ['datacenter', 'One partner']], 'assets/package-3d-poster.webp'],
      ['pharma', 'Process package pharma', [['pharma#capabilities', 'What we deliver']], 'assets/pharma-3d-poster.webp'],
      ['energy', 'Installation énergétique', [['energy#scope', 'Our scope of intervention']], 'assets/energy-3d-poster.webp'],
      ['chemical', 'Unité de procédé chimique', [['chemical#scope', 'Our scope']], 'assets/chemical-3d-poster.webp'],
    ] },
    { title: 'Vidéo et image', note: 'assets/ — aperçu fixe de la vidéo', type: 'shot', wide: true, items: [
      ['hero-dots-1080.mp4', 'Vidéo du hero', [['home', 'Hero']], 'assets/hero-dots-poster.webp'],
      ['campus-a.webp', 'Campus Verdon', [['home', 'What’s moving in your industry · image du 3e article']], 'assets/campus-a.webp'],
    ] },
    { title: 'Carte et signature', note: 'js/components/europe-map.js et wordmark-dots.js', type: 'map', wide: true, items: [
      ['europe-dots', 'Carte de l’Europe', FOOTER],
      ['europe-dots-fine', 'Carte de l’Europe, grille fine', [['pharma', 'Industrial strength'], ['contact', 'Our locations']]],
      ['wordmark-dots', 'Signature « verdon groupe »', FOOTER],
    ] },
    { title: 'Chiffres en points', note: 'js/work-at-verdon.js', type: 'figure', items: [
      ['45 points', '45+ ans d’expertise industrielle', FIGURES, [45, 9]],
      ['900 points', '900+ personnes', FIGURES, [900, 30]],
      ['5 points', '5 sites industriels', FIGURES, [5, 5]],
      ['180 points', '180 000 m²', FIGURES, [180, 18]],
      ['14 points', '14 projets hyperscale', FIGURES, [14, 7]],
      ['65 points', '650 MW', FIGURES, [65, 13]],
    ] },
    { title: 'Dans le projet, sur aucune page', note: 'fichiers conservés dans assets/', type: 'shot', wide: true, items: [
      ['campus', 'Campus Verdon, maquette 3D', [], 'assets/campus-3d-poster.webp'],
      ['hero-3d', 'Maquette 3D du hero', [], 'assets/hero-3d-poster.webp'],
      ['dot-hero-a.webp', 'Image fixe du hero', [], 'assets/dot-hero-a.webp'],
    ] },
  ];

  const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
  const pageOf = (place) => place[0].split('#')[0];

  // n points sur cols colonnes, dernière rangée incomplète comprise (version fixe de [data-wv-dots])
  const figure = ([n, cols]) => {
    const dots = Array.from({ length: n }, (_, i) => `<circle cx="${(i % cols) + 0.5}" cy="${Math.floor(i / cols) + 0.5}" r=".34"/>`);
    return `<svg class="ilfig" viewBox="0 0 ${cols} ${Math.ceil(n / cols)}">${dots.join('')}</svg>`;
  };
  const THUMBS = {
    picto: (key) => `<div class="gdots${key.startsWith('step-') ? ' ilstep' : ''}" data-service-dots="${key}"><canvas></canvas></div>`,
    iso: (key) => `<div class="ilfill" data-iso-dots="${key}"><canvas></canvas></div>`,
    shot: (key, src) => `<img class="ilshot" src="${src}" alt="" loading="lazy" decoding="async">`,
    map: (key) => (key === 'wordmark-dots'
      ? '<div class="wmark ilmark" data-wordmark data-src="assets/wordmark-dots.json"><canvas class="wmark__canvas"></canvas></div>'
      : `<div class="emap ilfill" data-europe-map data-src="assets/${key}.json"><canvas class="emap__canvas"></canvas></div>`),
    figure: (key, size) => figure(size),
  };

  const card = (type, [key, name, places, option]) => {
    const dark = type === 'iso' || type === 'shot' || key.startsWith('step-');
    const list = places.map((p) => {
      const [label, file] = PAGES[pageOf(p)];
      const hash = p[0].includes('#') ? p[0].slice(p[0].indexOf('#')) : '';
      return `<li><a href="${file}${hash}">${esc(label)}</a> <span>${esc(p[1])}</span></li>`;
    });
    return `<article class="rscard ilcard ilcard--${type}" data-reveal="fade" data-pages="${[...new Set(places.map(pageOf))].join(' ')}">
      <div class="rscard__thumb${dark ? ' rscard__thumb--dark' : ''}" aria-hidden="true">${THUMBS[type](key, option)}</div>
      <div class="rscard__body">
        <h3 class="rscard__title">${esc(name)}</h3>
        <p class="ilcard__key">${esc(key)}</p>
        <ul class="ilcard__places">${list.join('') || '<li><span>Aucune page</span></li>'}</ul>
      </div>
    </article>`;
  };

  const groupsEl = document.querySelector('[data-il-groups]');
  groupsEl.innerHTML = GROUPS.map((g) => `<section class="ilgroup${g.wide ? ' ilgroup--wide' : ''}">
    <div class="ilgroup__head">
      <h2 class="h4">${g.title} <span class="ilgroup__n">${g.items.length}</span></h2>
      <p class="p p--muted">${g.note}</p>
    </div>
    <div class="rsgrid" data-reveal-stagger="0">${g.items.map((item) => card(g.type, item)).join('')}</div>
  </section>`).join('');

  const cards = [...groupsEl.querySelectorAll('.ilcard')];
  const on = (el, page) => page === 'all' || el.dataset.pages.split(' ').includes(page);
  const used = cards.filter((el) => el.dataset.pages).length;
  document.querySelector('[data-il-total]').textContent = `${used} illustrations sur ${Object.keys(PAGES).length} pages, ${cards.length - used} inutilisées`;

  // filtre par page
  const tabs = document.querySelector('[data-il-tabs]');
  tabs.insertAdjacentHTML('beforeend', [['all', ['Toutes']], ...Object.entries(PAGES)].map(([page, [label]]) =>
    `<label class="rstab"><input type="radio" name="page" value="${page}"${page === 'all' ? ' checked' : ''}><span class="rstab__label">${esc(label)}<sup class="rstab__n">${cards.filter((el) => on(el, page)).length}</sup></span></label>`).join(''));
  const filter = () => {
    const page = tabs.querySelector(':checked').value;
    cards.forEach((el) => { el.hidden = !on(el, page); });
    groupsEl.querySelectorAll('.ilgroup').forEach((g) => {
      const n = g.querySelectorAll('.ilcard:not([hidden])').length;
      g.hidden = !n;
      g.querySelector('.ilgroup__n').textContent = n;
    });
  };
  tabs.addEventListener('change', filter);
  filter();   // le navigateur peut rétablir l'onglet choisi au rechargement
})();

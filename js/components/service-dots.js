/* =========================================================
   Composant « Service dots » — pictogramme en matrice de points de chaque carte « Our services »
   et « Expertises » de l'accueil, et des cartes « The Factory-Built advantage » et « Our process »
   de la page Factory built (à la place des étoiles), dessiné en canvas : grille de 24 × 16 points sur les cartes.
   Même composant, en pleine vignette et en clair sur fond sombre, sur les vignettes « One integrated chain »
   et les calques du visuel des Steps (grilles de 20 × 25 : la taille est lue dans la grille).
   Grilles de 24 × 16 sur les pages isométriques du panneau « Industrial scale » (survol : la page entière)
   et sur les cartes de certification de la page About (dont la feuille EcoVadis) ; vignettes des fichiers de la page Resources (survol : la carte entière) ;
   page Science & Pharma : étapes « Our approach », bénéfices, listes de la section qualité, cartes des projets (clés ph-…) ;
   page Energy : cartes « Systems & solutions », bénéfice « Lifecycle continuity » (clés en-…) ;
   page Chemical & Petrochemical : cartes « Areas of expertise » et projets (clés ch-…) ;
   page Careers : cartes « Why Verdon » (clés cr-…) ;
   page Intégration, formation & évolution : pôles de la Verdon Academy (clés if-…).
   Légende des grilles (ARTS) :
     '#' trait (couleur du texte, --ink)        '+' remplissage (gris, --ink-2)
     'o' trait parcouru par le flux (--ink)      '~' fluide parcouru par le flux (gris, --ink-2)
     '.' point éteint (fond de la matrice, très léger)
     src : points de départ du flux [x, y]
   Couleurs de repos : --dots-ink et --dots-muted sur un conteneur remplacent --ink et --ink-2 (fond sombre).
   --dots-scale (< 1) réduit le dessin au centre d'une matrice plus fine, qui remplit toujours l'élément.
   Au survol de la carte, des impulsions partent des sources et suivent le tracé (câbles, tuyaux, air,
   charges dans la structure) : la distance est mesurée de proche en proche le long des points flux.
   En passant, un point quitte sa couleur de repos pour le dégradé habituel
   (lilas → pêche → ambre → vert, --gt-c1…--gt-c4) et grossit un peu.
   Apparition : quand la carte reçoit .is-in (reveal.js), les points montent du bas,
   puis un premier passage du flux montre ce que le pictogramme illustre.
   L'événement « service-dots:play » sur l'élément relance un passage du flux (étape active des Steps).
   La boucle ne tourne que pendant l'apparition et le flux.
   ========================================================= */
(() => {
  'use strict';
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const DOT = 0.27;       // rayon d'un point, en fraction du pas de la grille
  const GROW = 0.6;        // grossissement d'un point au plus fort du flux (les couleurs pastel restent lisibles)
  const SPEED = 16;        // vitesse des impulsions (points / s)
  const WAVE = 12;         // écart entre deux impulsions (points)
  const TAIL = 0.6;        // longueur de la traînée derrière une impulsion, en fraction de WAVE
  const FADE = 0.3;        // constante de temps d'allumage / d'extinction du flux (s)
  const START = 0.2;       // délai de l'apparition après .is-in sur la carte (s)
  const RISE = 0.55;       // durée de la montée de bas en haut (s)
  const JITTER = 0.15;     // désordre ajouté au délai de chaque point (s)
  const POP = 0.45;        // durée d'apparition d'un point (s)
  const INTRO_FLOW = 1.6;  // durée du premier passage du flux après l'apparition (s)
  const BUCKETS = 32;      // niveaux de couleur du flux
  const REVEAL_END = RISE + JITTER + POP;

  const ARTS = {
    // skid : cuve, pompe et échangeur sur un châssis commun, reliés par la tuyauterie
    skid: { src: [[0, 7]], grid: [
      '........................',
      '........................',
      '..###...................',
      '.#...#..................',
      '.#...#..#####..######...',
      '.#...#..#####..#~~~~~~~~',
      '.#~~~#....#....#~...#...',
      '~~~~~#...###...#~~~~#...',
      '.#~~~#..#...#..#...~#...',
      '.#~~~~~~~~~~~~~~~~~~#...',
      '..###...#...#..#....#...',
      '.#...#...###...######...',
      '########################',
      '#...#...#...#...#...#..#',
      '########################',
      '........................',
    ] },
    // portique : les tuyaux reposent sur la poutre, les charges descendent jusqu'aux pieds
    support: { src: [[11, 6], [12, 6]], grid: [
      '........................',
      '...###.....###..........',
      '..#...#...#...#...##....',
      '..#...#...#...#..#..#...',
      '..#...#...#...#..#..#...',
      '...###.....###....##....',
      '.oooooooooooooooooooooo.',
      '.o....................o.',
      '.oo..................oo.',
      '.o.o................o.o.',
      '.o..o..#++++++++#..o..o.',
      '.o...o.##########.o...o.',
      '.oooooooooooooooooooooo.',
      '.o....................o.',
      '.o....................o.',
      'ooo..................ooo',
    ] },
    // tableau basse tension : arrivée par le bas, jeux de barres, rangées de disjoncteurs
    lowvoltage: { src: [[6, 15]], grid: [
      '...##################...',
      '...#................#...',
      '...#..ooooooooooooo.#...',
      '...#..o.#.#.#.#.#.#.#...',
      '...#..o.#.#.#.#.#.#.#...',
      '...#..o.#.#.#.#.#.#.#...',
      '...#..o.............#...',
      '...#..o.............#...',
      '...#..ooooooooooooo.#...',
      '...#..o.#.#.#.#.#.#.#...',
      '...#..o.#.#.#.#.#.#.#...',
      '...#..o.#.#.#.#.#.#.#...',
      '...#..o.............#...',
      '...#..o.............#...',
      '...###o##############...',
      '....#.o............#....',
    ] },
    // deux conduites en parallèle avec coudes, brides et vanne
    pipework: { src: [[0, 3], [0, 8]], grid: [
      '..........###...........',
      '......#....#............',
      '####################....',
      '~~~~~~~~~~~~~~~~~~~~#...',
      '###################~#...',
      '......#...........#~#...',
      '.........#........#~#...',
      '###############...#~#...',
      '~~~~~~~~~~~~~~~#..#~#...',
      '##############~#..#~#...',
      '.........#...#~#..#~#...',
      '.............#~#.##~##..',
      '.............#~#..#~#...',
      '............##~##.#~#...',
      '.............#~#..#~#...',
      '.............#~#..#~#...',
    ] },
    // allée froide confinée : l'air monte du faux plancher et traverse les serveurs des deux baies
    aisle: { src: [[0, 15]], grid: [
      '........................',
      '..####################..',
      '..#....#........#....#..',
      '..#oooo~~~....~~~oooo#..',
      '..#....#.~....~.#....#..',
      '..#oooo~~~....~~~oooo#..',
      '..#....#.~....~.#....#..',
      '..#oooo~~~....~~~oooo#..',
      '..#....#.~....~.#....#..',
      '..#oooo~~~....~~~oooo#..',
      '..#....#.~....~.#....#..',
      '..#oooo~~~....~~~oooo#..',
      '..#....#.~....~.#....#..',
      '..#....#.~....~.#....#..',
      '#########~####~#########',
      '~~~~~~~~~~~~~~~.........',
    ] },
    // schéma unifilaire : transformateur, jeu de barres, départs vers les charges
    power: { src: [[10, 9]], grid: [
      '.........###............',
      '........#...#...........',
      '........#...#...........',
      '........#...#...........',
      '.........###............',
      '........#...#...........',
      '........#...#...........',
      '........#...#...........',
      '.........###............',
      '..........o.............',
      '..ooooooooooooooooo.....',
      '..o...o...o...o...o.....',
      '..o...o...o...o...o.....',
      '.ooo.ooo.ooo.ooo.ooo....',
      '.ooo.ooo.ooo.ooo.ooo....',
      '.ooo.ooo.ooo.ooo.ooo....',
    ] },
    // goutte et puce : boucle d'eau à travers la plaque froide en serpentin
    liquid: { src: [[7, 5]], grid: [
      '........................',
      '..............#.#.#.#...',
      '....#.......##########..',
      '...#+#......#........#..',
      '...#+#......#........##.',
      '..#+++#ooooooooooooo.#..',
      '.#+++++#....#......o.##.',
      '#+++++++#...#.oooooo.#..',
      '#+++++++#...#.o......##.',
      '#+++++++#...#.oooooo.#..',
      '#+++++++#...#......o.##.',
      '.#+++++#oooooooooooo.#..',
      '..#####.....#........#..',
      '............##########..',
      '..............#.#.#.#...',
      '........................',
    ] },
    // instrumentation et contrôle : le fluide passe sous deux transmetteurs et une vanne de régulation,
    // leurs signaux remontent jusqu'à l'armoire, dont l'écran et les voyants s'allument
    instrumentation: { src: [[0, 13]], grid: [
      '................########',
      '................#......#',
      '...ooooooooooooooo~~~~.#',
      '...o...o....o...#.~~~~.#',
      '...o...o...ooo..#.o.o..#',
      '..ooo.ooo.ooooo.#......#',
      '..ooo.ooo...o...#.#.#..#',
      '...o...o....o...#.#.#..#',
      '...o...o....o...#......#',
      '...o...o....o...########',
      '...o...o....o...........',
      '...o..#o#..#o#..........',
      '###o###o####o###########',
      '~~~~~~~~~~~~~~~~~~~~~~~~',
      '########################',
      '......###..###.....##...',
    ] },
    // allée chaude confinée : l'air de la salle traverse les serveurs vers l'allée fermée,
    // monte et repart par la cheminée vers le plénum
    hotaisle: { src: [[1, 5], [1, 7], [1, 9], [1, 11], [22, 5], [22, 7], [22, 9], [22, 11]], grid: [
      '##########~..~##########',
      '.........#~..~#.........',
      '.........#~..~#.........',
      '..########~..~########..',
      '..#....#..~..~..#....#..',
      '.~~oooo~~~~..~~~~oooo~~.',
      '..#....#..~..~..#....#..',
      '.~~oooo~~~~..~~~~oooo~~.',
      '..#....#..~..~..#....#..',
      '.~~oooo~~~~..~~~~oooo~~.',
      '..#....#..~..~..#....#..',
      '.~~oooo~~~~..~~~~oooo~~.',
      '..#....#........#....#..',
      '..#....#........#....#..',
      '..######........######..',
      '########################',
    ] },
    // protection incendie : l'eau suit le collecteur sous la dalle, descend aux sprinklers et pleut sous les déflecteurs
    fire: { src: [[0, 3]], grid: [
      '........#.......#.......',
      '........#.......#.......',
      '.......###.....###......',
      'ooooooooooooooooooooo...',
      '....o.......o.......o...',
      '...#o#.....#o#.....#o#..',
      '..#ooo#...#ooo#...#ooo#.',
      '...~.~.....~.~.....~.~..',
      '..~.~.~...~.~.~...~.~.~.',
      '...~.~.....~.~.....~.~..',
      '..~.~.~...~.~.~...~.~.~.',
      '...~.~.....~.~.....~.~..',
      '..~.~.~...~.~.~...~.~.~.',
      '....~.......~.......~...',
      '........................',
      '########################',
    ] },

    /* --- cartes « Expertises » --- */
    // sciences de la vie : double hélice d'ADN, le flux court le long des brins
    pharma: { src: [[0, 3], [0, 12]], grid: [
      '........................',
      '........................',
      '........................',
      'oo........oooo........oo',
      '.ooo....ooo..ooo....ooo.',
      '.+.oo..oo..+.+.oo..oo..+',
      '.+..oooo.+.+.+..oooo.+.+',
      '.+.+.oo..+.+.+.+.oo..+.+',
      '.+.+.oo..+.+.+.+.oo..+.+',
      '.+..oooo.+.+.+..oooo.+.+',
      '.+.oo..oo..+.+.oo..oo..+',
      '.ooo....ooo..ooo....ooo.',
      'oo........oooo........oo',
      '........................',
      '........................',
      '........................',
    ] },
    // énergie : pylône à treillis, le courant passe d'un câble à l'autre par les consoles
    energy: { src: [[0, 6], [0, 10]], grid: [
      '...........##...........',
      '..........#..#..........',
      '..........#..#..........',
      '..oooooooooooooooooooo..',
      '..o.......#..#.......o..',
      '.o.........##.........o.',
      'o.........#..#.........o',
      '....oooooooooooooooo....',
      '....o....#....#....o....',
      '...o.....##..##.....o...',
      'ooo.....#..##..#.....ooo',
      '........#..##..#........',
      '.......#..#..#..#.......',
      '.......#.#....#.#.......',
      '......#.#......#.#......',
      '......##........##......',
    ] },
    // data centers : trois baies vues de face, l'activité balaie les serveurs
    datacenter: { src: [[0, 8]], grid: [
      '........................',
      '#######.#######.#######.',
      '#.....#.#.....#.#.....#.',
      '#~~~~##.#~~~~##.#~~~~##.',
      '#.....#.#.....#.#.....#.',
      '#~~~~##.#~~~~##.#~~~~##.',
      '#.....#.#.....#.#.....#.',
      '#~~~~##.#~~~~##.#~~~~##.',
      '#.....#.#.....#.#.....#.',
      '#~~~~##.#~~~~##.#~~~~##.',
      '#.....#.#.....#.#.....#.',
      '#~~~~##.#~~~~##.#~~~~##.',
      '#.....#.#.....#.#.....#.',
      '#.....#.#.....#.#.....#.',
      '#######.#######.#######.',
      '.#...#...#...#...#...#..',
    ] },
    // semi-conducteurs : wafer et ses puces, qui s'allument en anneaux depuis le centre
    semiconductor: { src: [[11, 7]], grid: [
      '.........######.........',
      '.......##..~~..##.......',
      '......##...~~...##......',
      '.....##..........##.....',
      '.....#..~~.~~.~~..#.....',
      '....#...~~.~~.~~...#....',
      '....#..............#....',
      '....#~~.~~.~~.~~.~~#....',
      '....#~~.~~.~~.~~.~~#....',
      '....#..............#....',
      '....#...~~.~~.~~...#....',
      '.....#..~~.~~.~~..#.....',
      '.....##..........##.....',
      '......##...~~...##......',
      '.......##..~~..##.......',
      '.........######.........',
    ] },

    /* --- page Factory built : cartes « The Factory-Built advantage » --- */
    // délais maîtrisés : chronomètre, le cadran se remplit dans le sens horaire depuis midi
    leadtime: { src: [[12, 4], [13, 4]], grid: [
      '........................',
      '..........####..........',
      '...........##....##.....',
      '...........##....##.....',
      '.........###ooo.#.......',
      '........#..++..o........',
      '.......o........o.......',
      '......o.......#..o......',
      '......o......#...o......',
      '......o+...##...+o......',
      '......o+...##...+o......',
      '......o..........o......',
      '......o..........o......',
      '.......o........o.......',
      '........o..++..o........',
      '.........oooooo.........',
    ] },
    // qualité contrôlée en usine : bouclier parcouru depuis le haut, coche tracée de gauche à droite
    quality: { src: [[7, 7], [11, 1], [12, 1]], grid: [
      '........................',
      '.....oooooooooooooo.....',
      '....o..............o....',
      '....o..............o....',
      '....o..............o....',
      '....o...........oo.o....',
      '....o..........oo..o....',
      '....o..oo.....oo...o....',
      '....o...oo...oo....o....',
      '.....o...oo.oo....o.....',
      '.....o....ooo.....o.....',
      '......o....o.....o......',
      '.......o........o.......',
      '........o......o........',
      '.........oo..oo.........',
      '...........oo...........',
    ] },
    // sécurité (MASE, page About) : casque de chantier, le flux part du sommet et descend la coque jusqu'à la visière
    safety: { src: [[11, 2], [12, 2]], grid: [
      '........................',
      '........................',
      '..........oooo..........',
      '.......ooo.++.ooo.......',
      '......o....++....o......',
      '.....o.....++.....o.....',
      '....o......++......o....',
      '....o......++......o....',
      '...o.......++.......o...',
      '...o.......++.......o...',
      '...o.......++.......o...',
      '..oooooooooooooooooooo..',
      '.o....................o.',
      'oooooooooooooooooooooooo',
      '........................',
      '........................',
    ] },
    // sécurité des intervenants (VCA, page About) : gilet haute visibilité, le flux part des épaules,
    // descend les bretelles réfléchissantes et gagne les deux bandes
    contractor: { src: [[8, 0], [16, 0]], grid: [
      '.......ooo.....ooo......',
      '......o.~.o...o.~.o.....',
      '......o.~.o...o.~.o.....',
      '......o.~..o.o..~.o.....',
      '......o.~..o.o..~.o.....',
      '......o.~...o...~.o.....',
      '.....o..~...o...~..o....',
      '....o...~...o...~...o...',
      '....o...~...o...~...o...',
      '....o~~~~~~~o~~~~~~~o...',
      '....o~~~~~~~o~~~~~~~o...',
      '....o.......o.......o...',
      '....o~~~~~~~o~~~~~~~o...',
      '....o~~~~~~~o~~~~~~~o...',
      '....o.......o.......o...',
      '....ooooooooooooooooo...',
    ] },
    // notation RSE (EcoVadis Committed, page About) : une feuille inclinée dans un macaron ; le flux part du bas
    // du macaron, en fait le tour et monte la tige puis la nervure jusqu'à la pointe de la feuille
    ecovadis: { src: [[11, 15], [12, 15]], grid: [
      '.........oooooo.........',
      '.......oo......oo.......',
      '......o..........o......',
      '.....o..........o.o.....',
      '....o........ooo...o....',
      '....o......oo~oo...o....',
      '....o.....o~~o~o...o....',
      '....o....o~~o~o....o....',
      '....o....o~o~~o....o....',
      '....o...o~o~~o.....o....',
      '....o...oo~oo......o....',
      '....o...ooo........o....',
      '.....o..o.........o.....',
      '......o..o.......o......',
      '.......oo.o....oo.......',
      '.........oooooo.........',
    ] },
    // moins de travaux sur site : grue à tour, le levage passe par la flèche et le câble jusqu'au module
    onsite: { src: [[5, 2]], grid: [
      '...#....................',
      '..#.#...................',
      '#####ooooooooooo#######.',
      '++#.#..........o........',
      '++###..........o........',
      '..#.#.........ooo.......',
      '..###........o...o......',
      '..#.#......oo.....oo....',
      '..###.....ooooooooooo...',
      '..#.#.....o~~~~~~~~~o...',
      '..###.....o~~~~~~~~~o...',
      '..#.#.....o~~~~~~~~~o...',
      '..###.....ooooooooooo...',
      '..#.#...................',
      '..###.....##.......##...',
      '########################',
    ] },
    // industrialisation : le même module répété en piles croissantes, allumées de proche en proche
    scale: { src: [[0, 13]], grid: [
      '..................ooooo.',
      '..................o~~~o.',
      '..................ooooo.',
      '........................',
      '............ooooo.ooooo.',
      '............o~~~o.o~~~o.',
      '............ooooo.ooooo.',
      '........................',
      '......ooooo.ooooo.ooooo.',
      '......o~~~o.o~~~o.o~~~o.',
      '......ooooo.ooooo.ooooo.',
      '........................',
      'ooooo.ooooo.ooooo.ooooo.',
      'o~~~o.o~~~o.o~~~o.o~~~o.',
      'ooooo.ooooo.ooooo.ooooo.',
      '########################',
    ] },

    /* --- page Factory built : cartes « Our process » --- */
    // concevoir tôt : module en perspective et sa cote, les arêtes se tracent comme sur un plan
    engineer: { src: [[3, 8]], grid: [
      '........................',
      '...........oo...........',
      '.........oo..oo.........',
      '.......oo......oo.......',
      '.....oo..........oo.....',
      '++.oo..............oo...',
      '+..o.oo..........oo.o...',
      '+..o...oo......oo...o...',
      '+..o.....oo..oo.....o...',
      '+..o.......oo.......o...',
      '+..o.......oo.......o...',
      '++.oo......oo......oo...',
      '.....oo....oo....oo.....',
      '.......oo..oo..oo.......',
      '.........oooooo.........',
      '...........oo...........',
    ] },
    // approvisionnement : trois fournisseurs convergent vers l'entrepôt
    procure: { src: [[0, 2], [0, 7], [0, 12]], grid: [
      '..................#.....',
      'ooooo...........##.##...',
      'o~~~ooo.......##.....##.',
      'ooooo..o.....#.........#',
      '........o....#.........#',
      '.........o...#.o.......#',
      'ooooo.....o..#..o......#',
      'o~~~oooooooooooooo.....#',
      'ooooo.....o..#..o......#',
      '.........o...#.o.......#',
      '........o....#.........#',
      'ooooo..o.....#..#####..#',
      'o~~~ooo......#..#~~~#..#',
      'ooooo........#..#...#..#',
      '.............#..#~~~#..#',
      '............############',
    ] },
    // fabriquer et valider : usine à sheds, le convoyeur sort les modules vers la coche de validation
    manufacture: { src: [[0, 12]], grid: [
      '........................',
      '........................',
      '....#....#....#.........',
      '...##...##...##.........',
      '..#.#..#.#..#.#.........',
      '.#..#.#..#.#..#.........',
      '###############...oooo..',
      '#.............#..o....o.',
      '#.............#.o......o',
      '#.............#.o....o.o',
      '#..~~....~~...#.o.o.o..o',
      '#..~~....~~...#.o..o...o',
      'oooooooooooooooo.o....o.',
      '#.+..+..+..+..#...oooo..',
      '#.............#.........',
      '###############.........',
    ] },
    // livrer et intégrer : camion chargé d'un module, lignes de vitesse et route qui filent vers l'arrière
    deliver: { src: [[2, 4], [2, 6], [2, 8], [23, 15]], grid: [
      '........................',
      '........................',
      '........................',
      '....###########.........',
      '~~~.#+++++++++#.####....',
      '....#+++++++++#.#+++#...',
      '~~~.#+++++++++#.#++++#..',
      '....#+++++++++#.#.....#.',
      '~~~.#+++++++++#.#.....#.',
      '....###########.#.....#.',
      '..#####################.',
      '.....###..###.....###...',
      '.....#.#..#.#.....#.#...',
      '.....###..###.....###...',
      '........................',
      '~~~~~~~~~~~~~~~~~~~~~~~~',
    ] },

    /* --- page Factory built : vignettes « One integrated chain » et calques du visuel des Steps (20 × 25, fond sombre),
       dans l'ordre des étapes ; même dessin sur la vignette et sur le calque de la même étape --- */
    // conception en amont : clé à molette (mors fixe à bec, mors mobile, molette crantée), le flux remonte le manche jusqu'aux mors
    'step-engineering': { src: [[9, 23], [10, 23], [11, 23]], grid: [
      '....................',
      '..ooooooo...........',
      '..o++++oo...........',
      '..o++++o...oooooo...',
      '..o++++o...o++++o...',
      '..o++++o...o++++o...',
      '..o++++ooooo++++o...',
      '..o+++++++oooooooo..',
      '..o+++++++o~.~.~.o..',
      '..o+++++++o~.~.~.o..',
      '...o++++++oooooooo..',
      '....o+++++++++++o...',
      '.....o+++++++++o....',
      '......o+++++++o.....',
      '.......o+++++o......',
      '.......o+++++o......',
      '.......o+++++o......',
      '.......o+++++o......',
      '.......o+++++o......',
      '.......o+++++o......',
      '.......o++.++o......',
      '.......o+...+o......',
      '.......o++.++o......',
      '........ooooo.......',
      '....................',
    ] },
    // anticipation des achats : calendrier, les jours défilent jusqu'à la date réservée (en blanc)
    'step-procurement': { src: [[4, 10]], grid: [
      '....................',
      '....................',
      '......#......#......',
      '......#......#......',
      '..################..',
      '..#+++#++++++#+++#..',
      '..#++++++++++++++#..',
      '..#++++++++++++++#..',
      '..#..............#..',
      '..#..............#..',
      '..#.~~.~~.~~.~~..#..',
      '..#.~~.~~.~~.~~..#..',
      '..#..............#..',
      '..#.~~.~~.~~.~~..#..',
      '..#.~~.~~.~~.~~..#..',
      '..#..............#..',
      '..#.~~.~~.~~.~~..#..',
      '..#.~~.~~.~~.~~..#..',
      '..#..............#..',
      '..#.~~.~~.~~.oo..#..',
      '..#.~~.~~.~~.oo..#..',
      '..#..............#..',
      '..################..',
      '....................',
      '....................',
    ] },
    // fabrication hors site : bras robotisé, de l'épaule à la pince, qui assemble un module sur l'établi
    'step-manufacturing': { src: [[5, 16], [5, 17]], grid: [
      '....................',
      '....................',
      '....................',
      '........ooo.........',
      '.......oo.oo........',
      '.......o.o.o........',
      '.......oo.oooo......',
      '........ooo.ooo.....',
      '.......ooo...ooo....',
      '......ooo.....ooo...',
      '......ooo.....ooo...',
      '.....ooo.......o....',
      '.....ooo.......o....',
      '....oooo.....oo.oo..',
      '....ooo.......o.o...',
      '....ooo....~.......~',
      '...o.o.o....~.....~.',
      '...o.o.o............',
      '....ooo....#########',
      '...#####...#+++++++#',
      '...#####...#+++++++#',
      '...#####...#########',
      '.#########.#......#.',
      '.###################',
      '....................',
    ] },
    // essais en usine : manomètre sur la conduite, le fluide passe et la pression monte sur le cadran
    'step-testing': { src: [[0, 19], [0, 20]], grid: [
      '....................',
      '....................',
      '.......######.......',
      '.....##......##.....',
      '....##.~..~.~.##....',
      '....#........#.#....',
      '...#..~.....#~..#...',
      '...#.......#....#...',
      '...#.~...##...~.#...',
      '...#.....##.....#...',
      '...#.~........~.#...',
      '...#..~......~..#...',
      '....#..........#....',
      '....##........##....',
      '.....##......##.....',
      '.......##~~##.......',
      '...#....#~~#....#...',
      '#########~~#########',
      '~~~#~~~~~~~~~~~~#~~~',
      '~~~#~~~~~~~~~~~~#~~~',
      '~~~#~~~~~~~~~~~~#~~~',
      '~~~#~~~~~~~~~~~~#~~~',
      '####################',
      '...#............#...',
      '....................',
    ] },
    // stockage et logistique : modules stockés à l'abri, un emplacement vide (le module appelé est sur le camion) ;
    // le flux part de l'emplacement vide vers les modules et le camion, et file sur la route
    'step-storage': { src: [[14, 7], [0, 24]], grid: [
      '.........##.........',
      '.......##..##.......',
      '.....##......##.....',
      '...##..........##...',
      '.##..............##.',
      '.#................#.',
      '.#.oooooo..++..++.#.',
      '.#.o....o..+....+.#.',
      '.#.oooooo..++..++.#.',
      '.#.oooooo..oooooo.#.',
      '.#.o....o..o....o.#.',
      '.#.oooooo..oooooo.#.',
      '####################',
      '....................',
      '............####....',
      '............#+++#...',
      '.oooooooooo.#++++#..',
      '.o........o.#.....#.',
      '.o........o.#.....#.',
      '.oooooooooo.#.....#.',
      '###################.',
      '..###..###.....###..',
      '..#.#..#.#.....#.#..',
      '..###..###.....###..',
      '~~~~~~~~~~~~~~~~~~~~',
    ] },
    // installation sur site : le module descend au crochet (élingues), ses brides viennent sur celles du réseau du site ;
    // le flux descend du câble jusqu'aux brides du module et monte du réseau jusqu'aux brides du site
    'step-installation': { src: [[9, 0], [10, 0], [0, 22], [19, 22]], grid: [
      '.........oo.........',
      '.........oo.........',
      '........oooo........',
      '........o..o........',
      '........oooo........',
      '..........o.........',
      '........o.o.........',
      '.........o..........',
      '.......oo.oo........',
      '......o.....o.......',
      '.....o.......oo.....',
      '...oo..........oo...',
      '.oooooooooooooooooo.',
      '.o................o.',
      '.o.+.+.+.+.+.+.+..o.',
      '.o................o.',
      '.oooooooooooooooooo.',
      '....o~~o....o~~o....',
      '...oo~~oo..oo~~oo...',
      '....................',
      '...##~~##..##~~##...',
      '....#~~#....#~~#....',
      'ooooo~~oooooo~~ooooo',
      '..+..+..+..+..+..+..',
      '.+..+..+..+..+..+..+',
    ] },
    // accompagnement à la mise en service : le réseau alimente le module raccordé, la coche de validation se trace
    // (branche courte, puis longue)
    'step-commissioning': { src: [[4, 7], [5, 7], [0, 22], [19, 22]], grid: [
      '....................',
      '....................',
      '...............oo...',
      '..............oo....',
      '.............oo.....',
      '............oo......',
      '...........oo.......',
      '....oo....oo........',
      '.....oo..oo.........',
      '......oooo..........',
      '.......oo...........',
      '....................',
      '....................',
      '.##################.',
      '.#................#.',
      '.#.~.~.~.~.~.~.~..#.',
      '.#..~.~.~.~.~.~.~.#.',
      '.#.~.~.~.~.~.~.~..#.',
      '.#...~~......~~...#.',
      '.####~~######~~####.',
      '....#~~#....#~~#....',
      '....#~~#....#~~#....',
      'ooooo~~oooooo~~ooooo',
      '..+..+..+..+..+..+..',
      '.+..+..+..+..+..+..+',
    ] },

    /* --- page Factory built : pages du panneau « Industrial scale » --- */
    // processus standardisés, adaptables : le même modèle se décline en trois formats, le flux part du modèle
    'fb-standard': { src: [[8, 7]], grid: [
      '........................',
      '................ooo.....',
      '...........oooooo+o.....',
      '...........o....ooo.....',
      '.#######...o............',
      '.#.....#...o....ooooo...',
      '.#.+++.#...o....o+++o...',
      '.#.....#ooooooooo+++o...',
      '.#.+++.#...o....o+++o...',
      '.#.....#...o....ooooo...',
      '.#######...o............',
      '...........o....ooooooo.',
      '...........o....o+++++o.',
      '...........oooooo+++++o.',
      '................o+++++o.',
      '................ooooooo.',
    ] },
    // fabrication répétable sur plusieurs sites : trois usines identiques, chacune sous son repère,
    // allumées l'une après l'autre le long de la route
    'fb-repeat': { src: [[0, 14]], grid: [
      '........................',
      '..oooo....oooo....oooo..',
      '.o+..+o..o+..+o..o+..+o.',
      '.o+..+o..o+..+o..o+..+o.',
      '..o++o....o++o....o++o..',
      '...oo......oo......oo...',
      '...o..o....o..o....o..o.',
      '..oo.oo...oo.oo...oo.oo.',
      '.oooooo..oooooo..oooooo.',
      '.o....o..o....o..o....o.',
      '.o....o..o....o..o....o.',
      '.o.++.o..o.++.o..o.++.o.',
      '.o.++.o..o.++.o..o.++.o.',
      '.o.++.o..o.++.o..o.++.o.',
      'oooooooooooooooooooooooo',
      '........................',
    ] },
    // livraison coordonnée à l'échelle européenne : depuis le centre, l'onde gagne l'anneau des douze étoiles
    'fb-europe': { src: [[11, 7], [12, 8]], grid: [
      '...........oo...........',
      '.......oo..oo..oo.......',
      '.......oo......oo.......',
      '........................',
      '.....oo...~~~~...oo.....',
      '.....oo..~....~..oo.....',
      '........~......~........',
      '....oo..~..oo..~..oo....',
      '....oo..~..oo..~..oo....',
      '........~......~........',
      '.....oo..~....~..oo.....',
      '.....oo...~~~~...oo.....',
      '........................',
      '.......oo......oo.......',
      '.......oo..oo..oo.......',
      '...........oo...........',
    ] },

    /* --- page Science & Pharma : étapes du delivery model, bénéfices, qualité, projets --- */
    // conception (P&ID) : cuve, pompe, vanne de régulation, boucle de mesure ; le procédé part de la cuve vers la sortie
    'ph-pid': { src: [[3, 9]], grid: [
      '..####..............###.',
      '.#....#............#...#',
      '.#....#............#.+.#',
      '.#~~~~#............#...#',
      '.#~~~~#.............###.',
      '.#~~~~#..............#..',
      '.#~~~~#.........###.....',
      '.#~~~~#........#####.#..',
      '..####...........#......',
      '...o.............#......',
      '...o.....###...o...o....',
      '...o....#...#..oo.oo....',
      '...ooooooooooooooooooooo',
      '........#...#..oo.oo....',
      '.........###...o...o....',
      '........................',
    ] },
    // fabrication hors site : soudage orbital, la tête fait le tour du joint de deux tubes
    'ph-orbital': { src: [[12, 0]], grid: [
      '..........##o########...',
      '..........##o##......#..',
      '..........ooooo.......#.',
      '........oo.....oo......#',
      '.......oo.......oo......',
      '.......o.........o......',
      '######o#####o#####o#####',
      '++++++o+++++o+++++o+++++',
      '++++++o+++++o+++++o+++++',
      '++++++o+++++o+++++o+++++',
      '######o#####o#####o#####',
      '.......o.........o......',
      '.......oo.......oo......',
      '........oo.....oo.......',
      '..........ooooo.........',
      '........................',
    ] },
    // contrôle qualité : loupe sur un cordon de soudure, le contrôle descend de la poignée jusqu'au cordon
    'ph-inspect': { src: [[17, 0], [18, 0]], grid: [
      '.................oo.....',
      '..........ooooo.oo......',
      '.........oo...ooo.......',
      '........oo.....oo.......',
      '........o.......o.......',
      '........o.......o.......',
      '........o.......o.......',
      '........oo.....oo.......',
      '.........oo...oo........',
      '..........ooooo.........',
      '############o###########',
      '+++++#++++++o++++++#++++',
      '+++++#++++++o++++++#++++',
      '+++++#++++++o++++++#++++',
      '############o###########',
      '........................',
    ] },
    // essais de réception en usine (FAT) : liste de recette, les coches se tracent l'une après l'autre
    'ph-fat': { src: [[6, 4]], grid: [
      '.........######.........',
      '....######++++######....',
      '....#.....o........#....',
      '....#.###o.........#....',
      '....#.o.o..+++++++.#....',
      '....#.#o#..........#....',
      '....#.....o........#....',
      '....#.###o.........#....',
      '....#.o.o..+++++++.#....',
      '....#.#o#..........#....',
      '....#.....o........#....',
      '....#.###o.........#....',
      '....#.o.o..+++++++.#....',
      '....#.#o#..........#....',
      '....#..............#....',
      '....################....',
    ] },
    // installation et qualification : le module descend au crochet dans le bâtiment, puis la coche de validation
    'ph-install': { src: [[9, 0]], grid: [
      '.........o..............',
      '.........o..............',
      '.........o..............',
      '.....#...o....#.........',
      '...##....o.....##.......',
      '.##......o.......##.....',
      '#.......o.o........#....',
      '#......o...o.......#....',
      '#....ooooooooo.....#....',
      '#....o~~~~~~~o.....#....',
      '#....o~~~~~~~o.....#...o',
      '#....o~~~~~~~o.....#o.o.',
      '#....ooooooooo.....#.o..',
      '#......#...#.......#....',
      '#......#...#.......#....',
      '########################',
    ] },
    // maintenance sur tout le cycle de vie : engrenage au centre d'une flèche circulaire, le flux en fait le tour
    'ph-lifecycle': { src: [[19, 3]], grid: [
      '........................',
      '.........oo......ooo....',
      '........o........o.o....',
      '......oo.........ooo....',
      '......o.....#.....o.....',
      '.....oo..#.....#...o....',
      '.....o.....###.....o....',
      '.....o....#...#....o....',
      '.....o..#.#.+.#.#..o....',
      '.....o....#...#....o....',
      '.....o.....###.....o....',
      '.....oo..#.....#..oo....',
      '......o.....#.....o.....',
      '.......o.........o......',
      '........oo.....oo.......',
      '.........ooooooo........',
    ] },
    // moins de contamination : plafond filtrant, flux laminaire descendant autour du flacon, particules tenues dehors
    'ph-clean': { src: [[5, 3], [8, 3], [11, 3], [12, 3], [15, 3], [18, 3]], grid: [
      '...##################...',
      '...#++++++++++++++++#...',
      '...##################...',
      '...#.~..~..~~..~..~.#...',
      '...#................#..+',
      '+..#.~..~..~~..~..~.#...',
      '...#................#...',
      '...#.~..~......~..~.#...',
      '...#................#.+.',
      '.+.#.~..~..##..~..~.#...',
      '...#......####......#...',
      '...#.~..~.#..#.~..~.#...',
      '+..#......#~~#......#...',
      '...#.~..~.#~~#.~..~.#..+',
      '...#......####......#...',
      '...##################...',
    ] },
    // CAPEX maîtrisé : les dépenses suivent la droite prévue
    'ph-capex': { src: [[2, 9]], grid: [
      '#.......................',
      '#....................oo.',
      '#..................oo...',
      '#...............ooo##...',
      '#.............oo..#+#...',
      '#..........ooo###.#+#...',
      '#........oo...#+#.#+#...',
      '#.....ooo.###.#+#.#+#...',
      '#...oo....#+#.#+#.#+#...',
      '#.oo..###.#+#.#+#.#+#...',
      '#.....#+#.#+#.#+#.#+#...',
      '#.###.#+#.#+#.#+#.#+#...',
      '#.#+#.#+#.#+#.#+#.#+#...',
      '#.#+#.#+#.#+#.#+#.#+#...',
      '#.#+#.#+#.#+#.#+#.#+#...',
      '########################',
    ] },
    // systèmes prêts à qualifier : liasse de documents (certificats matière, relevés), code de traçabilité et coche
    'ph-docs': { src: [[13, 10]], grid: [
      '.......#############....',
      '.......#...........#....',
      '.....###...........#....',
      '.....#.#.+++++++++.#....',
      '...+.#.#...........#....',
      '...+.#.#.+++++++++.#....',
      '...+.#.#...........#....',
      '...+.#.#.+++++++++.#....',
      '...+.#.#.........o.#....',
      '...+.#.#.###....o..#....',
      '...+.#.#.#...o.o...#....',
      '...+.#.#.###..o....#....',
      '...+.#.#...........#....',
      '...+.#.#############....',
      '...+.#..................',
      '...++#############......',
    ] },
    // un seul partenaire : un centre relié aux quatre métiers (ingénierie, fabrication, installation, maintenance)
    'ph-partner': { src: [[12, 6]], grid: [
      '........................',
      '.####..............####.',
      '.#..#..............#..#.',
      '.####o.............o###.',
      '......o...........o.....',
      '.......oo.......oo......',
      '.........o.ooo.o........',
      '..........o+++o.........',
      '..........o+++o.........',
      '..........o+++o.........',
      '........oo.ooo.oo.......',
      '......oo.........oo.....',
      '.####o.............o###.',
      '.#..#..............#..#.',
      '.####..............####.',
      '........................',
    ] },
    // certifications : certificat et sceau à rubans
    'ph-cert': { src: [[17, 9]], grid: [
      '........................',
      '.######################.',
      '.#....................#.',
      '.#....................#.',
      '.#..+++++++++.........#.',
      '.#....................#.',
      '.#..+++++++++++.oo....#.',
      '.#.............oo.oo..#.',
      '.#..+++++++....o...o..#.',
      '.#............o..o..o.#.',
      '.#.............o...o..#.',
      '.#.............oo.oo..#.',
      '.###############ooo####.',
      '................o.o.....',
      '...............o...o....',
      '...............o...o....',
    ] },
    // projet lyophilisation : groupe froid, boucle aller-retour vers le lyophilisateur, flocon dans le hublot
    'ph-freeze': { src: [[2, 6], [5, 6]], grid: [
      '........................',
      '........................',
      '..ooooooooooooo#########',
      '..o...........#........#',
      '..o..~~~~~~~~~~........#',
      '..o..~........#..####..#',
      '..o..~........#.#..o.#.#',
      '#######.......#.#o.oo#.#',
      '#.....#.......#.#ooooo##',
      '#.+++.#.......#.#..o.#.#',
      '#+..+.#.......#.#o.oo#.#',
      '#+..++#.......#..####..#',
      '#.+++.#.......#........#',
      '#.....#.......#........#',
      '#######.......##########',
      '........................',
    ] },
    // projet tuyauterie et cuves : cuve à double enveloppe, agitateur, piquage soudé
    'ph-vessel': { src: [[10, 2], [23, 3]], grid: [
      '.........###............',
      '.........###............',
      '..........o.............',
      '.......###o###....oooooo',
      '.....##...o...##..o.....',
      '....#.....o.....#o......',
      '....#.....o.....#.......',
      '...+#.....o.....#+......',
      '...+#~~~~~o~~~~~#+......',
      '...+#~~~~~o~~~~~#+......',
      '...+#~~~ooooo~~~#+......',
      '....#~~~~~~~~~~~#.......',
      '....#~~~~~~~~~~~#.......',
      '.....##~~~~~~~##........',
      '.......#######..........',
      '......#.......#.........',
    ] },

    /* --- page Energy : cartes « Systems & solutions », bénéfice « Lifecycle continuity » --- */
    // gaz : la conduite sort de terre, passe la vanne, le détendeur (dôme) et le compteur
    'en-gas': { src: [[1, 15]], grid: [
      '........................',
      '........................',
      '............###.........',
      '...........#+++#........',
      '...........#####..#####.',
      '....#####....#....#+++#.',
      '......#......#....#+++#.',
      '.....###....###...#...#.',
      '########################',
      '#~~~~~~~~~~~~~~~~~~~~~~~',
      '#~######################',
      '#~#..###....###...#####.',
      '#~#+++++++++++++++++++++',
      '#~#.+.....+.....+.....+.',
      '#~#...+.....+.....+.....',
      '#~#.....................',
    ] },
    // hydrogène : l'électrolyseur (empilement de cellules) alimente la colonne de purification, puis le stockage
    'en-h2': { src: [[3, 3]], grid: [
      '........................',
      '...oooooooo.............',
      '...o......o.............',
      '...o.....#o#.....######.',
      '########.#~#....#......#',
      '#+#+#+##.#~#....#.~~~~.#',
      '#+#+#+##.#~#....#.~~~~.#',
      '#+#+#+##.#~~oooo~~~~~~.#',
      '#+#+#+##.#~#....#.~~~~.#',
      '#+#+#+##.#~#....#.~~~~.#',
      '#+#+#+##.#~#....#......#',
      '########.#~#.....######.',
      '.#....#..###......#..#..',
      '.#....#...#.......#..#..',
      '########################',
      '........................',
    ] },
    // utilités : trois réseaux en parallèle (vapeur et sa lyre de dilatation, eau glacée, air), piquages vers les utilisateurs
    'en-utility': { src: [[0, 4], [0, 6], [0, 8]], grid: [
      '........................',
      '.........oooooo.........',
      '.........o....o.........',
      '.........o....o.........',
      'oooooooooo....oooooooooo',
      '........................',
      '~~~~~~~~~~~~~~~~~~~~~~~~',
      '........................',
      'oooooooooooooooooooooooo',
      '...o.......o.......o....',
      '...o.......o.......o....',
      '..###.....###.....###...',
      '..#+#.....#+#.....#+#...',
      '..###.....###.....###...',
      '........................',
      '........................',
    ] },
    // équipements sous pression : réservoir horizontal sur berceaux, tuyauterie forte épaisseur à brides
    'en-vessel': { src: [[13, 2]], grid: [
      '........................',
      '......###....oooooooooo.',
      '.......#.....o........o.',
      '....##############....o.',
      '..##..............##..o.',
      '.#..................#.o.',
      '.#..................#ooo',
      '.#~~~~~~~~~~~~~~~~~~#ooo',
      '.#~~~~~~~~~~~~~~~~~~#.o.',
      '..##~~~~~~~~~~~~~~##..o.',
      '....##############....o.',
      '.....##........##.....o.',
      '....####......####....o.',
      '....####......####...###',
      '########################',
      '........................',
    ] },
    // continuité d'exploitation : la disponibilité reste haute, deux arrêts planifiés (repères) et elle repart
    'en-uptime': { src: [[1, 3]], grid: [
      '........................',
      '#.......................',
      '#.......................',
      '#oooooo...ooooo...oooooo',
      '#......o.o.....o.o......',
      '#.......o.......o.......',
      '#.......................',
      '#.......+.......+.......',
      '#.......................',
      '#.......+.......+.......',
      '#......###.....###......',
      '#......#+#.....#+#......',
      '#......###.....###......',
      '#.......................',
      '########################',
      '.#...#...#...#...#...#..',
    ] },
    /* --- page Chemical & Petrochemical : cartes « Areas of expertise » et projets --- */
    // arrêts et grands arrêts : vanne consignée (cadenas de condamnation) ; le flux s'arrête à la vanne, la ligne en aval est isolée
    'ch-shutdown': { src: [[0, 12]], grid: [
      '...........###..........',
      '..........#...#.........',
      '..........#...#.........',
      '.........#######........',
      '.........#+++++#........',
      '.........#++#++#........',
      '.........#######........',
      '............#...........',
      '............#...........',
      '.........#..#..#........',
      '.........##.#.##........',
      '############.###########',
      'ooooooooo#######++++++++',
      '############.###########',
      '.........##...##........',
      '.........#.....#........',
    ] },
    // maintenance prédictive : capteur de vibrations sur le moteur d'une pompe, signal relevé (onde) ; au survol, le moteur chauffe (thermographie)
    'ch-predictive': { src: [[0, 3], [3, 7]], grid: [
      '........................',
      '..o.......o.......o.....',
      '.o.o.....o.o.....o.o....',
      'o...o...o...o...o...o...',
      '.....o.o.....o.o.....o.o',
      '......o.......o.......o.',
      '........................',
      '...oo...................',
      '.##########......###....',
      '.#~~~~~~~~#.....#...#...',
      '.#~~~~~~~~####.#.....#..',
      '.#~~~~~~~~#..#.#..+..#..',
      '.#~~~~~~~~####.#.....#..',
      '.##########.....#...#...',
      '..#......#.......###....',
      '########################',
    ] },
    // intervention sur unité en marche : le collecteur continue de tourner ; la dérivation est obturée par un bouchon de glace
    // (manchon alimenté en azote liquide par le réservoir), coupée en dessous
    'ch-live': { src: [[0, 2], [18, 6]], grid: [
      '........................',
      '########################',
      'oooooooooooooooooooooooo',
      '######o#################',
      '.....#o#................',
      '.....#o#.........####...',
      '...#######......#~~~~#..',
      '...#~~~~~#......#~~~~#..',
      '...#~~~~~~~~~~~~~~~~~#..',
      '...#~~~~~#......#~~~~#..',
      '...#######......#~~~~#..',
      '.....#.#........#~~~~#..',
      '.....#.#........#~~~~#..',
      '................######..',
      '.....#.#.........#..#...',
      '.....#.#................',
    ] },
    // bouchon cryogénique : l'azote liquide descend du réservoir dans le manchon ; le produit s'arrête au bouchon de glace, la conduite est ouverte en aval
    'ch-cryo': { src: [[0, 10], [11, 1]], grid: [
      '..........####..........',
      '.........#~~~~#.........',
      '.........#~~~~#.........',
      '.........#~~~~#.........',
      '.........##~###.........',
      '...........~............',
      '...........~............',
      '........###~###.........',
      '........#~~~~~#.........',
      '#########~~~~~####..####',
      'oooooooo#~~~~~#.........',
      '#########~~~~~####..####',
      '..##....#~~~~~#.....##..',
      '..##....#######.....##..',
      '.####..............####.',
      '........................',
    ] },
    // réacteur de polymérisation : moteur et arbre d'agitation (deux mobiles), double enveloppe, alimentation par le piquage du fond supérieur
    'ch-reactor': { src: [[11, 2], [23, 2]], grid: [
      '.........#####..........',
      '..........###...........',
      '...........o..oooooooooo',
      '........######o.........',
      '......##...o..o##.......',
      '....+#.....o..o..#+.....',
      '....+#~~~~~o~~~~~#+.....',
      '....+#~~~~~o~~~~~#+.....',
      '....+#~~~ooooo~~~#+.....',
      '....+#~~~~~o~~~~~#+.....',
      '....+#~~~ooooo~~~#+.....',
      '.....#~~~~~~~~~~~#......',
      '......##~~~~~~~##.......',
      '......#.#######.#.......',
      '......#.........#.......',
      '.....###.......###......',
    ] },
    // site pétrochimique en exploitation : colonne de distillation, sphère de stockage, torchère ; le flux part de la colonne et monte jusqu'à la flamme
    'ch-site': { src: [[6, 8]], grid: [
      '...##..............o....',
      '..#..#............ooo...',
      '..#..#.............o....',
      '..#++#.............o....',
      '.######............o....',
      '..#..#.............o....',
      '..#++#.............o....',
      '..#..#.............o....',
      '..#++#oooooooooooooo....',
      '.######....####....o....',
      '..#..#....#....#...o....',
      '..#++#...#......#..o....',
      '..#..#...#......#..o....',
      '..#++#....#....#..###...',
      '..#..#.....####...###...',
      '########################',
    ] },
    /* --- page Careers : cartes « Why Verdon » --- */
    // des projets qui comptent : baie de data center, fiole de laboratoire et pylône sur une même ligne ;
    // le flux la parcourt et monte dans chacun (serveurs, liquide, structure)
    'cr-projects': { src: [[0, 15]], grid: [
      '........................',
      '....................oo..',
      '..................oooooo',
      'oooooo...oooooo...o.oo.o',
      'o....o....o..o......oo..',
      'o~~~~o....o..o.....oooo.',
      'o....o....o..o.....o..o.',
      'o~~~~o...o....o....o..o.',
      'o....o...o~~~~o.....oo..',
      'o~~~~o..o~~~~~~o...o..o.',
      'o....o..o~~~~~~o...o..o.',
      'o~~~~o..o~~~~~~o..o....o',
      'o....o..o~~~~~~o..o....o',
      'o....o..o~~~~~~o..o....o',
      'oooooo..oooooooo..o....o',
      'oooooooooooooooooooooooo',
    ] },
    // la liberté d'agir : une idée (ampoule) ; le courant monte du culot jusqu'au filament, puis la lumière rayonne
    'cr-freedom': { src: [[11, 13], [12, 13]], grid: [
      '....o..............o....',
      '.....o....####....o.....',
      '........##....##........',
      '.......#........#.......',
      '.ooo...#.oooooo.#...ooo.',
      '.......#..o..o..#.......',
      '........#..oo..#........',
      '.....o...#.oo.#...o.....',
      '....o.....#oo#.....o....',
      '..........#oo#..........',
      '.........##oo##.........',
      '..........+oo+..........',
      '.........##oo##.........',
      '..........+oo+..........',
      '...........##...........',
      '........................',
    ] },
    // grandir avec l'entreprise : le flux gravit les marches jusqu'au fanion
    'cr-grow': { src: [[0, 14]], grid: [
      '....................oooo',
      '....................ooo.',
      '....................oo..',
      '....................o...',
      '...............oooooo...',
      '...............o....#...',
      '...............o....#...',
      '..........oooooo....#...',
      '..........o....+....#...',
      '..........o....+....#...',
      '.....oooooo....+....#...',
      '.....o....+....+....#...',
      '.....o....+....+....#...',
      'oooooo....+....+....#...',
      'o....+....+....+....#...',
      '#####################...',
    ] },
    // une équipe tournée vers les solutions : trois personnes se tiennent par les épaules ;
    // le flux part des deux extrémités, rejoint celle du milieu, puis la coche s'allume au-dessus
    'cr-team': { src: [[1, 15], [22, 15]], grid: [
      '................o.......',
      '...............o........',
      '........o.....o.........',
      '.........o...o..........',
      '..........o.o...........',
      '...........o............',
      '........................',
      '...oo......oo......oo...',
      '..o..o....o..o....o..o..',
      '...oo......oo......oo...',
      '........................',
      '..oooo....oooo....oooo..',
      '.o....oooo....oooo....o.',
      '.o....o..o....o..o....o.',
      '.o....o..o....o..o....o.',
      '.o....o..o....o..o....o.',
    ] },
    /* --- page Intégration, formation & évolution : les 5 pôles de la Verdon Academy (clés if-…) --- */
    // Leadership : la personne qui encadre relie l'équipe ; le flux descend d'elle jusqu'aux trois membres
    'if-leadership': { src: [[11, 0], [12, 0]], grid: [
      '..........oooo..........',
      '.........o....o.........',
      '.........o....o.........',
      '..........oooo..........',
      '........oooooooo........',
      '.......o~~~~~~~~o.......',
      '.......oooooooooo.......',
      '...........oo...........',
      '...oooooooooooooooooo...',
      '...oo......oo......oo...',
      '..oooo....oooo....oooo..',
      '.o....o..o....o..o....o.',
      '..oooo....oooo....oooo..',
      '.oooooo..oooooo..oooooo.',
      '.o~~~~o..o~~~~o..o~~~~o.',
      '.o~~~~o..o~~~~o..o~~~~o.',
    ] },
    // Métiers : la torche descend jusqu'à la bride qui réunit deux tubes ; le flux suit la torche,
    // fait le tour du joint, les étincelles jaillissent autour
    'if-metiers': { src: [[22, 1]], grid: [
      '........................',
      '.....................oo.',
      '....................oo..',
      '...................oo...',
      '..................oo....',
      '.................o......',
      '................o.......',
      '.........o.....o........',
      '.......o......o.........',
      '.....o.......o..o.......',
      '.........oooo..o........',
      '#########o..o###########',
      '+++++++++o..o+++++++++++',
      '+++++++++o..o+++++++++++',
      '#########o..o###########',
      '.........oooo...........',
    ] },
    // Soft skills : deux bulles de dialogue qui se répondent ; le flux part de chaque pointe
    'if-softskills': { src: [[2, 8], [21, 15]], grid: [
      '........................',
      '..ooooooooooo...........',
      '.o...........o..........',
      '.o..~~~~~~~..o..........',
      '.o...........o..........',
      '.o..~~~~~....o..........',
      '..ooooooooooo...........',
      '...o.......ooooooooooo..',
      '..o.......o...........o.',
      '..........o..~~~~~~~..o.',
      '..........o...........o.',
      '..........o..~~~~~~...o.',
      '..........o...........o.',
      '...........ooooooooooo..',
      '....................o...',
      '.....................o..',
    ] },
    // Culture : un bouclier (santé, sécurité) qui porte un cœur ; le flux monte de la pointe du cœur
    'if-culture': { src: [[11, 8], [12, 8]], grid: [
      '........................',
      '.....##############.....',
      '.....#............#.....',
      '.....#...oo..oo...#.....',
      '.....#..o~~oo~~o..#.....',
      '.....#..o~~~~~~o..#.....',
      '.....#...o~~~~o...#.....',
      '.....#....o~~o....#.....',
      '.....#.....oo.....#.....',
      '.....#............#.....',
      '......#..........#......',
      '.......#........#.......',
      '........#......#........',
      '.........##..##.........',
      '...........##...........',
      '........................',
    ] },
    // Jeunes : une jeune pousse ; le flux part des racines, monte la tige et gagne les deux feuilles
    'if-jeunes': { src: [[12, 15]], grid: [
      '........................',
      '................ooo.....',
      '..............oo~~o.....',
      '.............o~~~o......',
      '............o~~oo.......',
      '....ooo....ooo..........',
      '....o~~oo...o...........',
      '.....o~~~o..o...........',
      '......oo~~ooo...........',
      '............o...........',
      '............o...........',
      '............o...........',
      '............o...........',
      '............o...........',
      '..##########o#########..',
      '..........ooooo.........',
    ] },
  };
  const KINDS = '.#+o~';   // index = genre du point ; >= 3 : parcouru par le flux

  // couleur hexadécimale d'un jeton CSS lu sur un élément : le 1er nom défini l'emporte
  const color = (style, names, fallback) => {
    const value = names.map((name) => style.getPropertyValue(name).trim()).find(Boolean) || fallback;
    const hex = value.replace('#', '');
    const n = parseInt(hex.length === 3 ? hex.replace(/./g, '$&$&') : hex, 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  };
  const doc = getComputedStyle(document.documentElement);
  const GRADIENT = [color(doc, ['--gt-c1'], '#d6b3ff'), color(doc, ['--gt-c2'], '#ffb592'), color(doc, ['--gt-c3'], '#fabb15'), color(doc, ['--gt-c4'], '#5fe219')];
  // rampe flux → couleur : couleur de repos, puis le dégradé habituel (lilas dominant, comme Gradient text)
  const palette = (rest) => {
    const ramp = [[0, rest], [0.2, GRADIENT[0]], [0.7, GRADIENT[1]], [0.86, GRADIENT[2]], [1, GRADIENT[3]]];
    return Array.from({ length: BUCKETS }, (_, b) => {
      const t = b / (BUCKETS - 1);
      let k = 1;
      while (k < ramp.length - 1 && t > ramp[k][0]) k++;
      const [t0, c0] = ramp[k - 1], [t1, c1] = ramp[k];
      const u = (t - t0) / (t1 - t0);
      return `rgb(${c0.map((v, i) => Math.round(v + (c1[i] - v) * u)).join(',')})`;
    });
  };

  const outBack = (p) => 1 + 2.70158 * (p - 1) ** 3 + 1.70158 * (p - 1) ** 2;
  const hash = (i) => { const s = Math.sin(i * 12.9898) * 43758.5453; return s - Math.floor(s); };
  // impulsion au point situé à `front` points derrière le front de flux : tête vive, traînée qui s'éteint
  const pulse = (front) => {
    if (front < 0) return 0;
    const ph = (front / WAVE) % 1;
    return ph < TAIL ? (1 - ph / TAIL) ** 2 : 0;
  };

  // scale < 1 : dessin réduit au centre d'une matrice plus fine, bordée de points éteints
  function prepare(art, scale) {
    const mx = Math.round(art.grid[0].length * (1 / scale - 1) / 2), my = Math.round(art.grid.length * (1 / scale - 1) / 2);
    const cols = art.grid[0].length + 2 * mx, rows = art.grid.length + 2 * my, n = cols * rows;
    const kind = new Uint8Array(n), dist = new Float32Array(n).fill(-1), delay = new Float32Array(n);
    art.grid.forEach((row, y) => { for (let x = 0; x < row.length; x++) kind[(y + my) * cols + x + mx] = Math.max(0, KINDS.indexOf(row[x])); });
    const src = art.src.map(([x, y]) => [x + mx, y + my]);
    // distance le long du tracé : parcours en largeur des points flux (8 voisins) depuis les sources
    const queue = src.map(([x, y]) => y * cols + x);
    queue.forEach((i) => { dist[i] = 0; });
    for (let q = 0; q < queue.length; q++) {
      const i = queue[q], x = i % cols, y = (i - x) / cols;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const nx = x + dx, ny = y + dy, j = ny * cols + nx;
        if (nx < 0 || ny < 0 || nx >= cols || ny >= rows || kind[j] < 3 || dist[j] >= 0) continue;
        dist[j] = dist[i] + 1;
        queue.push(j);
      }
    }
    for (let i = 0; i < n; i++) {
      const x = i % cols, y = (i - x) / cols;
      // point flux sans chemin jusqu'à une source : distance à vol d'oiseau
      if (kind[i] >= 3 && dist[i] < 0) dist[i] = Math.min(...src.map(([sx, sy]) => Math.hypot(x - sx, y - sy)));
      delay[i] = ((rows - 1 - y) / (rows - 1)) * RISE + hash(i) * JITTER;
    }
    return { cols, rows, kind, dist, delay };
  }

  function init(root) {
    const art = ARTS[root.dataset.serviceDots];
    if (!art) return;
    // réglages du conteneur : taille du dessin (--dots-scale, 1 par défaut),
    // couleurs de repos (--dots-ink / --dots-muted sur fond sombre, sinon celles du texte)
    const style = getComputedStyle(root);
    const { cols, rows, kind, dist, delay } = prepare(art, parseFloat(style.getPropertyValue('--dots-scale')) || 1);
    const ink = color(style, ['--dots-ink', '--ink'], '#1c1b19');
    const PAL_INK = palette(ink), PAL_MUTED = palette(color(style, ['--dots-muted', '--ink-2'], '#5f5e5e'));
    const BG = `rgba(${ink.join(',')},0.08)`;
    const canvas = root.querySelector('canvas');
    const ctx = canvas.getContext('2d');
    const card = root.closest('.gcard, .xcard, .fbpage, .abcert, .rscard, .phben, .phqual__col, .dccase, .encert, .charea, .ifpole') || root;
    const revealEl = root.closest('[data-reveal]');

    let W = 0, H = 0, dpr = 1;
    function resize() {
      // offset* : taille de mise en page, sans la rotation de la carte pendant son apparition
      W = root.offsetWidth; H = root.offsetHeight;
      dpr = Math.min(devicePixelRatio || 1, 2);
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
      draw(performance.now());
    }

    let shown = reduce ? -Infinity : null;   // instant de départ de l'apparition (null : pas encore)
    let hover = false, introFrom = 0, introUntil = 0, level = 0, flowT = 0;

    function draw(now) {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      if (shown === null) return;
      const t = (now - shown) / 1000;
      const step = Math.min(W / cols, H / rows), r0 = step * DOT;
      const ox = (W - cols * step) / 2, oy = (H - rows * step) / 2;   // matrice centrée (proportions arrondies)
      for (let i = 0; i < kind.length; i++) {
        const p = Math.min(1, (t - delay[i]) / POP);
        if (p <= 0) continue;
        const k = kind[i], x = i % cols, y = (i - x) / cols;
        let r = r0 * outBack(p);
        if (k === 0) {
          r *= 0.75;
          ctx.fillStyle = BG;
        } else {
          const heat = k >= 3 && level > 0 ? level * pulse(flowT * SPEED - dist[i]) : 0;
          ctx.fillStyle = (k === 1 || k === 3 ? PAL_INK : PAL_MUTED)[Math.round(heat * (BUCKETS - 1))];
          r *= 1 + GROW * heat;
        }
        ctx.beginPath();
        ctx.arc(ox + (x + 0.5) * step, oy + (y + 0.5) * step, r, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    let raf = 0, last = 0;
    function frame(now) {
      const dt = last ? Math.min(now - last, 100) / 1000 : 0;
      last = now;
      const on = hover || (now > introFrom && now < introUntil);
      level += ((on ? 1 : 0) - level) * (1 - Math.exp(-dt / FADE));
      // flux éteint : le prochain repartira des sources
      if (!on && level < 0.002) { level = 0; flowT = 0; } else flowT += dt;
      draw(now);
      const revealing = shown !== null && now < shown + REVEAL_END * 1000;
      raf = revealing || on || level > 0 || now < introUntil ? requestAnimationFrame(frame) : 0;
    }
    function start() { if (!raf) { last = 0; raf = requestAnimationFrame(frame); } }

    function reveal() {
      shown = performance.now() + START * 1000;
      introFrom = shown + REVEAL_END * 800;
      introUntil = introFrom + INTRO_FLOW * 1000;
      start();
    }

    if (!reduce) {
      if (!revealEl || revealEl.classList.contains('is-in')) reveal();
      else {
        const mo = new MutationObserver(() => {
          if (!revealEl.classList.contains('is-in')) return;
          mo.disconnect();
          reveal();
        });
        mo.observe(revealEl, { attributes: true, attributeFilter: ['class'] });
      }
      card.addEventListener('pointerenter', () => { hover = true; start(); });
      card.addEventListener('pointerleave', () => { hover = false; });
      // un passage du flux à la demande (pas avant l'apparition, ni pendant un passage en cours)
      root.addEventListener('service-dots:play', () => {
        const now = performance.now();
        if (shown === null || now < introUntil) return;
        introFrom = now;
        introUntil = now + INTRO_FLOW * 1000;
        start();
      });
    }

    new ResizeObserver(resize).observe(root);
  }

  document.querySelectorAll('[data-service-dots]').forEach(init);
})();

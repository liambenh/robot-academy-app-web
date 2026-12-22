/* Robot Academy — Atelier 3D : bureau en 3D où l'on monte le châssis du robot par glisser-déposer.
   Mode libre, à part des phases (ne compte pas pour la progression). WebGL écrit à la main, sans bibliothèque.
   Partie 1 : DONNÉES (pièces, emplacements, instructions). Partie 2 : MATHS 3D. Partie 3 : RENDU ET INTERACTION. */
(function () {
  'use strict';

  /* ============================ DONNÉES ============================ */
  /* Unités : centimètres. Repère : x vers la droite, y vers le haut, z vers l'avant du robot.
     Chaque pièce : origine au centre de sa face du dessous. Primitives : b = boîte, c = cylindre (axe y, sauf r:'x' ou 'z'). */

  var O = [-18, 0, 2]; // centre du tapis de montage sur le bureau
  var DEFS = {
    support: { nom: 'Support (cale « roues en l\'air »)', p: [{ m: 'b', s: [8, 1.9, 8], p: [0, 0.95, 0], c: '#8a8f96' }] },
    chassis: { nom: 'Plaque du châssis', p: [{ m: 'b', s: [20, 0.3, 13], p: [0, 0.15, 0], c: '#bcd9e6' }, { m: 'b', s: [3, 0.31, 1.2], p: [0, 0.15, 6.2], c: '#e8f3f8' }] },
    moteur: { nom: 'Moteur TT', p: [
      { m: 'b', s: [4.2, 2.2, 2.2], p: [-1.15, 1.1, 0], c: '#f2c200' },
      { m: 'c', s: [2.2, 2.3, 2.2], p: [2.1, 1.1, 0], r: 'x', c: '#d9d9d9' },
      { m: 'c', s: [0.6, 1.2, 0.6], p: [3.85, 1.1, 0], r: 'x', c: '#ffffff' },
      { m: 'b', s: [0.3, 0.6, 0.4], p: [-3.4, 1.9, -0.6], c: '#c08a00' },
      { m: 'b', s: [0.3, 0.6, 0.4], p: [-3.4, 1.9, 0.6], c: '#c08a00' }] },
    roue: { nom: 'Roue', p: [
      { m: 'c', s: [6.6, 2.6, 6.6], p: [0, 3.3, 0], r: 'x', c: '#222222' },
      { m: 'c', s: [3.4, 2.7, 3.4], p: [0, 3.3, 0], r: 'x', c: '#f2c200' },
      { m: 'b', s: [2.74, 3.0, 0.45], p: [0, 3.3, 0], c: '#ffffff' }] },
    folle: { nom: 'Roue folle', p: [
      { m: 'b', s: [2.6, 0.3, 2.6], p: [0, 1.75, 0], c: '#9ca3af' },
      { m: 'c', s: [0.9, 0.8, 0.9], p: [0, 1.2, 0], c: '#6b7280' },
      { m: 'c', s: [1.3, 1.3, 1.3], p: [0, 0.65, 0], r: 'x', c: '#d1d5db' }] },
    coupleur: { nom: 'Coupleur 6 piles AA', p: [
      { m: 'b', s: [6, 1.6, 5.8], p: [0, 0.8, 0], c: '#1f1f1f' },
      { m: 'b', s: [0.4, 0.4, 2], p: [-1, 1.8, -1.6], c: '#c0392b' },
      { m: 'b', s: [0.4, 0.4, 2], p: [1, 1.8, -1.6], c: '#111111' }] },
    l298n: { nom: 'Module L298N', p: [
      { m: 'b', s: [4.3, 0.2, 4.3], p: [0, 0.1, 0], c: '#b91c1c' },
      { m: 'b', s: [2.3, 2, 1.6], p: [0, 1.2, -1.0], c: '#202020' },
      { m: 'b', s: [0.7, 1, 2], p: [-1.75, 0.7, -0.1], c: '#2563eb' },
      { m: 'b', s: [0.7, 1, 2], p: [1.75, 0.7, -0.1], c: '#2563eb' },
      { m: 'b', s: [2.2, 1, 0.7], p: [-0.9, 0.7, 1.75], c: '#2563eb' },
      { m: 'b', s: [1.8, 0.5, 0.3], p: [1.1, 0.45, 1.85], c: '#111111' }] },
    esp32: { nom: 'Carte ESP32 DevKit', p: [
      { m: 'b', s: [5.2, 0.15, 2.8], p: [0, 0.6, 0], c: '#1f2937' },
      { m: 'b', s: [5, 0.5, 0.3], p: [0, 0.25, -1.2], c: '#111111' },
      { m: 'b', s: [5, 0.5, 0.3], p: [0, 0.25, 1.2], c: '#111111' },
      { m: 'b', s: [1.8, 0.35, 1.5], p: [-1.2, 0.85, 0], c: '#c0c4c8' },
      { m: 'b', s: [0.8, 0.3, 0.8], p: [2.4, 0.82, 0], c: '#9ca3af' }] },
    hcsr04: { nom: 'Capteur HC-SR04', p: [
      { m: 'b', s: [4.5, 0.3, 1.5], p: [0, 0.15, 0], c: '#6b7280' },
      { m: 'b', s: [4.5, 2, 0.15], p: [0, 1.3, -0.6], c: '#1d4ed8' },
      { m: 'c', s: [1.6, 1.2, 1.6], p: [-1.3, 1.3, 0.1], r: 'z', c: '#d1d5db' },
      { m: 'c', s: [1.6, 1.2, 1.6], p: [1.3, 1.3, 0.1], r: 'z', c: '#d1d5db' },
      { m: 'b', s: [1.2, 0.3, 0.2], p: [0, 0.45, -0.8], c: '#111111' }] },
    inter: { nom: 'Interrupteur', p: [
      { m: 'b', s: [1.9, 1.3, 1.3], p: [0, 0.65, 0], c: '#1f1f1f' },
      { m: 'c', s: [0.4, 0.9, 0.4], p: [0.3, 1.6, 0], c: '#e5e7eb' }] },
    r1k: { nom: 'Résistance 1 kΩ (marron-noir-rouge)', p: resistor(['#7a4a1e', '#111111', '#d0201b']) },
    r2k: { nom: 'Résistance 2 kΩ (rouge-noir-rouge)', p: resistor(['#d0201b', '#111111', '#d0201b']) },
    r220: { nom: 'Résistance 220 Ω (rouge-rouge-marron)', p: resistor(['#d0201b', '#d0201b', '#7a4a1e']) },
    led: { nom: 'LED rouge', p: [
      { m: 'b', s: [0.06, 0.5, 0.06], p: [-0.13, 0.25, 0], c: '#bbbbbb' },
      { m: 'b', s: [0.06, 0.4, 0.06], p: [0.13, 0.2, 0], c: '#bbbbbb' },
      { m: 'c', s: [0.5, 0.5, 0.5], p: [0, 0.75, 0], c: '#ef4444' },
      { m: 'c', s: [0.42, 0.12, 0.42], p: [0, 1.05, 0], c: '#f87171' }] },
    buzzer: { nom: 'Buzzer actif', p: [
      { m: 'b', s: [1.6, 0.1, 1.8], p: [0, 0.05, 0.1], c: '#166534' },
      { m: 'c', s: [1.2, 0.9, 1.2], p: [0, 0.55, -0.1], c: '#111111' },
      { m: 'b', s: [0.15, 0.03, 0.15], p: [-0.3, 1.01, -0.1], c: '#dc2626' }] }
  };
  function resistor(bands) { // corps beige, 3 anneaux de couleur, anneau or (tolérance), deux pattes
    return [{ m: 'c', s: [0.08, 1.4, 0.08], p: [0, 0.15, 0], r: 'x', c: '#bbbbbb' }, { m: 'c', s: [0.28, 0.65, 0.28], p: [0, 0.15, 0], r: 'x', c: '#e8d3a5' }]
      .concat(bands.map(function (c, i) { return { m: 'c', s: [0.3, 0.07, 0.3], p: [-0.2 + i * 0.13, 0.15, 0], r: 'x', c: c }; }))
      .concat([{ m: 'c', s: [0.3, 0.07, 0.3], p: [0.22, 0.15, 0], r: 'x', c: '#c9a227' }]);
  }

  /* Pièces sur le bureau au départ (à droite du tapis), avec leur rotation de départ. */
  var START = [
    ['support', 'support', 14, -20, 0], ['chassis', 'chassis', 30, -18, 90], ['moteur1', 'moteur', 14, -4, 90], ['moteur2', 'moteur', 22, -4, 270],
    ['roue1', 'roue', 32, 2, 90], ['roue2', 'roue', 42, 2, 90], ['folle', 'folle', 48, -10, 0], ['coupleur', 'coupleur', 16, 12, 0],
    ['l298n', 'l298n', 26, 14, 0], ['esp32', 'esp32', 36, 16, 90], ['hcsr04', 'hcsr04', 46, 18, 180], ['inter', 'inter', 50, -22, 0],
    ['r1k', 'r1k', 14, 27, 90], ['r2k', 'r2k', 20, 27, 90], ['r220', 'r220', 26, 27, 90], ['led', 'led', 34, 27, 0], ['buzzer', 'buzzer', 42, 27, 0]
  ];

  /* Emplacements, dans l'ordre des instructions. yaws : rotations acceptées (degrés). needs : emplacements à remplir avant. */
  var SLOTS = [
    { id: 'support', kind: 'support', p: [0, 0, 0], yaws: [0, 90, 180, 270], needs: [],
      t: 'Pose le support au centre du tapis gris.', d: 'Le robot se monte « roues en l\'air » : posé sur une cale, il ne pourra pas partir d\'un coup pendant les essais.' },
    { id: 'chassis', kind: 'chassis', p: [0, 1.9, 0], yaws: [0], needs: ['support'],
      t: 'Pose la plaque du châssis sur le support, dans la longueur (20 cm de gauche à droite).', d: 'La petite encoche claire indique l\'avant : c\'est là que regardera le capteur. Le trait blanc du tapis marque aussi l\'avant.', bad: 'La plaque doit être dans la longueur, l\'encoche claire vers l\'avant (du côté du trait blanc du tapis). Tourne-la.' },
    { id: 'mG', kind: 'moteur', p: [-6.6, 2.2, -3], yaws: [180], needs: ['chassis'],
      t: 'Fixe un {{TT|moteur TT}} à l\'arrière gauche de la plaque, l\'axe blanc tourné vers l\'extérieur (vers la gauche).', d: 'En vrai, il se visse avec deux longues vis et un support : vérifie qu\'il ne bouge plus.', bad: 'L\'axe blanc du moteur pointe vers l\'intérieur : la roue ne pourrait pas se monter. Tourne le moteur (touche R pendant que tu le tiens, ou double-clic dessus).' },
    { id: 'mD', kind: 'moteur', p: [6.6, 2.2, -3], yaws: [0], needs: ['chassis'],
      t: 'Fixe le second moteur à l\'arrière droit, l\'axe blanc vers la droite.', d: 'Les deux moteurs sont identiques ; c\'est leur position qui fait la différence. Montés en miroir, ils tournent en sens inverse pour la même tension : le programme et le câblage en tiennent compte.', bad: 'L\'axe blanc du moteur pointe vers l\'intérieur. Tourne-le de 180°.' },
    { id: 'rG', kind: 'roue', p: [-11.45, 0, -3], yaws: [0, 180], needs: ['mG'],
      t: 'Emboîte une roue sur l\'axe du moteur gauche.', d: 'L\'axe a deux méplats : la roue ne rentre que dans un sens. Pousse bien à fond, sinon elle se décroche en roulant.', bad: 'La roue doit être dans l\'alignement de l\'axe du moteur (axe gauche-droite).' },
    { id: 'rD', kind: 'roue', p: [11.45, 0, -3], yaws: [0, 180], needs: ['mD'],
      t: 'Emboîte la seconde roue sur l\'axe du moteur droit.', d: 'Les deux roues doivent être à la même distance de la plaque, sinon le robot tire d\'un côté.', bad: 'La roue doit être dans l\'alignement de l\'axe du moteur.' },
    { id: 'folle', kind: 'folle', p: [0, 0, 5.2], yaws: [0, 90, 180, 270], needs: ['chassis'],
      t: 'Glisse la roue folle sous l\'avant de la plaque.', d: 'La roue folle est une bille qui tourne dans tous les sens : c\'est le troisième point d\'appui du robot. En vrai, elle se visse sur deux entretoises.' },
    { id: 'coupleur', kind: 'coupleur', p: [0, 2.2, -3], yaws: [0, 180], needs: ['chassis'],
      t: 'Pose le coupleur de piles entre les deux moteurs.', d: 'C\'est la pièce la plus lourde : au milieu et en bas, elle garde le robot stable. Fixe-le avec de l\'adhésif double face ou une vis.' },
    { id: 'l298n', kind: 'l298n', p: [0, 3.8, -3], yaws: [0, 180], needs: ['coupleur'],
      t: 'Empile le module {{L298N}} sur le coupleur.', d: 'Laisse le dissipateur noir à l\'air libre : il chauffe quand les moteurs forcent. En vrai, mets des entretoises plastique pour qu\'aucune soudure ne touche le coupleur.' },
    { id: 'esp32', kind: 'esp32', p: [0, 2.2, 2], yaws: [0, 180], needs: ['chassis'],
      t: 'Pose la carte {{ESP32}} au milieu, dans la longueur.', d: 'Laisse le connecteur USB accessible : tu brancheras le câble pour téléverser le programme.', bad: 'La carte doit être posée dans la longueur, de gauche à droite.' },
    { id: 'hcsr04', kind: 'hcsr04', p: [0, 2.2, 5.4], yaws: [0], needs: ['chassis'],
      t: 'Fixe le capteur HC-SR04 tout à l\'avant, les deux « yeux » tournés vers l\'avant.', d: 'Rien ne doit dépasser devant les yeux : une roue ou un fil devant le capteur donne de fausses distances.', bad: 'Les deux « yeux » du capteur doivent regarder vers l\'avant (côté de l\'encoche claire et de la roue folle). Tourne-le.' },
    { id: 'inter', kind: 'inter', p: [7.5, 2.2, 3.5], yaws: [0, 90, 180, 270], needs: ['chassis'],
      t: 'Pose l\'interrupteur à l\'avant droit, facile à atteindre.', d: 'Tu dois pouvoir couper le robot vite, même quand il roule.' },
    { id: 'r1k', kind: 'r1k', p: [-8.2, 2.2, 0.8], yaws: [0, 180], needs: ['chassis'],
      t: 'Pose la résistance de 1 kΩ (marron-noir-rouge) à l\'avant gauche, dans la longueur.', d: 'Avec la 2 kΩ, elle forme le {{pont diviseur}} qui protège l\'ESP32 du signal ECHO à 5 V. Lis bien les anneaux : 2 kΩ et 1 kΩ se ressemblent.', bad: 'Pose la résistance dans la longueur (gauche-droite).' },
    { id: 'r2k', kind: 'r2k', p: [-8.2, 2.2, 2], yaws: [0, 180], needs: ['chassis'],
      t: 'Pose la résistance de 2 kΩ (rouge-noir-rouge) juste devant la première.', d: 'Une résistance n\'a pas de sens : les deux pattes sont équivalentes.', bad: 'Pose la résistance dans la longueur (gauche-droite).' },
    { id: 'r220', kind: 'r220', p: [-8.2, 2.2, 3.2], yaws: [0, 180], needs: ['chassis'],
      t: 'Pose la résistance de 220 Ω (rouge-rouge-marron) devant les deux autres.', d: 'Elle limite le courant de la LED. Sans elle, la LED et la broche de l\'ESP32 souffrent.', bad: 'Pose la résistance dans la longueur (gauche-droite).' },
    { id: 'led', kind: 'led', p: [-6, 2.2, 5.6], yaws: [0, 180], needs: ['chassis'],
      t: 'Plante la LED à l\'avant gauche.', d: 'La patte la plus longue est l\'{{anode}} (+), la plus courte la {{cathode}} (−). Au câblage, survole les deux bornes pour les reconnaître.' },
    { id: 'buzzer', kind: 'buzzer', p: [-5.6, 2.2, 3], yaws: [0, 90, 180, 270], needs: ['chassis'],
      t: 'Pose le buzzer actif à côté de l\'ESP32.', d: 'Le point rouge sur le dessus marque la patte +.' }
  ];

  /* Bornes de câblage : nom (celui de core.js) → [emplacement de la pièce, position sur la pièce]. */
  var TPOS = {
    'P6': ['coupleur', [-1, 1.8, -2.6]], 'P0': ['coupleur', [1, 1.8, -2.6]], 'SW1': ['inter', [-0.6, 1.35, 0.4]], 'SW2': ['inter', [0.6, 1.35, 0.4]],
    'L:12V': ['l298n', [-1.65, 1.25, 1.75]], 'L:GND': ['l298n', [-0.9, 1.25, 1.75]], 'L:5V': ['l298n', [-0.15, 1.25, 1.75]],
    'L:OUT1': ['l298n', [-1.75, 1.25, -0.6]], 'L:OUT2': ['l298n', [-1.75, 1.25, 0.4]], 'L:OUT3': ['l298n', [1.75, 1.25, -0.6]], 'L:OUT4': ['l298n', [1.75, 1.25, 0.4]],
    'MG:1': ['mG', [-3.4, 2.25, -0.6]], 'MG:2': ['mG', [-3.4, 2.25, 0.6]], 'MD:1': ['mD', [-3.4, 2.25, -0.6]], 'MD:2': ['mD', [-3.4, 2.25, 0.6]],
    'H:VCC': ['hcsr04', [-0.45, 0.65, -0.85]], 'H:TRIG': ['hcsr04', [-0.15, 0.65, -0.85]], 'H:ECHO': ['hcsr04', [0.15, 0.65, -0.85]], 'H:GND': ['hcsr04', [0.45, 0.65, -0.85]],
    'R1:1': ['r1k', [-0.68, 0.15, 0]], 'R1:2': ['r1k', [0.68, 0.15, 0]], 'R2:1': ['r2k', [-0.68, 0.15, 0]], 'R2:2': ['r2k', [0.68, 0.15, 0]],
    'R3:1': ['r220', [-0.68, 0.15, 0]], 'R3:2': ['r220', [0.68, 0.15, 0]], 'D:A': ['led', [-0.13, 0.05, 0]], 'D:K': ['led', [0.13, 0.05, 0]],
    'B:+': ['buzzer', [-0.3, 0.15, 0.75]], 'B:-': ['buzzer', [0.3, 0.15, 0.75]]
  };
  ['L:ENA', 'L:IN1', 'L:IN2', 'L:IN3', 'L:IN4', 'L:ENB'].forEach(function (t, i) { TPOS[t] = ['l298n', [0.35 + i * 0.3, 0.75, 1.85]]; });
  if (typeof RA !== 'undefined' && RA.ESP32_PINS) {
    RA.ESP32_PINS.gauche.forEach(function (n, i) { TPOS['E:' + n] = ['esp32', [-2.1 + i * 0.3, 0.72, -1.2]]; });
    RA.ESP32_PINS.droite.forEach(function (n, i) { TPOS[n === 'GND' ? 'E:GND2' : 'E:' + n] = ['esp32', [-2.1 + i * 0.3, 0.72, 1.2]]; });
  }
  var BLOCS = ['puissance', 'logique', 'capteurs'];

  /* À quoi sert chaque pièce : fiche affichée quand on clique dessus. */
  var ROLE = {
    support: 'Une simple cale. Le robot posé dessus a les roues en l\'air : on peut tout essayer sans qu\'il parte.',
    chassis: 'La plaque qui porte tout. L\'encoche claire marque l\'avant.',
    moteur: 'Moteur à courant continu avec un réducteur (engrenages) : il tourne moins vite mais plus fort. Le sens dépend du sens de la tension entre ses deux cosses ; la vitesse dépend de la tension moyenne.',
    roue: 'Emboîtée sur l\'axe du moteur. Le trait blanc permet de voir dans quel sens elle tourne.',
    folle: 'Bille libre : le troisième point d\'appui, elle suit le robot sans être motorisée.',
    coupleur: '6 piles AA en série : 6 × 1,5 V ≈ 9 V. C\'est la seule source d\'énergie du robot (sauf l\'USB pendant la programmation).',
    l298n: 'Le « muscle » : l\'ESP32 ne peut pas fournir le courant d\'un moteur, le L298N le fait. IN1/IN2 (IN3/IN4) choisissent le sens, ENA (ENB) la vitesse en PWM. Son régulateur fabrique aussi le 5 V à partir des 9 V.',
    esp32: 'Le « cerveau » : il exécute robot.ino, reçoit les commandes Bluetooth, met ses broches à 3,3 V (HIGH) ou 0 V (LOW) et mesure le temps de l\'écho du capteur.',
    hcsr04: 'Le « sonar » : un œil émet un ultrason, l\'autre écoute l\'écho. La durée de l\'écho donne la distance : 58 µs par centimètre (aller-retour).',
    inter: 'Coupe le + des piles. Clique dessus en mode Essai pour l\'allumer ou l\'éteindre.',
    r1k: 'Avec la 2 kΩ, elle forme le pont diviseur : les 5 V du signal ECHO deviennent environ 3,3 V, ce que l\'ESP32 supporte.',
    r2k: 'Le bas du pont diviseur : tension sur D18 = 5 V × 2 kΩ ÷ (1 kΩ + 2 kΩ) ≈ 3,3 V.',
    r220: 'Limite le courant dans la LED : (3,3 V − 1,9 V) ÷ 220 Ω ≈ 6 mA.',
    led: 'S\'allume quand le courant passe de l\'anode (+, patte longue) vers la cathode (−). Montée à l\'envers, elle reste éteinte.',
    buzzer: 'Buzzer « actif » : il contient son propre oscillateur, il suffit de lui donner une tension pour qu\'il bipe.'
  };
  var GPIO = { F: [1, 0, 1, 0], B: [0, 1, 0, 1], L: [0, 1, 1, 0], R: [1, 0, 0, 1], S: [0, 0, 0, 0] };

  /* ============================ MATHS 3D (matrices 4×4, colonnes) ============================ */

  function m4() { var m = new Float32Array(16); m[0] = m[5] = m[10] = m[15] = 1; return m; }
  function mul(a, b) {
    var o = new Float32Array(16);
    for (var c = 0; c < 4; c++) for (var r = 0; r < 4; r++) {
      o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
    }
    return o;
  }
  function trans(x, y, z) { var m = m4(); m[12] = x; m[13] = y; m[14] = z; return m; }
  function scal(x, y, z) { var m = m4(); m[0] = x; m[5] = y; m[10] = z; return m; }
  function rotY(a) { var m = m4(), c = Math.cos(a), s = Math.sin(a); m[0] = c; m[2] = -s; m[8] = s; m[10] = c; return m; }
  function rotZ(a) { var m = m4(), c = Math.cos(a), s = Math.sin(a); m[0] = c; m[1] = s; m[4] = -s; m[5] = c; return m; }
  function rotX(a) { var m = m4(), c = Math.cos(a), s = Math.sin(a); m[5] = c; m[6] = s; m[9] = -s; m[10] = c; return m; }
  function persp(fov, asp, n, f) {
    var m = new Float32Array(16), t = 1 / Math.tan(fov / 2);
    m[0] = t / asp; m[5] = t; m[10] = (f + n) / (n - f); m[11] = -1; m[14] = 2 * f * n / (n - f); return m;
  }
  function sub(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
  function cross(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
  function norm(a) { var l = Math.sqrt(a[0] * a[0] + a[1] * a[1] + a[2] * a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }
  function dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
  function lookAt(e, c, up) {
    var z = norm(sub(e, c)), x = norm(cross(up, z)), y = cross(z, x), m = m4();
    m[0] = x[0]; m[4] = x[1]; m[8] = x[2]; m[1] = y[0]; m[5] = y[1]; m[9] = y[2]; m[2] = z[0]; m[6] = z[1]; m[10] = z[2];
    m[12] = -dot(x, e); m[13] = -dot(y, e); m[14] = -dot(z, e); return m;
  }
  function inv(m) { // inverse générale (méthode des cofacteurs)
    var a = m, o = new Float32Array(16);
    var b00 = a[0] * a[5] - a[1] * a[4], b01 = a[0] * a[6] - a[2] * a[4], b02 = a[0] * a[7] - a[3] * a[4], b03 = a[1] * a[6] - a[2] * a[5];
    var b04 = a[1] * a[7] - a[3] * a[5], b05 = a[2] * a[7] - a[3] * a[6], b06 = a[8] * a[13] - a[9] * a[12], b07 = a[8] * a[14] - a[10] * a[12];
    var b08 = a[8] * a[15] - a[11] * a[12], b09 = a[9] * a[14] - a[10] * a[13], b10 = a[9] * a[15] - a[11] * a[13], b11 = a[10] * a[15] - a[11] * a[14];
    var d = 1 / (b00 * b11 - b01 * b10 + b02 * b09 + b03 * b08 - b04 * b07 + b05 * b06);
    o[0] = (a[5] * b11 - a[6] * b10 + a[7] * b09) * d; o[1] = (a[2] * b10 - a[1] * b11 - a[3] * b09) * d;
    o[2] = (a[13] * b05 - a[14] * b04 + a[15] * b03) * d; o[3] = (a[10] * b04 - a[9] * b05 - a[11] * b03) * d;
    o[4] = (a[6] * b08 - a[4] * b11 - a[7] * b07) * d; o[5] = (a[0] * b11 - a[2] * b08 + a[3] * b07) * d;
    o[6] = (a[14] * b02 - a[12] * b05 - a[15] * b01) * d; o[7] = (a[8] * b05 - a[10] * b02 + a[11] * b01) * d;
    o[8] = (a[4] * b10 - a[5] * b08 + a[7] * b06) * d; o[9] = (a[1] * b08 - a[0] * b10 - a[3] * b06) * d;
    o[10] = (a[12] * b04 - a[13] * b02 + a[15] * b00) * d; o[11] = (a[9] * b02 - a[8] * b04 - a[11] * b00) * d;
    o[12] = (a[5] * b07 - a[4] * b09 - a[6] * b06) * d; o[13] = (a[0] * b09 - a[1] * b07 + a[2] * b06) * d;
    o[14] = (a[13] * b01 - a[12] * b03 - a[14] * b00) * d; o[15] = (a[8] * b03 - a[9] * b01 + a[10] * b00) * d;
    return o;
  }
  function xf(m, p, w) { // transforme un point (w = 1) ou une direction (w = 0)
    var x = p[0], y = p[1], z = p[2], r = [m[0] * x + m[4] * y + m[8] * z + m[12] * w, m[1] * x + m[5] * y + m[9] * z + m[13] * w, m[2] * x + m[6] * y + m[10] * z + m[14] * w, m[3] * x + m[7] * y + m[11] * z + m[15] * w];
    return w && r[3] ? [r[0] / r[3], r[1] / r[3], r[2] / r[3]] : [r[0], r[1], r[2]];
  }
  var DEG = Math.PI / 180;

  /* Matrice locale d'une primitive, et boîte englobante locale de chaque type de pièce. */
  Object.keys(DEFS).forEach(function (k) {
    var lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
    DEFS[k].p.forEach(function (q) {
      var r = q.r === 'x' ? rotZ(90 * DEG) : (q.r === 'z' ? rotX(90 * DEG) : m4());
      q.M = mul(trans(q.p[0], q.p[1], q.p[2]), mul(r, scal(q.s[0], q.s[1], q.s[2])));
      [-0.5, 0.5].forEach(function (a) { [-0.5, 0.5].forEach(function (b) { [-0.5, 0.5].forEach(function (c) {
        var v = xf(q.M, [a, b, c], 1);
        for (var i = 0; i < 3; i++) { lo[i] = Math.min(lo[i], v[i]); hi[i] = Math.max(hi[i], v[i]); }
      }); }); });
    });
    DEFS[k].lo = lo; DEFS[k].hi = hi;
  });

  /* ============================ ÉTAT (sauvegardé avec la partie) ============================ */

  function store() { var S = RA.state(); return S.pdata.a3d || (S.pdata.a3d = {}); }
  function freshParts() {
    var o = {};
    START.forEach(function (s) { o[s[0]] = { kind: s[1], x: s[2], y: 0, z: s[3], yaw: s[4], slot: null }; });
    return o;
  }

  /* ============================ RENDU ET INTERACTION ============================ */

  function open(app) {
    var st = store();
    if (!st.parts) st.parts = freshParts();
    var P = st.parts;
    START.forEach(function (s) { if (!P[s[0]]) P[s[0]] = { kind: s[1], x: s[2], y: 0, z: s[3], yaw: s[4], slot: null }; }); // anciennes sauvegardes
    if (!st.wires) { st.wires = []; st.next = 1; st.jumpers = { ENA: true, ENB: true, V5: true }; }
    var mode = 'montage';

    app.innerHTML = '<section class="a3d"><p class="crumb"><button type="button" class="link" data-home>← Accueil</button></p>' +
      '<h1>Atelier 3D · montage et câblage</h1><p class="small">Mode libre : il ne compte pas pour la progression des phases. Glisse une pièce pour la prendre et la poser. ' +
      'Pour la tourner de 90° : touche <strong>R</strong> pendant que tu la tiens, ou double-clic (double-tap) dessus. Glisse sur le fond pour tourner autour du bureau, molette ou boutons +/− pour zoomer.</p>' +
      '<div class="a3d-wrap"><div class="a3d-view"><canvas id="a3dCv" aria-label="Bureau en 3D avec les pièces du robot"></canvas><div class="a3d-tip" id="a3dTip" hidden></div>' +
      '<div class="a3d-cam"><button type="button" class="btn small ghost" data-v="iso">Vue 3/4</button><button type="button" class="btn small ghost" data-v="top">Dessus</button><button type="button" class="btn small ghost" data-v="front">Face</button><button type="button" class="btn small ghost" data-v="robot">Robot de près</button>' +
      '<button type="button" class="btn small ghost" data-z="-1">+</button><button type="button" class="btn small ghost" data-z="1">−</button><button type="button" class="btn small ghost" id="a3dReset">Tout remettre sur le bureau</button></div></div>' +
      '<aside class="a3d-steps"><div class="a3d-mode"><button type="button" class="btn small" data-mode="montage">1. Montage</button><button type="button" class="btn small ghost" data-mode="fil">2. Câblage</button><button type="button" class="btn small ghost" data-mode="essai">3. Essai</button></div><div id="a3dInfo"></div>' +
      '<h2 id="a3dH">Instructions</h2><ol id="a3dList"></ol><div id="a3dFil" hidden></div><div id="a3dEssai" hidden></div><div id="a3dMsg" aria-live="polite"></div></aside></div></section>';

    var cv = document.getElementById('a3dCv'), tip = document.getElementById('a3dTip'), list = document.getElementById('a3dList'), msgEl = document.getElementById('a3dMsg'), filEl = document.getElementById('a3dFil'), essEl = document.getElementById('a3dEssai'), infoEl = document.getElementById('a3dInfo');
    var gl = cv.getContext('webgl', { antialias: true }) || cv.getContext('experimental-webgl');
    if (!gl) { cv.parentNode.innerHTML = '<p class="bad-msg">Ton navigateur ne propose pas WebGL : l\'atelier 3D ne peut pas s\'afficher. Les 9 phases restent utilisables.</p>'; return; }

    /* ---- Shaders et maillages ---- */
    function sh(type, src) { var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; }
    var prog = gl.createProgram();
    gl.attachShader(prog, sh(gl.VERTEX_SHADER, 'attribute vec3 aP; attribute vec3 aN; uniform mat4 uMVP; uniform mat4 uM; varying vec3 vN;' +
      'void main(){ vN = mat3(uM) * aN; gl_Position = uMVP * vec4(aP, 1.0); }'));
    gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, 'precision mediump float; varying vec3 vN; uniform vec4 uC; uniform vec3 uL;' +
      'void main(){ vec3 n = normalize(vN); float d = max(dot(n, uL), 0.0) * 0.65 + max(dot(n, vec3(-0.4, 0.3, -0.5)), 0.0) * 0.15; gl_FragColor = vec4(uC.rgb * (0.42 + d), uC.a); }'));
    gl.linkProgram(prog); gl.useProgram(prog);
    var aP = gl.getAttribLocation(prog, 'aP'), aN = gl.getAttribLocation(prog, 'aN');
    var uMVP = gl.getUniformLocation(prog, 'uMVP'), uM = gl.getUniformLocation(prog, 'uM'), uC = gl.getUniformLocation(prog, 'uC'), uL = gl.getUniformLocation(prog, 'uL');

    function mesh(data) { var b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW); return { b: b, n: data.length / 6 }; }
    function boxData() {
      var d = [], F = [[[1, 0, 0], [0, 1, 0], [0, 0, 1]], [[-1, 0, 0], [0, 0, 1], [0, 1, 0]], [[0, 1, 0], [0, 0, 1], [1, 0, 0]], [[0, -1, 0], [1, 0, 0], [0, 0, 1]], [[0, 0, 1], [1, 0, 0], [0, 1, 0]], [[0, 0, -1], [0, 1, 0], [1, 0, 0]]];
      F.forEach(function (f) {
        var n = f[0], u = f[1], v = f[2];
        function P(a, b) { return [n[0] * 0.5 + (u[0] * a + v[0] * b) * 0.5, n[1] * 0.5 + (u[1] * a + v[1] * b) * 0.5, n[2] * 0.5 + (u[2] * a + v[2] * b) * 0.5]; }
        [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]].forEach(function (t) { d.push.apply(d, P(t[0], t[1]).concat(n)); });
      });
      return d;
    }
    var BOX = mesh(boxData()), CYL = mesh(cylinder(28));
    function cylinder(seg) {
      var d = [];
      function v(x, y, z, n) { d.push(x, y, z, n[0], n[1], n[2]); }
      for (var i = 0; i < seg; i++) {
        var a0 = i / seg * Math.PI * 2, a1 = (i + 1) / seg * Math.PI * 2;
        var c0 = Math.cos(a0), s0 = Math.sin(a0), c1 = Math.cos(a1), s1 = Math.sin(a1);
        var n0 = [c0, 0, s0], n1 = [c1, 0, s1];
        v(c0 / 2, -0.5, s0 / 2, n0); v(c1 / 2, 0.5, s1 / 2, n1); v(c1 / 2, -0.5, s1 / 2, n1);
        v(c0 / 2, -0.5, s0 / 2, n0); v(c0 / 2, 0.5, s0 / 2, n0); v(c1 / 2, 0.5, s1 / 2, n1);
        v(0, 0.5, 0, [0, 1, 0]); v(c1 / 2, 0.5, s1 / 2, [0, 1, 0]); v(c0 / 2, 0.5, s0 / 2, [0, 1, 0]);
        v(0, -0.5, 0, [0, -1, 0]); v(c0 / 2, -0.5, s0 / 2, [0, -1, 0]); v(c1 / 2, -0.5, s1 / 2, [0, -1, 0]);
      }
      return d;
    }
    function rgba(hex, a) { return [parseInt(hex.slice(1, 3), 16) / 255, parseInt(hex.slice(3, 5), 16) / 255, parseInt(hex.slice(5, 7), 16) / 255, a]; }

    /* ---- Caméra ---- */
    var cam = st.cam || { th: 30, ph: 45, d: 100, t: [12, 0, 0] };
    var VIEWS = { iso: { th: 30, ph: 45, d: 100, t: [12, 0, 0] }, top: { th: 0, ph: 85, d: 80, t: [0, 0, 0] }, front: { th: 0, ph: 12, d: 45, t: [O[0], 3, O[2]] }, robot: { th: 20, ph: 55, d: 34, t: [O[0], 3, O[2]] }, essai: { th: 35, ph: 38, d: 52, t: [O[0], 3, O[2] + 9] } };
    var VP, IVP, W = 0, H = 0;
    function camera() {
      var dpr = Math.min(2, window.devicePixelRatio || 1), w = cv.clientWidth, h = cv.clientHeight;
      if (w * dpr !== W || h * dpr !== H) { W = cv.width = Math.round(w * dpr); H = cv.height = Math.round(h * dpr); }
      var th = cam.th * DEG, ph = cam.ph * DEG;
      var eye = [cam.t[0] + cam.d * Math.cos(ph) * Math.sin(th), cam.t[1] + cam.d * Math.sin(ph), cam.t[2] + cam.d * Math.cos(ph) * Math.cos(th)];
      VP = mul(persp(45 * DEG, W / H, 1, 600), lookAt(eye, cam.t, [0, 1, 0]));
      IVP = inv(VP);
    }

    /* ---- Pièces : position dans le monde, boîte englobante, empilement ---- */
    function partM(p) { return mul(trans(p.x, p.y, p.z), rotY(p.yaw * DEG)); }
    function footprint(p) { // boîte englobante dans le monde (x, z) + hauteur
      var D = DEFS[p.kind], M = partM(p), lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
      [D.lo[0], D.hi[0]].forEach(function (a) { [D.lo[2], D.hi[2]].forEach(function (c) { [D.lo[1], D.hi[1]].forEach(function (b) {
        var v = xf(M, [a, b, c], 1); for (var i = 0; i < 3; i++) { lo[i] = Math.min(lo[i], v[i]); hi[i] = Math.max(hi[i], v[i]); }
      }); }); });
      return { lo: lo, hi: hi };
    }
    function stackTop(id, x, z) { // hauteur sur laquelle une pièce posée en (x, z) vient reposer
      var me = P[id], fp = footprint({ kind: me.kind, x: x, y: 0, z: z, yaw: me.yaw }), top = 0;
      Object.keys(P).forEach(function (k) {
        if (k === id) return;
        var f = footprint(P[k]);
        if (f.lo[0] < fp.hi[0] - 0.2 && f.hi[0] > fp.lo[0] + 0.2 && f.lo[2] < fp.hi[2] - 0.2 && f.hi[2] > fp.lo[2] + 0.2) top = Math.max(top, f.hi[1]);
      });
      return top;
    }
    function slotFilled(sid) { return Object.keys(P).some(function (k) { return P[k].slot === sid; }); }
    function slotOpen(s) { return !slotFilled(s.id) && s.needs.every(slotFilled); }
    function curStep() { for (var i = 0; i < SLOTS.length; i++) if (!slotFilled(SLOTS[i].id)) return SLOTS[i]; return null; }

    /* ---- Dessin ---- */
    var held = null, hover = null, near = null, raf = 0;
    function prim(M, q, col) {
      var mm = mul(M, q.M), msh = q.m === 'b' ? BOX : CYL;
      gl.bindBuffer(gl.ARRAY_BUFFER, msh.b);
      gl.vertexAttribPointer(aP, 3, gl.FLOAT, false, 24, 0); gl.vertexAttribPointer(aN, 3, gl.FLOAT, false, 24, 12);
      gl.uniformMatrix4fv(uMVP, false, mul(VP, mm)); gl.uniformMatrix4fv(uM, false, mm); gl.uniform4fv(uC, col);
      gl.drawArrays(gl.TRIANGLES, 0, msh.n);
    }
    function draw() {
      raf = 0;
      if (!cv.isConnected) return;
      camera();
      var now = performance.now(), dt = Math.min(0.05, (now - lastT) / 1000); lastT = now;
      if (mode === 'essai') { spin.G += simR.wG * dt; spin.D += simR.wD * dt; redrawNext = true; }
      gl.viewport(0, 0, W, H); gl.clearColor(0.93, 0.91, 0.87, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.enable(gl.DEPTH_TEST); gl.enableVertexAttribArray(aP); gl.enableVertexAttribArray(aN);
      gl.uniform3fv(uL, norm([0.4, 1, 0.6]));
      // bureau, pieds, tapis de montage
      var I = m4();
      prim(I, { m: 'b', M: mul(trans(0, -1.5, 0), scal(120, 3, 70)) }, rgba('#b98b5a', 1));
      [[-56, -31], [56, -31], [-56, 31], [56, 31]].forEach(function (l) { prim(I, { m: 'b', M: mul(trans(l[0], -38, l[1]), scal(4, 70, 4)) }, rgba('#8a6440', 1)); });
      prim(I, { m: 'b', M: mul(trans(O[0], 0.02, O[2]), scal(30, 0.04, 22)) }, rgba('#6b7280', 1));
      prim(I, { m: 'b', M: mul(trans(O[0], 0.03, O[2] + 10), scal(3, 0.04, 1)) }, rgba('#e5e7eb', 1)); // repère « avant »
      // pièces
      Object.keys(P).forEach(function (k) {
        var p = P[k], M = partM(p), lift = k === held ? 1.06 : 1, fl = 0;
        if (anim && anim.k === k) { // la pièce glisse dans son emplacement
          var f = Math.max(0, 1 - (performance.now() - anim.t0) / 260); f = f * f;
          M = mul(trans(anim.off[0] * f, anim.off[1] * f, anim.off[2] * f), M);
          fl = Math.max(0, 1 - (performance.now() - anim.t0) / 700);
          if (fl > 0) redrawNext = true; else anim = null;
        }
        if (mode === 'essai' && p.kind === 'roue' && p.slot) M = mul(M, mul(trans(0, 3.3, 0), mul(rotX(spin[p.slot === 'rG' ? 'G' : 'D'] * (p.yaw === 180 ? -1 : 1)), trans(0, -3.3, 0))));
        DEFS[p.kind].p.forEach(function (q, qi) {
          var c = rgba(q.c, 1), Mq = M;
          if (mode === 'essai' && p.kind === 'inter' && qi === 1 && run.sw) Mq = mul(M, trans(-0.6, 0, 0)); // levier basculé : ON
          if (mode === 'essai' && p.kind === 'led' && qi >= 2 && simR.led) c = [1, 0.35, 0.3, 1];
          if (fl) c = [c[0] + (0.2 - c[0]) * fl * 0.6, c[1] + (0.85 - c[1]) * fl * 0.6, c[2] + (0.35 - c[2]) * fl * 0.6, 1]; // éclair vert : bien posé
          if (k === hover && k !== held) c = [c[0] * 1.15 + 0.05, c[1] * 1.15 + 0.05, c[2] * 1.15 + 0.05, 1];
          prim(Mq, q, lift > 1 ? [Math.min(1, c[0] * 1.1), Math.min(1, c[1] * 1.1), Math.min(1, c[2] * 1.1), 1] : c);
        });
      });
      // fils posés, fil en cours, bornes
      st.wires.forEach(function (w) { var a = tpos(w.a), b = tpos(w.b); if (a && b) wire(a, b, rgba(wireColor(w), 1)); });
      if (mode === 'essai') {
        if (simR.s) st.wires.forEach(function (w, i) { // points qui circulent là où il y a une tension
          var v = Math.abs(VG(simR.s, w.a)), a = tpos(w.a), b = tpos(w.b);
          if (v < 0.8 || !a || !b) return;
          var pts = curve(a, b), col = v > 6.5 ? [1, 0.15, 0.1, 1] : (v > 4 ? [1, 0.6, 0.05, 1] : [1, 0.95, 0.2, 1]);
          for (var j = 0; j < 3; j++) {
            var t = ((now / 1400 + j / 3 + i * 0.13) % 1) * 12, n = Math.floor(t), f2 = t - n, A = pts[n], B = pts[Math.min(12, n + 1)];
            prim(I, { m: 'b', M: mul(trans(A[0] + (B[0] - A[0]) * f2, A[1] + (B[1] - A[1]) * f2, A[2] + (B[2] - A[2]) * f2), scal(0.32, 0.32, 0.32)) }, col);
          }
        });
        var hz = handZ();
        prim(I, { m: 'b', M: mul(trans(O[0], 4.5, hz + 0.6), scal(7, 9, 1.2)) }, k_hand === 'hover' ? [0.95, 0.75, 0.6, 1] : [0.88, 0.67, 0.52, 1]);
        prim(I, { m: 'b', M: mul(trans(O[0], 9.8, hz + 0.6), scal(1.4, 2, 1.2)) }, [0.88, 0.67, 0.52, 1]);
      }
      if (drag && drag.wire) { var a0 = tpos(drag.wire), b0 = hoverT ? tpos(hoverT) : drag.end; if (a0 && b0) wire(a0, b0, [0.95, 0.75, 0.1, 1]); }
      if (mode === 'fil') Object.keys(TPOS).forEach(function (t) {
        var q = tpos(t); if (!q) return;
        var c = t === hoverT || (drag && drag.wire === t) ? [1, 0.85, 0.1, 1] : (nextW && (t === nextW.a || t === nextW.b) ? [0.15, 0.6, 1, 1] : [0.78, 0.7, 0.45, 1]);
        prim(I, { m: 'b', M: mul(trans(q[0], q[1], q[2]), scal(0.2, 0.2, 0.2)) }, c);
      });
      // transparents : ombre de la pièce tenue, fantôme de l'instruction en cours ou de l'emplacement visé
      gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
      if (held) {
        var h = P[held], f = footprint(h), top = stackTop(held, h.x, h.z);
        prim(I, { m: 'b', M: mul(trans((f.lo[0] + f.hi[0]) / 2, top + 0.05, (f.lo[2] + f.hi[2]) / 2), scal(f.hi[0] - f.lo[0], 0.05, f.hi[2] - f.lo[2])) }, [0, 0, 0, 0.25]);
      }
      if (mode === 'fil' && nextW) { var na = tpos(nextW.a), nb = tpos(nextW.b); if (na && nb) wire(na, nb, [0.15, 0.6, 1, 0.35]); } // fil suivant, en fantôme
      if (mode === 'essai') {
        var led = partIn('led');
        if (led && simR.led) { var lp = xf(partM(led), [0, 0.8, 0], 1); prim(I, { m: 'c', M: mul(trans(lp[0], lp[1], lp[2]), scal(1.6, 1.4, 1.6)) }, [1, 0.3, 0.2, 0.3]); }
        if (simR.ping) { // l'ultrason part du capteur, rebondit sur la main et revient (ralenti pour être visible)
          var z0 = sensorZ(), z1 = handZ(), ph = (now % 900) / 900, zz = ph < 0.5 ? z0 + (z1 - z0) * ph * 2 : z1 - (z1 - z0) * (ph - 0.5) * 2, sz = 1.5 + Math.abs(zz - z0) * 0.35;
          prim(I, { m: 'b', M: mul(trans(O[0], 3.5, zz), scal(sz * 1.6, sz, 0.15)) }, ph < 0.5 ? [0.2, 0.6, 1, 0.35] : [0.2, 0.9, 0.5, 0.35]);
        }
        var bz = partIn('buzzer');
        if (bz && performance.now() < run.buzzUntil && simR.buzzOK) { var bp = xf(partM(bz), [0, 0.6, -0.1], 1), r = 1.5 + ((now % 300) / 300) * 2.5; prim(I, { m: 'c', M: mul(trans(bp[0], bp[1], bp[2]), scal(r, 0.1, r)) }, [1, 1, 1, 0.4]); redrawNext = true; }
      }
      var g = mode === 'montage' ? (near || curStep()) : null;
      if (g) {
        var kind = g.kind, gp = { kind: kind, x: O[0] + g.p[0], y: g.p[1], z: O[2] + g.p[2], yaw: g.yaws[0] };
        var col = near ? (nearBad ? [1, 0.55, 0.1, 0.5] : [0.1, 0.75, 0.3, 0.45]) : [0.1, 0.55, 0.95, 0.28];
        DEFS[kind].p.forEach(function (q) { prim(partM(gp), q, col); });
      }
      gl.depthMask(true); gl.disable(gl.BLEND);
      if (redrawNext) { redrawNext = false; redraw(); }
    }
    var anim = null, redrawNext = false, nearBad = false;
    function redraw() { if (!raf) raf = requestAnimationFrame(draw); }

    /* ---- Câblage : bornes et fils ---- */
    var hoverT = null, nextW = null;
    function partIn(sid) { for (var k in P) if (P[k].slot === sid) return P[k]; return null; }
    function tpos(t) { var e = TPOS[t], p = e && partIn(e[0]); return p ? xf(partM(p), e[1], 1) : null; }
    function lab(t) { return RA.TERMS[t] ? RA.TERMS[t].label : t; }
    function wireColor(w) {
      var ab = w.a + ' ' + w.b;
      if (/GND|P0|B:-|D:K/.test(ab)) return '#1a1a1a';
      if (/P6|SW|12V/.test(ab)) return '#d32f2f';
      if (/5V|VCC|VIN/.test(ab)) return '#f57c00';
      return ['#fbc02d', '#2e7d32', '#1565c0', '#eeeeee', '#7b1fa2', '#6d4c41'][w.n % 6];
    }
    function seg(a, b, col) { // fil = suite de petites boîtes orientées de a vers b
      var d = sub(b, a), len = Math.sqrt(dot(d, d)); if (len < 1e-4) return;
      var y = [d[0] / len, d[1] / len, d[2] / len], x = norm(cross(y, Math.abs(y[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0])), z = cross(x, y), w = 0.16, M = m4();
      M[0] = x[0] * w; M[1] = x[1] * w; M[2] = x[2] * w; M[4] = d[0]; M[5] = d[1]; M[6] = d[2]; M[8] = z[0] * w; M[9] = z[1] * w; M[10] = z[2] * w;
      M[12] = (a[0] + b[0]) / 2; M[13] = (a[1] + b[1]) / 2; M[14] = (a[2] + b[2]) / 2;
      prim(M, { m: 'b', M: m4() }, col);
    }
    function curve(a, b) { // courbe de Bézier : le fil monte, puis redescend sur la borne (13 points)
      var dd = sub(b, a), h = 1 + 0.25 * Math.sqrt(dot(dd, dd)), p1 = [a[0], a[1] + h, a[2]], p2 = [b[0], b[1] + h, b[2]], pts = [];
      for (var i = 0; i <= 12; i++) {
        var t = i / 12, u = 1 - t;
        pts.push([0, 1, 2].map(function (k) { return u * u * u * a[k] + 3 * u * u * t * p1[k] + 3 * u * t * t * p2[k] + t * t * t * b[k]; }));
      }
      return pts;
    }
    function wire(a, b, col) { var pts = curve(a, b); for (var i = 1; i < pts.length; i++) seg(pts[i - 1], pts[i], col); }
    function termAt(e) { // borne la plus proche du pointeur à l'écran (rayon 10 px)
      var r = cv.getBoundingClientRect(), best = null, bd = 10;
      Object.keys(TPOS).forEach(function (t) {
        var q = tpos(t); if (!q) return;
        var v = xf(VP, q, 1); if (v[2] > 1) return;
        var d = Math.hypot(r.left + (v[0] + 1) / 2 * r.width - e.clientX, r.top + (1 - v[1]) / 2 * r.height - e.clientY);
        if (d < bd) { bd = d; best = t; }
      });
      return best;
    }
    function wiresOn(sid) { return st.wires.filter(function (w) { return (TPOS[w.a] && TPOS[w.a][0] === sid) || (TPOS[w.b] && TPOS[w.b][0] === sid); }); }
    function addWire(a, b) {
      if (st.wires.some(function (w) { return (w.a === a && w.b === b) || (w.a === b && w.b === a); })) return say('Ce fil existe déjà.', 'hint');
      st.wires.push({ a: a, b: b, n: st.next++ });
      RA.log('Atelier 3D : fil n°' + (st.next - 1) + ' posé : ' + lab(a) + ' ↔ ' + lab(b) + '.');
      msgEl.innerHTML = ''; RA.save(); filPanel();
    }
    /* Panneau du câblage : bloc en cours, cavaliers, fils posés, mise sous tension. */
    function filPanel() {
      var bi = 0, miss = [];
      for (; bi < BLOCS.length; bi++) { miss = RA.check(st.wires, BLOCS.slice(0, bi + 1)).filter(function (x) { return x.k === 'manque'; }); if (miss.some(function (x) { return x.w.bloc === BLOCS[bi]; })) break; }
      var bloc = BLOCS[Math.min(bi, 2)], missing = {}, bad = RA.check(st.wires).filter(function (x) { return x.k === 'faux'; });
      miss.forEach(function (x) { missing[x.w.id] = true; });
      var todo = RA.WIRES.filter(function (w) { return w.bloc === bloc; });
      nextW = bi < BLOCS.length ? todo.filter(function (w) { return missing[w.id]; })[0] || null : null;
      var J = st.jumpers;
      filEl.innerHTML = '<p class="small">Glisse d\'une borne à une autre pour poser un fil Dupont. Survole une borne pour lire son nom. Les bornes du fil suivant sont en bleu, le fil à poser est dessiné en transparence. Zoome (molette, +) si les broches sont trop serrées.</p>' +
        (bi < BLOCS.length ? '<h3>Bloc ' + (bi + 1) + ' / 3 : ' + bloc + '</h3><ol>' + todo.map(function (w) {
          return '<li class="' + (missing[w.id] ? (w === nextW ? 'cur' : '') : 'done') + '">' + (missing[w.id] ? '' : '✓ ') + RA.esc(lab(w.a)) + ' → ' + RA.esc(lab(w.b)) + '</li>';
        }).join('') + '</ol>' : '<p class="ok-msg">Les 27 fils du schéma sont posés.</p>') +
        (bloc !== 'puissance' && (J.ENA || J.ENB) ? '<p class="bad-msg">Retire les cavaliers ENA et ENB : l\'ESP32 pilotera ces broches. Laissés en place, ils envoient 5 V sur D32 et D33.</p>' : '') +
        '<p>Cavaliers du L298N : ' + ['ENA', 'ENB', 'V5'].map(function (k) { return '<button type="button" class="btn small ghost" data-j="' + k + '">' + (k === 'V5' ? '5V-EN' : k) + ' : ' + (J[k] ? 'en place' : 'retiré') + '</button>'; }).join(' ') + '</p>' +
        (bad.length ? '<div class="bad-msg"><strong>Fils qui ne sont pas sur le schéma :</strong><ul>' + bad.map(function (x) { return '<li>n°' + x.w.n + ' : ' + RA.esc(lab(x.w.a)) + ' ↔ ' + RA.esc(lab(x.w.b)) + '</li>'; }).join('') + '</ul></div>' : '') +
        '<details><summary>Fils posés (' + st.wires.length + ')</summary><ol class="wires">' + st.wires.map(function (w, i) { return '<li>n°' + w.n + ' : ' + RA.esc(lab(w.a)) + ' ↔ ' + RA.esc(lab(w.b)) + ' <button type="button" class="link" data-rm="' + i + '">retirer</button></li>'; }).join('') + '</ol></details>' +
        '<p><button type="button" class="btn" id="a3dOn">Mettre sous tension (interrupteur ON)</button></p>';
      filEl.querySelectorAll('[data-j]').forEach(function (b) { b.onclick = function () { var k = b.getAttribute('data-j'); J[k] = !J[k]; RA.log('Atelier 3D : cavalier ' + k + ' ' + (J[k] ? 'mis' : 'retiré') + '.'); RA.save(); filPanel(); }; });
      filEl.querySelectorAll('[data-rm]').forEach(function (b) { b.onclick = function () { var w = st.wires.splice(+b.getAttribute('data-rm'), 1)[0]; RA.log('Atelier 3D : fil n°' + w.n + ' retiré.'); RA.save(); filPanel(); }; });
      filEl.querySelector('#a3dOn').onclick = powerOn;
      redraw();
    }
    function powerOn() {
      var c = RA.freshCircuit(); c.wires = st.wires.slice(); c.jumpers = JSON.parse(JSON.stringify(st.jumpers)); c.sw = true;
      var Wd = { c: c, faults: [], found: {}, broken: {} }, d = RA.dangers(Wd);
      if (d.length) {
        RA.log('Atelier 3D : SURCHAUFFE simulée — ' + d.map(function (x) { return x.cause; }).join(' ; ') + '.', 'danger');
        return say('<strong>SURCHAUFFE !</strong> ' + d.map(function (x) { return RA.esc(x.cause) + ' : ' + RA.txt(x.d); }).join('<br>') + '<br><em>En vrai, la pièce serait détruite. Ici, mode libre : rien n\'est compté. Interrupteur coupé ; corrige et réessaie.</em>', 'bad-msg');
      }
      if (!RA.energized(Wd)) return say('Rien ne s\'allume : les piles ne sont pas reliées au L298N (bloc puissance incomplet).', 'hint');
      var s = RA.solve(Wd, {}), errs = RA.check(st.wires), ok = !errs.length && !st.jumpers.ENA && !st.jumpers.ENB && st.jumpers.V5;
      var rep = 'Borne 12V du L298N : ' + RA.fmtV(s.Vl298) + ' · sortie 5V : ' + RA.fmtV(s.reg) + ' · ESP32 : ' + (s.esp ? 'LED rouge allumée' : 'éteinte') + ' · HC-SR04 : ' + (s.hc ? 'alimenté' : 'non alimenté') + '.';
      RA.log('Atelier 3D : mise sous tension — ' + rep, ok ? 'ok' : 'info');
      say((ok ? '<strong>Câblage complet et correct.</strong> ' : '<strong>Pas de fumée.</strong> ' + (errs.length ? errs.length + ' fil(s) manquent ou sont faux. ' : '')) + rep + (ok ? ' Le robot est prêt pour le programme (phases 5 à 7).' : ''), ok ? 'ok-msg' : 'hint');
    }
    function setMode(m) {
      if (m !== 'montage' && curStep()) { say('Termine d\'abord le montage : ' + (m === 'fil' ? 'le câblage' : 'l\'essai') + ' se fait quand toutes les pièces sont à leur place.', 'hint'); return; }
      if (run.sw) { run.sw = false; RA.log('Atelier 3D : interrupteur coupé (changement de mode).'); }
      mode = m; msgEl.innerHTML = ''; hoverT = null; run.cmd = 'S';
      app.querySelectorAll('[data-mode]').forEach(function (b) { b.className = 'btn small' + (b.getAttribute('data-mode') === m ? '' : ' ghost'); });
      list.hidden = m !== 'montage'; filEl.hidden = m !== 'fil'; essEl.hidden = m !== 'essai';
      document.getElementById('a3dH').textContent = { montage: 'Instructions', fil: 'Câblage', essai: 'Essai : le robot fonctionne' }[m];
      if (m !== 'montage') cam = JSON.parse(JSON.stringify(m === 'essai' ? VIEWS.essai : VIEWS.robot));
      if (m === 'fil') filPanel(); else if (m === 'essai') { nextW = null; sim(); } else { nextW = null; steps(); }
      redraw();
    }

    /* ---- Essai : le robot (programmé avec robot.ino) fonctionne sur son support, roues en l'air ---- */
    var simC = RA.freshCircuit(), run = { sw: false, cmd: 'S', led: false, buzzUntil: 0, hand: 22 }, simR = { wG: 0, wD: 0 }, spin = { G: 0, D: 0 }, lastT = performance.now(), k_hand = null;
    function VG(s, t) { return s.v(t) - s.v('L:GND'); }
    function sensorZ() { return O[2] + 5.4 + 0.7; }
    function handZ() { return sensorZ() + run.hand; }
    function simWorld() { simC.wires = st.wires; simC.jumpers = st.jumpers; simC.sw = run.sw; return { c: simC, faults: [], found: {}, broken: {} }; }
    function sim() {
      var Wd = simWorld(), P0 = RA.state().params, g = GPIO[run.cmd], en = run.cmd === 'S' ? 0 : P0.vitesse / 255;
      var gp = { D26: g[0], D27: g[1], D14: g[2], D25: g[3], D32: en, D33: en, D4: run.led ? 1 : 0, D23: performance.now() < run.buzzUntil ? 1 : 0, D5: 0 };
      var s = run.sw ? RA.solve(Wd, { gpio: gp, load: 'run' }) : null;
      var sens = run.sw ? RA.solve(Wd, { gpio: { D5: 1 }, echo: true }) : null, u = RA.links(Wd);
      var okS = !!(sens && sens.esp && sens.hc && u.find('H:TRIG') === u.find('E:D5') && sens.d18 >= 2.475);
      function w(side) { var v = s && s.esp ? s.motor(side) : 0, a = Math.abs(v); return a > 1.8 ? (v > 0 ? 1 : -1) * (a - 1.8) * 2 : 0; }
      simR = { s: s, sens: sens, okS: okS, dist: okS && run.hand <= 400 ? run.hand : -1, wG: w('G'), wD: w('D'), led: !!(s && s.led), ping: !!(sens && sens.esp && sens.hc && u.find('H:TRIG') === u.find('E:D5')),
        buzzOK: !!(run.sw && RA.solve(Wd, { gpio: { D23: 1 } }).buzz) };
      // le programme : avance coupée si obstacle sous le seuil
      if (run.cmd === 'F' && simR.dist > 0 && simR.dist < P0.seuil) { run.cmd = 'S'; RA.log('Atelier 3D : obstacle à ' + simR.dist + ' cm, arrêt automatique.', 'ok'); run.note = '<p class="ok-msg">Arrêt automatique : ta main est arrivée à ' + simR.dist + ' cm, sous le seuil de ' + P0.seuil + ' cm. Le programme a coupé ENA et ENB.</p>'; return sim(); }
      essaiPanel();
    }
    function toggleSw() {
      run.sw = !run.sw;
      if (run.sw) {
        var d = RA.dangers(simWorld());
        if (d.length) {
          run.sw = false;
          RA.log('Atelier 3D : SURCHAUFFE simulée — ' + d.map(function (x) { return x.cause; }).join(' ; ') + '.', 'danger');
          sim(); return essaiPanel('<p class="bad-msg"><strong>SURCHAUFFE !</strong> ' + d.map(function (x) { return RA.esc(x.cause) + ' : ' + RA.txt(x.d); }).join('<br>') + '<br><em>En vrai, la pièce serait détruite. Ici, mode libre : rien n\'est compté. Corrige le câblage (mode 2).</em></p>');
        }
      }
      RA.log('Atelier 3D : interrupteur sur ' + (run.sw ? 'ON' : 'OFF') + '.');
      if (!run.sw) run.cmd = 'S';
      sim();
    }
    function send(c) {
      run.note = '';
      if (!run.sw) return essaiPanel('<p class="hint">Allume d\'abord le robot : clique sur l\'interrupteur (sur le robot ou le bouton ci-dessous).</p>');
      if (c === 'W') { run.led = !run.led; return sim(); }
      if (c === 'H') { run.buzzUntil = performance.now() + 300; sim(); if (simR.buzzOK) RA.beep(2300, 300); setTimeout(sim, 320); redraw(); return; }
      if (c === 'F' && simR.dist > 0 && simR.dist < RA.state().params.seuil) { run.cmd = 'S'; sim(); return essaiPanel('<p class="bad-msg">Commande F refusée : obstacle à ' + simR.dist + ' cm. Le robot répond « OBSTACLE » au téléphone.</p>'); }
      run.cmd = c; sim();
    }
    function hl(v) { return v >= 2.3 ? 'HIGH' : 'LOW'; }
    function sensTxt(a, b) { return a === b ? 'frein / arrêt' : (a ? 'en avant' : 'en arrière'); }
    function wheel(w) { return w > 0 ? 'tourne en avant' : (w < 0 ? 'tourne en arrière' : 'ne tourne pas'); }
    function explain() {
      var s = simR.s, P0 = RA.state().params, L = [];
      if (!run.sw) return '<p>Interrupteur sur <strong>OFF</strong> : aucune pile n\'alimente le circuit. Clique sur l\'interrupteur pour allumer le robot.</p>';
      var F = RA.fmtV;
      L.push('<strong>Alimentation</strong> : piles ' + F(s.Vbat) + ' → interrupteur → borne 12V du L298N (' + F(s.Vl298) + '). Son régulateur fabrique ' + F(s.reg) + ' pour le VIN de l\'ESP32 (' + F(VG(s, 'E:VIN')) + ') et le VCC du capteur.');
      if (!s.esp) { L.push('<span class="badtxt">L\'ESP32 est éteinte</span> : elle a besoin d\'environ 5 V sur VIN. Vérifie les fils 5V → VIN et GND → GND (mode Câblage).'); return '<ol>' + L.map(function (x) { return '<li>' + x + '</li>'; }).join('') + '</ol>'; }
      L.push('<strong>ESP32 allumée</strong> : elle exécute robot.ino (VITESSE = ' + P0.vitesse + ', SEUIL_CM = ' + P0.seuil + ').');
      if (run.cmd === 'S') L.push('<strong>Commande S</strong> : D32 → ENA et D33 → ENB à 0 % : le L298N ne laisse passer aucun courant, les moteurs sont arrêtés.');
      else {
        var i1 = VG(s, 'L:IN1'), i2 = VG(s, 'L:IN2'), i3 = VG(s, 'L:IN3'), i4 = VG(s, 'L:IN4'), pct = Math.round(P0.vitesse / 2.55);
        L.push('<strong>Commande ' + run.cmd + '</strong> : l\'ESP32 met IN1 = ' + F(i1) + ' (' + hl(i1) + '), IN2 = ' + F(i2) + ' (' + hl(i2) + ') → moteur gauche ' + sensTxt(i1 >= 2.3, i2 >= 2.3) + ' ; IN3 = ' + F(i3) + ' (' + hl(i3) + '), IN4 = ' + F(i4) + ' (' + hl(i4) + ') → moteur droit ' + sensTxt(i3 >= 2.3, i4 >= 2.3) + '.');
        L.push('<strong>Vitesse</strong> : ENA et ENB reçoivent une {{PWM}} à ' + pct + ' % (VITESSE ' + P0.vitesse + ' / 255) : la broche clignote très vite entre 0 et 3,3 V. Un multimètre lit la moyenne : ENA ≈ ' + F(VG(s, 'L:ENA')) + '.');
        L.push('<strong>L298N</strong> : il relie chaque moteur aux piles dans le sens demandé. Tension aux bornes du moteur gauche : ' + F(s.motor('G')) + ', du droit : ' + F(s.motor('D')) + ' (environ 2 V se perdent dans le L298N).');
        L.push('<strong>Résultat</strong> : roue gauche ' + wheel(simR.wG) + ', roue droite ' + wheel(simR.wD) + '. Sous ≈ 1,8 V, les frottements gagnent et la roue ne démarre pas.');
      }
      if (run.led) L.push('<strong>Lumière</strong> : D4 = ' + F(VG(s, 'E:D4')) + ' → 220 Ω → LED : ' + (s.led ? 'allumée' : '<span class="badtxt">éteinte</span> (LED à l\'envers ou fil manquant)') + '.');
      var z = simR.sens;
      if (simR.okS) L.push('<strong>Capteur</strong> : toutes les 60 ms, D5 envoie 10 µs sur TRIG. L\'ultrason rebondit sur ta main à ' + run.hand + ' cm : aller-retour = ' + run.hand + ' × 58 = ' + (run.hand * 58) + ' µs. Pendant ce temps ECHO vaut ' + F(VG(z, 'H:ECHO')) + ' ; le pont diviseur le ramène à ' + F(VG(z, 'E:D18')) + ' sur D18. L\'ESP32 calcule ' + (run.hand * 58) + ' ÷ 58 = <strong>' + run.hand + ' cm</strong>' + (run.hand < P0.seuil ? ', sous le seuil : l\'avance est interdite.' : ', au-dessus du seuil de ' + P0.seuil + ' cm : la voie est libre.'));
      else L.push('<strong>Capteur</strong> : <span class="badtxt">pas de mesure</span> (capteur non alimenté, TRIG non relié à D5, ou signal trop faible sur D18 : ' + F(z ? VG(z, 'E:D18') : 0) + '). Le programme lit « hors de portée » et ne s\'arrêtera jamais devant un mur !');
      return '<ol class="chain">' + L.map(function (x) { return '<li>' + RA.txt(x) + '</li>'; }).join('') + '</ol>';
    }
    function essaiPanel(note) {
      if (mode !== 'essai') return;
      essEl.innerHTML = '<p class="small">Le robot est sur son support, roues en l\'air, programmé avec robot.ino. Clique sur l\'interrupteur (sur le robot), envoie des commandes comme le ferait le téléphone, et <strong>glisse la main</strong> devant le capteur. Survole une borne pour lire sa tension.</p>' +
        '<p><button type="button" class="btn ' + (run.sw ? 'danger' : '') + '" id="eSw">Interrupteur : ' + (run.sw ? 'ON → éteindre' : 'OFF → allumer') + '</button></p>' +
        '<div class="pad">' + [['F', '▲ Avancer'], ['L', '◀ Gauche'], ['S', '■ Stop'], ['R', 'Droite ▶'], ['B', '▼ Reculer']].map(function (c) { return '<button type="button" class="btn small' + (run.cmd === c[0] && run.sw ? '' : ' ghost') + '" data-c="' + c[0] + '">' + c[1] + '</button>'; }).join('') + '</div>' +
        '<p><button type="button" class="btn small ghost" data-c="W">Lumière (W)</button> <button type="button" class="btn small ghost" data-c="H">Klaxon (H)</button> · Main à <strong>' + run.hand + ' cm</strong> <button type="button" class="btn small ghost" data-hd="-2">−</button><button type="button" class="btn small ghost" data-hd="2">+</button></p>' +
        (note || run.note || '') + '<h3>Ce qui se passe, étape par étape</h3>' + explain() +
        '<p class="small">Les points qui circulent dans les fils montrent où il y a une tension : rouge ≈ 9 V, orange ≈ 5 V, jaune ≈ 3,3 V ou moins (signaux, PWM). Valeurs calculées par le modèle électrique de l\'appli, pas mesurées sur un vrai robot.</p>';
      essEl.querySelector('#eSw').onclick = toggleSw;
      essEl.querySelectorAll('[data-c]').forEach(function (b) { b.onclick = function () { send(b.getAttribute('data-c')); }; });
      essEl.querySelectorAll('[data-hd]').forEach(function (b) { b.onclick = function () { run.hand = Math.max(3, Math.min(25, run.hand + (+b.getAttribute('data-hd')))); sim(); }; });
    }
    function info(k) { // fiche de la pièce cliquée
      var p = P[k];
      infoEl.innerHTML = '<div class="key"><strong>' + RA.esc(DEFS[p.kind].nom) + '</strong> — ' + RA.txt(ROLE[p.kind] || '') + ' <button type="button" class="link" id="infoX">fermer</button></div>';
      infoEl.querySelector('#infoX').onclick = function () { infoEl.innerHTML = ''; };
    }
    function hitHand(R) { // le rayon touche-t-il la main ?
      var lo = [O[0] - 3.5, 0, handZ()], hi = [O[0] + 3.5, 11, handZ() + 1.2], t0 = -1e9, t1 = 1e9;
      for (var i = 0; i < 3; i++) {
        if (Math.abs(R.d[i]) < 1e-9) { if (R.o[i] < lo[i] || R.o[i] > hi[i]) return false; continue; }
        var a = (lo[i] - R.o[i]) / R.d[i], b = (hi[i] - R.o[i]) / R.d[i];
        t0 = Math.max(t0, Math.min(a, b)); t1 = Math.min(t1, Math.max(a, b));
      }
      return t0 <= t1 && t1 > 0;
    }

    /* ---- Rayon souris → monde ---- */
    function ray(e) {
      var r = cv.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * 2 - 1, y = 1 - (e.clientY - r.top) / r.height * 2;
      var a = xf(IVP, [x, y, -1], 1), b = xf(IVP, [x, y, 1], 1);
      return { o: a, d: norm(sub(b, a)) };
    }
    function pick(R) { // pièce la plus proche touchée par le rayon (boîte orientée de chaque pièce)
      var best = null, bt = 1e9;
      Object.keys(P).forEach(function (k) {
        var p = P[k], D = DEFS[p.kind], IM = inv(partM(p)), o = xf(IM, R.o, 1), d = xf(IM, R.d, 0), t0 = -1e9, t1 = 1e9;
        for (var i = 0; i < 3; i++) {
          if (Math.abs(d[i]) < 1e-9) { if (o[i] < D.lo[i] || o[i] > D.hi[i]) return; continue; }
          var a = (D.lo[i] - o[i]) / d[i], b = (D.hi[i] - o[i]) / d[i];
          t0 = Math.max(t0, Math.min(a, b)); t1 = Math.min(t1, Math.max(a, b));
        }
        if (t0 <= t1 && t1 > 0 && t0 < bt) { bt = t0; best = k; }
      });
      return best;
    }
    function onDesk(R) { // point du bureau (y = 0) sous la souris
      if (R.d[1] > -1e-4) return null;
      var t = -R.o[1] / R.d[1];
      return [Math.max(-58, Math.min(58, R.o[0] + R.d[0] * t)), Math.max(-33, Math.min(33, R.o[2] + R.d[2] * t))];
    }

    /* ---- Messages et instructions ---- */
    function say(html, cls) { msgEl.innerHTML = '<p class="' + (cls || 'hint') + '">' + html + '</p>'; }
    function steps() {
      var cur = curStep();
      list.innerHTML = SLOTS.map(function (s) {
        var done = slotFilled(s.id), now = s === cur;
        return '<li class="' + (done ? 'done' : (now ? 'cur' : '')) + '">' + (done ? '✓ ' : '') + RA.txt(s.t) + (now ? '<p class="small">' + RA.txt(s.d) + '</p>' : '') + '</li>';
      }).join('');
      if (!cur) say('<strong>Châssis monté !</strong> Toutes les pièces sont à leur place. En vrai, vérifie maintenant chaque vis à la main : rien ne doit bouger, les roues doivent tourner librement. Passe au câblage : bouton « 2. Câblage » en haut de ce panneau.', 'ok-msg');
    }

    /* ---- Glisser-déposer ---- */
    var drag = null, lastTap = { k: null, t: 0 };
    var SNAP = 5; // rayon d'aimantation, en cm
    function dist(p, s) { return Math.hypot(p.x - (O[0] + s.p[0]), p.z - (O[2] + s.p[2])); }
    function nearestSlot(k) { // emplacement libre de la bonne sorte, assez proche pour s'aimanter
      var p = P[k], best = null, bd = SNAP;
      SLOTS.forEach(function (s) { if (s.kind === p.kind && slotOpen(s) && dist(p, s) < bd) { bd = dist(p, s); best = s; } });
      return best;
    }
    function slotName(sid) { var s = SLOTS.filter(function (x) { return x.id === sid; })[0]; return DEFS[s.kind].nom; }
    /* Pourquoi la pièce ne se met pas là où on l'a lâchée ? Renvoie un message, ou null si elle est simplement posée sur le bureau. */
    function whyNot(k) {
      var p = P[k], nom = DEFS[p.kind].nom, mine = null, md = SNAP, other = null, od = 3.5;
      SLOTS.forEach(function (s) {
        var d = dist(p, s);
        if (s.kind === p.kind) { if (d < md) { md = d; mine = s; } } else if (d < od) { od = d; other = s; }
      });
      if (mine && slotFilled(mine.id)) return 'Cette place est déjà prise par une autre pièce « ' + nom + ' ».';
      if (mine && !mine.needs.every(slotFilled)) {
        var miss = mine.needs.filter(function (n) { return !slotFilled(n); })[0];
        return 'Trop tôt : pose d\'abord « ' + slotName(miss) + ' ». « ' + nom + ' » se fixe dessus.';
      }
      if (mine) return mine.bad || 'Mauvaise orientation : tourne la pièce (touche R pendant que tu la tiens, ou double-clic).';
      var where = SLOTS.filter(function (s) { return s.kind === p.kind && slotOpen(s); })[0];
      var later = SLOTS.filter(function (s) { return s.kind === p.kind && !slotFilled(s.id); })[0];
      if (other) return 'Ce n\'est pas la bonne place : ici va « ' + DEFS[other.kind].nom + ' ».' + (later ? ' Pour « ' + nom + ' » : ' + later.t.replace(/\{\{([^}|]+)(?:\|([^}]+))?\}\}/g, function (m, a, b) { return b || a; }) +
        (slotOpen(later) ? '' : ' Mais pose d\'abord « ' + slotName(later.needs.filter(function (n) { return !slotFilled(n); })[0]) + ' ».') : '');
      var onMat = Math.abs(p.x - O[0]) < 15 && Math.abs(p.z - O[2]) < 11;
      if (onMat) return where ? 'Pas d\'emplacement pour « ' + nom + ' » à cet endroit. Vise la silhouette ' + (where === curStep() ? 'bleue' : 'qui devient verte quand tu approches') + '.' : 'Plus aucune place libre pour « ' + nom + ' » : toutes ses places sont prises.';
      return null;
    }
    function dependents(k) { // pièces posées qui reposent sur celle-ci
      var sid = P[k].slot;
      return Object.keys(P).filter(function (j) { var s = P[j].slot && SLOTS.filter(function (x) { return x.id === P[j].slot; })[0]; return s && s.needs.indexOf(sid) >= 0; });
    }
    function rotate(k) {
      var p = P[k];
      p.yaw = (p.yaw + 90) % 360;
      if (k !== held) p.y = stackTop(k, p.x, p.z);
      RA.save(); redraw();
    }
    function save() { st.cam = cam; RA.save(); }

    cv.addEventListener('pointerdown', function (e) {
      e.preventDefault();
      cv.setPointerCapture(e.pointerId);
      var R = ray(e), k = mode !== 'fil' ? pick(R) : null;
      drag = { x: e.clientX, y: e.clientY, k: null, moved: false, th: cam.th, ph: cam.ph };
      if (mode === 'essai') { if (hitHand(R)) drag.hand = true; else drag.k = k; drag.noLift = true; return; }
      if (mode === 'fil') { var t = termAt(e); if (t) { drag.wire = t; drag.end = tpos(t); } return; }
      if (k) {
        var deps = P[k].slot ? dependents(k) : [];
        var fils = P[k].slot ? wiresOn(P[k].slot) : [];
        if (fils.length) { say('Débranche d\'abord les ' + fils.length + ' fil(s) reliés à « ' + RA.esc(DEFS[P[k].kind].nom) + ' » (mode Câblage).', 'bad-msg'); drag.blocked = true; return; }
        if (deps.length) { say('Impossible de retirer « ' + RA.esc(DEFS[P[k].kind].nom) + ' » : « ' + RA.esc(DEFS[P[deps[0]].kind].nom) + ' » est fixé dessus. Retire d\'abord ce qui est au-dessus.', 'bad-msg'); drag.k = null; drag.blocked = true; return; }
        drag.k = k;
      }
    });
    cv.addEventListener('pointermove', function (e) {
      var R = ray(e);
      if (mode === 'fil') {
        var ht = termAt(e);
        if (ht !== hoverT) { hoverT = ht; redraw(); }
        tip.hidden = !ht; if (ht) { tip.textContent = lab(ht); tip.style.left = (e.offsetX + 14) + 'px'; tip.style.top = (e.offsetY + 10) + 'px'; }
        if (drag && drag.wire) { // le fil suit le pointeur, à la hauteur de la borne de départ
          var s0 = drag.end && tpos(drag.wire); if (s0 && Math.abs(R.d[1]) > 1e-4) { var tt = (s0[1] - R.o[1]) / R.d[1]; drag.end = [R.o[0] + R.d[0] * tt, s0[1], R.o[2] + R.d[2] * tt]; }
          redraw(); return;
        }
        if (!drag) return;
      }
      if (mode === 'essai') {
        if (drag && drag.hand) { // la main glisse vers le capteur ou s'en éloigne
          if (Math.abs(R.d[1]) > 1e-4) { var th2 = (4.5 - R.o[1]) / R.d[1], zz = R.o[2] + R.d[2] * th2, nh = Math.max(3, Math.min(25, Math.round(zz - sensorZ()))); if (nh !== run.hand) { run.hand = nh; sim(); } }
          return;
        }
        if (!drag) {
          var et = termAt(e), hh = hitHand(R);
          k_hand = hh ? 'hover' : null;
          tip.hidden = !(et || hh);
          if (et) tip.textContent = lab(et) + (simR.s ? ' : ' + RA.fmtV(VG(simR.s, et)) : ' : 0,00 V (hors tension)');
          else if (hh) tip.textContent = 'Ta main : glisse-la vers le capteur';
          tip.style.left = (e.offsetX + 14) + 'px'; tip.style.top = (e.offsetY + 10) + 'px';
          return;
        }
      }
      if (!drag) { var h = pick(R); if (h !== hover) { hover = h; redraw(); } tip.hidden = !h; if (h) { tip.textContent = DEFS[P[h].kind].nom; tip.style.left = (e.offsetX + 14) + 'px'; tip.style.top = (e.offsetY + 10) + 'px'; } return; }
      var dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (!drag.moved && Math.abs(dx) + Math.abs(dy) < 5) return;
      if (!drag.moved && drag.k && !drag.noLift) { // on soulève la pièce
        held = drag.k;
        if (P[held].slot) { RA.log('Atelier 3D : « ' + DEFS[P[held].kind].nom + ' » démonté.'); P[held].slot = null; }
        tip.hidden = true;
      }
      drag.moved = true;
      if (held) {
        var pt = onDesk(R);
        if (pt) {
          var p = P[held]; p.x = pt[0]; p.z = pt[1]; p.y = stackTop(held, p.x, p.z) + 2.5;
          near = nearestSlot(held); nearBad = !!near && near.yaws.indexOf(p.yaw) < 0;
          if (near && !nearBad) { p.x = O[0] + near.p[0]; p.z = O[2] + near.p[2]; p.y = near.p[1] + 1.2; } // aimant : la pièce se cale au-dessus de sa place
          tip.hidden = !nearBad; if (nearBad) { tip.textContent = 'Tourne-la : touche R'; tip.style.left = (e.offsetX + 14) + 'px'; tip.style.top = (e.offsetY + 10) + 'px'; }
        }
      } else if (!drag.blocked) {
        cam.th = drag.th - dx * 0.4; cam.ph = Math.max(5, Math.min(88, drag.ph + dy * 0.3));
      }
      redraw();
    });
    function release(e) {
      if (!drag) return;
      var d = drag; drag = null;
      if (d.wire) { if (hoverT && hoverT !== d.wire) addWire(d.wire, hoverT); redraw(); return; }
      if (d.hand) { RA.log('Atelier 3D : main placée à ' + run.hand + ' cm du capteur.'); return; }
      if (mode === 'essai' && !d.moved && d.k) { if (P[d.k].kind === 'inter') toggleSw(); else info(d.k); redraw(); return; }
      if (held) {
        var p = P[held], s = nearestSlot(held), nom = DEFS[p.kind].nom;
        if (s && s.yaws.indexOf(p.yaw) >= 0) {
          var from = [p.x, p.y, p.z];
          p.x = O[0] + s.p[0]; p.y = s.p[1]; p.z = O[2] + s.p[2]; p.slot = s.id;
          anim = { k: held, t0: performance.now(), off: [from[0] - p.x, from[1] - p.y, from[2] - p.z] };
          RA.beep(1400, 50);
          RA.log('Atelier 3D : « ' + nom + ' » fixé (' + s.id + ').', 'ok');
          say('✓ « ' + RA.esc(nom) + ' » est bien en place.', 'ok-msg');
        } else {
          var why = whyNot(held);
          p.y = stackTop(held, p.x, p.z);
          if (why) { RA.beep(220, 160); RA.log('Atelier 3D : erreur de pose — ' + why, 'warn'); say('✗ ' + RA.txt(why), 'bad-msg'); }
          else msgEl.innerHTML = '';
        }
        held = null; near = null; nearBad = false; tip.hidden = true; steps(); RA.save();
      } else if (!d.moved && d.k) { // simple tap : fiche de la pièce ; double tap = rotation
        var now = Date.now();
        info(d.k);
        if (lastTap.k === d.k && now - lastTap.t < 400) {
          if (P[d.k].slot) say('Démonte d\'abord la pièce (glisse-la hors de sa place) pour la tourner.', 'hint');
          else rotate(d.k);
          lastTap = { k: null, t: 0 };
        } else lastTap = { k: d.k, t: now };
      } else save();
      redraw();
    }
    cv.addEventListener('pointerup', release);
    cv.addEventListener('pointercancel', release);
    cv.addEventListener('pointerleave', function () { if (hover && !drag) { hover = null; tip.hidden = true; redraw(); } });
    cv.addEventListener('wheel', function (e) { e.preventDefault(); cam.d = Math.max(20, Math.min(160, cam.d * (e.deltaY > 0 ? 1.1 : 0.9))); save(); redraw(); }, { passive: false });
    function onKey(e) {
      if (!cv.isConnected) { window.removeEventListener('keydown', onKey); window.removeEventListener('resize', redraw); return; }
      if ((e.key === 'r' || e.key === 'R') && held) { e.preventDefault(); rotate(held); near = nearestSlot(held); nearBad = !!near && near.yaws.indexOf(P[held].yaw) < 0; tip.hidden = !nearBad; redraw(); }
    }
    window.addEventListener('keydown', onKey);
    window.addEventListener('resize', redraw);
    app.querySelectorAll('[data-v]').forEach(function (b) { b.onclick = function () { var v = VIEWS[b.getAttribute('data-v')]; cam = { th: v.th, ph: v.ph, d: v.d, t: v.t.slice() }; save(); redraw(); }; });
    app.querySelectorAll('[data-z]').forEach(function (b) { b.onclick = function () { cam.d = Math.max(20, Math.min(160, cam.d * (b.getAttribute('data-z') === '1' ? 1.2 : 0.83))); save(); redraw(); }; });
    document.getElementById('a3dReset').onclick = function () {
      if (!window.confirm('Remettre toutes les pièces en vrac sur le bureau ?')) return;
      st.parts = P = freshParts(); st.wires = []; st.next = 1; st.jumpers = { ENA: true, ENB: true, V5: true };
      RA.log('Atelier 3D : toutes les pièces remises sur le bureau, fils retirés.'); RA.save();
      setMode('montage'); msgEl.innerHTML = '';
    };
    app.querySelectorAll('[data-mode]').forEach(function (b) { b.onclick = function () { setMode(b.getAttribute('data-mode')); }; });
    steps();
    redraw();
    // accès pour les tests automatiques : position à l'écran d'un point du monde
    RA.atelier3dView = { parts: P, O: O, st: st, term: function (t) { var q = tpos(t); return q && RA.atelier3dView.project(q[0], q[1], q[2]); }, project: function (x, y, z) { camera(); var v = xf(VP, [x, y, z], 1), r = cv.getBoundingClientRect(); return [r.left + (v[0] + 1) / 2 * r.width, r.top + (1 - v[1]) / 2 * r.height]; } };
  }

  RA.atelier3d = open;
  RA.atelier3dData = { DEFS: DEFS, SLOTS: SLOTS, START: START, TPOS: TPOS }; // pour les tests
})();

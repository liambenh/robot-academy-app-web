/* Robot Academy — core.js
   État, sauvegarde (localStorage), navigation, journal d'atelier, budget,
   pannes aléatoires, glossaire, moteur de quiz, écran de surchauffe.
   JavaScript ES2017 maximum : pas de ?. ni ??, pas de spread d'objet { ...x }. */
var RA = (function () {
  'use strict';

  /* ======================= DONNÉES PARTAGÉES ======================= */

  var KEY = 'robotAcademy.v1';

  var PHASES = [
    { t: 'Sécurité et atelier', d: 'Poste de travail, risques des piles, électricité statique, réflexes en cas de fumée.' },
    { t: 'Matériel', d: 'Chaque pièce en détail, code couleur des résistances, fiche technique, liste d\'achat.' },
    { t: 'Outils et mesures', d: 'Le multimètre : tension, continuité, résistance, sur le circuit simulé.' },
    { t: 'Assemblage mécanique', d: 'Châssis, moteurs, roues, fixation et répartition du poids.' },
    { t: 'Câblage', d: 'Puissance, logique puis capteurs ; contrôle au multimètre ; mise sous tension progressive.' },
    { t: 'Installation logicielle', d: 'Arduino IDE, carte ESP32, port série, téléversement et ses erreurs.' },
    { t: 'Comprendre le code', d: 'robot.ino bloc par bloc, réglage du seuil de distance et de la vitesse.' },
    { t: 'Tests et calibration', d: 'Roues en l\'air, moniteur série, moteurs un par un, équilibrage, terrain d\'essai.' },
    { t: 'Bluetooth et examen final', d: 'Appairage avec l\'iPhone via Bluefy, dépannage, examen chronométré sans aide.' }
  ];

  var HELP = [
    { t: 'Guidé', d: 'Explications détaillées visibles, correction expliquée après chaque réponse, indices affichés d\'office.' },
    { t: 'Indices à la demande', d: 'Les explications et indices sont repliés : tu les ouvres seulement si tu bloques. Chaque indice est noté au journal.' },
    { t: 'Sans aide', d: 'Aucune explication, aucun indice, correction seulement à la fin. C\'est le niveau de l\'examen final.' }
  ];

  /* Pièces du robot. Prix indicatifs en euros (boutiques en ligne grand public, variables selon le vendeur). */
  var PARTS = {
    esp32:    { nom: 'Carte ESP32 DevKit', prix: 9.00 },
    l298n:    { nom: 'Module driver moteurs L298N', prix: 4.50 },
    chassis:  { nom: 'Kit châssis 2 roues (2 moteurs TT, 2 roues, roue folle, visserie)', prix: 13.00 },
    hcsr04:   { nom: 'Capteur à ultrasons HC-SR04', prix: 2.50 },
    led:      { nom: 'LED 5 mm', prix: 0.10 },
    r220:     { nom: 'Résistance 220 Ω', prix: 0.05 },
    buzzer:   { nom: 'Buzzer actif', prix: 1.00 },
    r1k:      { nom: 'Résistance 1 kΩ', prix: 0.05 },
    r2k:      { nom: 'Résistance 2 kΩ', prix: 0.05 },
    coupleur: { nom: 'Coupleur 6 piles AA', prix: 2.50 },
    piles:    { nom: 'Lot de 6 piles AA alcalines', prix: 5.00 },
    inter:    { nom: 'Interrupteur à bascule', prix: 1.00 },
    dupont:   { nom: 'Lot de fils Dupont (M-M, M-F, F-F)', prix: 4.00 },
    usb:      { nom: 'Câble USB de données', prix: 4.00 }
  };

  /* Liaisons du robot réel (ne pas modifier). a et b sont des bornes (voir TERMS plus bas).
     Résistances et cosses de moteur peuvent être branchées dans un sens ou dans l'autre. */
  var WIRES = [
    { id: 'BAT+',    bloc: 'puissance', a: 'P6', b: 'SW1' },
    { id: 'SW',      bloc: 'puissance', a: 'SW2', b: 'L:12V' },
    { id: 'BAT-',    bloc: 'puissance', a: 'P0', b: 'L:GND' },
    { id: 'MG1',     bloc: 'puissance', a: 'L:OUT1', b: 'MG:1' },
    { id: 'MG2',     bloc: 'puissance', a: 'L:OUT2', b: 'MG:2' },
    { id: 'MD1',     bloc: 'puissance', a: 'L:OUT3', b: 'MD:1' },
    { id: 'MD2',     bloc: 'puissance', a: 'L:OUT4', b: 'MD:2' },
    { id: '5V-VIN',  bloc: 'logique', a: 'L:5V', b: 'E:VIN' },
    { id: 'GND-ESP', bloc: 'logique', a: 'L:GND', b: 'E:GND' },
    { id: 'IN1',     bloc: 'logique', a: 'L:IN1', b: 'E:D26' },
    { id: 'IN2',     bloc: 'logique', a: 'L:IN2', b: 'E:D27' },
    { id: 'IN3',     bloc: 'logique', a: 'L:IN3', b: 'E:D14' },
    { id: 'IN4',     bloc: 'logique', a: 'L:IN4', b: 'E:D25' },
    { id: 'ENA',     bloc: 'logique', a: 'L:ENA', b: 'E:D32' },
    { id: 'ENB',     bloc: 'logique', a: 'L:ENB', b: 'E:D33' },
    { id: '5V-HC',   bloc: 'capteurs', a: 'L:5V', b: 'H:VCC' },
    { id: 'GND-HC',  bloc: 'capteurs', a: 'L:GND', b: 'H:GND' },
    { id: 'TRIG',    bloc: 'capteurs', a: 'H:TRIG', b: 'E:D5' },
    { id: 'ECHO',    bloc: 'capteurs', a: 'H:ECHO', b: 'R1:1' },
    { id: 'DIV',     bloc: 'capteurs', a: 'R1:2', b: 'E:D18' },
    { id: 'R2K',     bloc: 'capteurs', a: 'R2:1', b: 'R1:2' },
    { id: 'R2G',     bloc: 'capteurs', a: 'R2:2', b: 'L:GND' },
    { id: 'LED',     bloc: 'capteurs', a: 'E:D4', b: 'R3:1' },
    { id: 'LEDR',    bloc: 'capteurs', a: 'R3:2', b: 'D:A' },
    { id: 'LED-',    bloc: 'capteurs', a: 'D:K', b: 'E:GND2' },
    { id: 'BUZ',     bloc: 'capteurs', a: 'E:D23', b: 'B:+' },
    { id: 'BUZ-',    bloc: 'capteurs', a: 'B:-', b: 'L:GND' }
  ];

  /* Brochage de l'ESP32 DevKit V1 à 30 broches, vu de dessus, antenne en haut, USB en bas.
     [à vérifier] : l'ordre varie selon les fabricants ; la sérigraphie de TA carte fait foi. */
  var ESP32_PINS = {
    gauche: ['EN', 'VP', 'VN', 'D34', 'D35', 'D32', 'D33', 'D25', 'D26', 'D27', 'D14', 'D12', 'D13', 'GND', 'VIN'],
    droite: ['D23', 'D22', 'TX0', 'RX0', 'D21', 'D19', 'D18', 'D5', 'TX2', 'RX2', 'D4', 'D2', 'D15', 'GND', '3V3']
  };

  /* Types de pannes tirées à chaque nouvelle partie. Les paramètres restent cachés au joueur :
     il doit les trouver par des mesures et des tests dans les phases concernées. */
  var FAULT_TYPES = [
    { type: 'fil_coupe', pick: function () { return { dupont: 1 + Math.floor(Math.random() * 27) }; } }, // n-ième fil Dupont posé : coupé à l'intérieur de sa gaine
    { type: 'soudure_froide', pick: function () { return { moteur: rnd(['G', 'D']) }; } },
    { type: 'moteur_inverse', pick: function () { return { moteur: rnd(['G', 'D']) }; } },
    { type: 'pile_faible', pick: function () { return { pile: 1 + Math.floor(Math.random() * 6), tension: Math.round((0.75 + Math.random() * 0.35) * 100) / 100 }; } },
    { type: 'mauvais_port', pick: function () { return { variante: rnd(['port', 'cable']) }; } }
  ];

  var GLOSSARY = {
    'TT': 'Moteur « TT » : petit moteur jaune à courant continu avec réducteur en plastique, très courant dans les kits robot. Prévu pour environ 3 à 6 V [à vérifier sur la fiche du vendeur].',
    'pont diviseur': 'Deux résistances en série qui « partagent » une tension. Ici 1 kΩ + 2 kΩ transforment le 5 V du capteur en environ 3,3 V acceptable par l\'ESP32.',
    'terre': 'Liaison avec le sol par le fil vert-jaune de l\'installation électrique. Un radiateur en fonte ou un robinet métallique est souvent relié à la terre [à vérifier chez toi].',
    'bracelet antistatique': 'Bracelet relié par un fil (avec une résistance de sécurité intégrée, souvent 1 MΩ) à la terre. Il évacue doucement l\'électricité statique du corps.',
    'tension': 'Différence de « pression électrique » entre deux points, en volts (V). C\'est elle qui pousse les électrons dans un circuit. Une pile AA neuve : environ 1,5 V.',
    'courant': 'Quantité d\'électricité qui circule dans un fil, en ampères (A) ou milliampères (mA, 1 A = 1 000 mA). Trop de courant fait chauffer fils et composants.',
    'court-circuit': 'Liaison directe, sans rien pour limiter le courant, entre le + et le − d\'une source. Le courant devient très fort : fils et pile chauffent, parfois jusqu\'à fondre ou prendre feu.',
    'polarité': 'Le sens + / − d\'un composant ou d\'une alimentation. Beaucoup de composants sont détruits si on les branche à l\'envers.',
    'TBTS': 'Très Basse Tension de Sécurité : en dessous de 50 V alternatif ou 120 V continu, la tension n\'est pas dangereuse pour le cœur dans des conditions normales.',
    'électrolyte': 'Produit chimique à l\'intérieur d\'une pile. Dans une pile alcaline c\'est de l\'hydroxyde de potassium : corrosif pour la peau et les yeux.',
    'ESD': 'Décharge électrostatique (Electro-Static Discharge) : la petite étincelle qu\'on ressent en touchant une poignée après avoir marché sur de la moquette. Elle peut détruire une puce électronique sans qu\'on la sente.',
    'GPIO': 'General Purpose Input/Output : broche de la carte ESP32 que le programme peut utiliser en entrée (lire) ou en sortie (commander). Sur l\'ESP32 elles fonctionnent en 3,3 V.',
    'régulateur': 'Petit composant qui transforme une tension plus haute (par ex. 9 V) en une tension fixe plus basse (par ex. 5 V). Il dissipe la différence sous forme de chaleur.',
    'multimètre': 'Appareil de mesure qui sert de voltmètre (tension), d\'ohmmètre (résistance) et de testeur de continuité (est-ce que le courant passe ?).',
    'continuité': 'Le fait que deux points soient reliés électriquement. Le multimètre en mode continuité bipe si le courant peut passer.',
    'flux': 'Produit contenu dans le fil à souder qui nettoie les métaux pendant la soudure. Sa fumée irrite les voies respiratoires.',
    'soudure froide': 'Soudure ratée, terne et granuleuse, qui tient mal : le contact passe parfois, parfois non. Panne très fréquente et sournoise.',
    'NiMH': 'Pile rechargeable nickel-métal hydrure. Elle fournit environ 1,2 V au lieu de 1,5 V pour une alcaline.',
    'série': 'Montage bout à bout (le + de l\'une sur le − de la suivante). Les tensions s\'additionnent : 6 piles de 1,5 V en série donnent 9 V.',
    'ESP32': 'Microcontrôleur (petit ordinateur sur une puce) avec Wi-Fi et Bluetooth intégrés. Il fonctionne en 3,3 V. C\'est le « cerveau » du robot.',
    'L298N': 'Circuit « pont en H » double qui laisse passer le courant des piles vers les moteurs, dans un sens ou dans l\'autre, sur ordre de l\'ESP32. Le module L298N contient aussi un régulateur 5 V.',
    'résistance': 'Composant qui freine le courant. Sa valeur se mesure en ohms (Ω). 1 kΩ = 1 000 Ω.',
    'PWM': 'Modulation de largeur d\'impulsion : on allume et éteint très vite un signal (des milliers de fois par seconde). Plus il reste allumé longtemps à chaque cycle, plus le moteur reçoit d\'énergie en moyenne, donc plus il tourne vite.',
    'pont en H': 'Montage de 4 interrupteurs électroniques autour d\'un moteur, disposés comme la lettre H. En fermant deux interrupteurs en diagonale, le courant traverse le moteur dans un sens ; avec l\'autre diagonale, dans l\'autre sens.',
    'cavalier': 'Petit capuchon en plastique avec un contact métallique, qui relie deux broches voisines. On l\'enlève ou on le met pour changer un réglage de la carte (en anglais : jumper).',
    'sérigraphie': 'Les inscriptions blanches imprimées sur la carte électronique (noms des broches, repères). C\'est la référence à lire avant de brancher un fil.',
    'anode': 'Patte + d\'une LED (la plus longue). Le courant entre par l\'anode.',
    'cathode': 'Patte − d\'une LED (la plus courte, côté du méplat sur le bord du boîtier). Le courant sort par la cathode.',
    'tolérance': 'Écart possible entre la valeur marquée d\'un composant et sa valeur réelle. Une résistance de 1 kΩ à 5 % mesure entre 950 et 1 050 Ω.',
    'fiche technique': 'Document du fabricant (en anglais : datasheet) qui donne les valeurs maximales, les tensions, le brochage et le fonctionnement d\'un composant.',
    'BLE': 'Bluetooth Low Energy : version économe du Bluetooth. C\'est celle que l\'iPhone autorise pour parler à des montages comme ce robot via une app comme Bluefy.',
    'broche de démarrage': 'Broche dont l\'état est lu par l\'ESP32 au moment où il démarre pour choisir un mode de fonctionnement (en anglais : strapping pin). Sur l\'ESP32 : GPIO 0, 2, 5, 12 et 15.',
    'chute de tension': 'Partie de la tension « perdue » dans un composant traversé par le courant. Elle se transforme en chaleur.'
  };

  /* ======================= OUTILS ======================= */

  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function rnd(a) { return a[Math.floor(Math.random() * a.length)]; }
  function shuffle(a) {
    a = a.slice();
    for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }
  function eur(x) { return x.toFixed(2).replace('.', ',') + ' €'; }
  function pad(n) { return n < 10 ? '0' + n : '' + n; }
  function stamp() {
    var d = new Date();
    return pad(d.getDate()) + '/' + pad(d.getMonth() + 1) + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes()) + ':' + pad(d.getSeconds());
  }

  /* Texte enrichi : {{clé}} ou {{clé|texte affiché}} devient un terme cliquable du glossaire. */
  function txt(s, plain) {
    return String(s).replace(/\{\{([^}|]+)(?:\|([^}]+))?\}\}/g, function (m, k, label) {
      label = label || k;
      if (plain || !GLOSSARY[k]) return label;
      return '<button type="button" class="term" data-k="' + esc(k) + '">' + label + '</button>';
    });
  }

  /* ======================= ÉTAT ET SAUVEGARDE ======================= */

  var storageOK = true;
  var loadError = false;
  var S = null;

  function drawFaults() {
    return shuffle(FAULT_TYPES).slice(0, 3).map(function (t, i) {
      var f = t.pick(); f.type = t.type; f.id = 'F' + (i + 1); return f;
    });
  }

  function fresh() {
    return {
      v: 1, created: Date.now(),
      done: {},        // phases validées : { "0": horodatage }
      steps: {},       // étapes terminées : { "0": { idEtape: true } }
      help: {},        // niveau d'aide choisi par phase
      pdata: {},       // données propres à chaque phase
      owned: false,    // kit acheté (phase 1)
      budget: { kit: 0, repl: 0 },
      broken: {},      // pièces hors service
      faults: drawFaults(),
      found: {},       // pannes diagnostiquées
      circuit: freshCircuit(),
      params: { seuil: 20, vitesse: 200, trimG: 0, trimD: 0 },
      mech: null,
      exam: null,
      journal: [],
      view: { screen: 'home' }
    };
  }

  function load() {
    var raw = null;
    try { raw = localStorage.getItem(KEY); } catch (e) { storageOK = false; return null; }
    if (!raw) return null;
    try {
      var o = JSON.parse(raw);
      if (o && o.v === 1) {
        // sauvegardes antérieures aux phases 2 à 8
        if (!o.circuit) o.circuit = freshCircuit();
        if (!o.params) o.params = { seuil: 20, vitesse: 200, trimG: 0, trimD: 0 };
        o.faults.forEach(function (f) { if (f.type === 'fil_coupe' && !f.dupont) f.dupont = 1 + Math.floor(Math.random() * 27); });
        return o;
      }
    } catch (e) { /* sauvegarde illisible */ }
    loadError = true;
    return null;
  }

  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { storageOK = false; showNoSave(); }
  }

  function showNoSave() { var b = $('noSave'); if (b) b.hidden = storageOK; }

  /* ======================= JOURNAL ======================= */

  function log(msg, kind) {
    S.journal.push({ t: stamp(), m: msg, k: kind || 'info' });
    if (S.journal.length > 600) S.journal.splice(0, S.journal.length - 600);
    save();
    if (!$('journal').hidden) renderJournal();
  }

  function renderJournal() {
    var list = $('journalList'), html = '';
    for (var i = S.journal.length - 1; i >= 0; i--) {
      var e = S.journal[i];
      html += '<li class="j-' + e.k + '"><time>' + e.t + '</time> ' + esc(e.m) + '</li>';
    }
    list.innerHTML = html || '<li>Aucune entrée pour l\'instant.</li>';
  }

  /* ======================= BUDGET ET PIÈCES ======================= */

  function renderHeader() {
    var total = S.budget.kit + S.budget.repl;
    $('budget').textContent = 'Budget : ' + eur(total) + (S.budget.repl ? ' (dont ' + eur(S.budget.repl) + ' de remplacements)' : '');
    var hs = Object.keys(S.broken).filter(function (k) { return S.broken[k]; });
    var chip = $('hsChip');
    chip.hidden = !hs.length;
    chip.textContent = hs.length + ' pièce' + (hs.length > 1 ? 's' : '') + ' hors service';
  }

  function isBroken(k) { return !!S.broken[k]; }

  /* Erreur dangereuse irréversible : pas d'annulation possible. */
  function burn(partKey, cause, details) {
    var p = PARTS[partKey];
    S.broken[partKey] = true;
    S.budget.repl = Math.round((S.budget.repl + p.prix) * 100) / 100;
    log('SURCHAUFFE — ' + cause + ' → ' + p.nom + ' hors service. Remplacement : ' + eur(p.prix) + '.', 'danger');
    renderHeader();
    var ov = $('overlay');
    ov.className = 'overlay burn';
    ov.innerHTML = '<div class="burn-box" role="alertdialog" aria-labelledby="burnT">' +
      '<p class="burn-tag">SURCHAUFFE</p>' +
      '<h2 id="burnT">' + esc(cause) + '</h2>' +
      '<p>' + txt(details) + '</p>' +
      '<p class="burn-part"><strong>' + esc(p.nom) + '</strong> : hors service.<br>Coût de remplacement ajouté au budget : <strong>' + eur(p.prix) + '</strong>.</p>' +
      '<p>Aucun retour en arrière possible : comme en vrai, la pièce est détruite. Coupe l\'alimentation, laisse refroidir, puis monte une pièce neuve depuis l\'accueil (« État des pièces »).</p>' +
      '<button type="button" class="btn danger" id="burnOk">J\'ai coupé l\'alimentation — constater les dégâts</button></div>';
    ov.hidden = false;
    $('burnOk').focus();
    $('burnOk').onclick = function () { ov.hidden = true; ov.innerHTML = ''; };
  }

  function remount(k) {
    S.broken[k] = false;
    var before = S.circuit.wires.length;
    S.circuit.wires = S.circuit.wires.filter(function (w) { return TERMS[w.a].part !== k && TERMS[w.b].part !== k; });
    log('Pièce neuve montée : ' + PARTS[k].nom + '.' + (before !== S.circuit.wires.length ? ' Ses fils ont été débranchés : il faut la recâbler.' : ''), 'ok');
    renderHeader();
  }

  /* ======================= MODÈLE ÉLECTRIQUE ======================= */
  /* Un seul modèle pour le multimètre (phase 2), le câblage (4), les tests (7) et l'examen (8).
     Un « monde » W = { c: circuit, faults, found, broken }. Calcul par analyse nodale :
     chaque source a une petite résistance interne, donc pas de cas impossible à résoudre.
     shortcut: modèle continu moyen (PWM = tension moyenne, moteurs = résistances), suffisant pour un multimètre et des tests de banc. */

  var TERMS = {};
  function comp(part, list) { list.forEach(function (t) { TERMS[t[0]] = { label: t[1], part: part }; }); }
  comp('coupleur', [['P0', 'Coupleur : fil noir (−)'], ['P1', 'Coupleur : contact entre piles 1 et 2'], ['P2', 'Coupleur : contact entre piles 2 et 3'],
    ['P3', 'Coupleur : contact entre piles 3 et 4'], ['P4', 'Coupleur : contact entre piles 4 et 5'], ['P5', 'Coupleur : contact entre piles 5 et 6'], ['P6', 'Coupleur : fil rouge (+)']]);
  comp('inter', [['SW1', 'Interrupteur : borne 1'], ['SW2', 'Interrupteur : borne 2']]);
  comp('l298n', [['L:12V', 'L298N : borne 12V'], ['L:GND', 'L298N : borne GND'], ['L:5V', 'L298N : borne 5V'],
    ['L:OUT1', 'L298N : OUT1'], ['L:OUT2', 'L298N : OUT2'], ['L:OUT3', 'L298N : OUT3'], ['L:OUT4', 'L298N : OUT4'],
    ['L:ENA', 'L298N : ENA'], ['L:IN1', 'L298N : IN1'], ['L:IN2', 'L298N : IN2'], ['L:IN3', 'L298N : IN3'], ['L:IN4', 'L298N : IN4'], ['L:ENB', 'L298N : ENB']]);
  ESP32_PINS.gauche.forEach(function (p) { comp('esp32', [['E:' + p, 'ESP32 : ' + p + (p === 'GND' ? ' (côté gauche)' : '')]]); });
  ESP32_PINS.droite.forEach(function (p) { comp('esp32', [[p === 'GND' ? 'E:GND2' : 'E:' + p, 'ESP32 : ' + p + (p === 'GND' ? ' (côté droit)' : '')]]); });
  comp('hcsr04', [['H:VCC', 'HC-SR04 : VCC'], ['H:TRIG', 'HC-SR04 : Trig'], ['H:ECHO', 'HC-SR04 : Echo'], ['H:GND', 'HC-SR04 : Gnd']]);
  comp('r1k', [['R1:1', 'Résistance 1 kΩ : patte 1'], ['R1:2', 'Résistance 1 kΩ : patte 2']]);
  comp('r2k', [['R2:1', 'Résistance 2 kΩ : patte 1'], ['R2:2', 'Résistance 2 kΩ : patte 2']]);
  comp('r220', [['R3:1', 'Résistance 220 Ω : patte 1'], ['R3:2', 'Résistance 220 Ω : patte 2']]);
  comp('led', [['D:A', 'LED : anode (patte longue, +)'], ['D:K', 'LED : cathode (patte courte, −)']]);
  comp('buzzer', [['B:+', 'Buzzer : patte +'], ['B:-', 'Buzzer : patte −']]);
  comp('chassis', [['MG:1', 'Moteur gauche : cosse 1'], ['MG:2', 'Moteur gauche : cosse 2'], ['MD:1', 'Moteur droit : cosse 1'], ['MD:2', 'Moteur droit : cosse 2']]);

  function between(a, b) { return a + Math.random() * (b - a); }

  function freshCircuit() {
    return {
      wires: [], next: 1, sw: false, usb: false, fw: null,
      jumpers: { ENA: true, ENB: true, V5: true },
      tol: { R1: 1000 * between(0.985, 1.015), R2: 2000 * between(0.985, 1.015), R3: 220 * between(0.985, 1.015) },
      rm: { G: between(5.5, 7.5), D: between(5.5, 7.5) },        // résistance de bobinage simulée [à vérifier sur tes moteurs]
      vstart: { G: between(1.6, 2.3), D: between(1.6, 2.3) },    // tension sous laquelle le moteur ne démarre pas (frottements)
      gain: { G: between(0.93, 1), D: between(0.93, 1) },        // deux moteurs ne sont jamais identiques
      cellV: [0, 0, 0, 0, 0, 0].map(function () { return Math.round(between(1.57, 1.63) * 1000) / 1000; }),
      chip: Math.random() < 0.5 ? 'CP2102' : 'CH340',
      needBoot: Math.random() < 0.5
    };
  }

  function mainWorld() { return { c: S.circuit, faults: S.faults, found: S.found, broken: S.broken }; }

  function activeFault(W, type) {
    for (var i = 0; i < W.faults.length; i++) { var f = W.faults[i]; if (f.type === type && !W.found[f.id]) return f; }
    return null;
  }

  function UF() {
    var p = {};
    function f(x) { if (p[x] === undefined) p[x] = x; while (p[x] !== x) { p[x] = p[p[x]]; x = p[x]; } return x; }
    return { find: f, union: function (a, b) { a = f(a); b = f(b); if (a !== b) p[a] = b; } };
  }

  /* Liaisons sans résistance : fils posés (sauf le fil Dupont défectueux), GND internes, interrupteur, cavaliers. */
  function links(W) {
    var u = UF(), c = W.c, cut = activeFault(W, 'fil_coupe');
    c.wires.forEach(function (w) { if (!(cut && w.n === cut.dupont)) u.union(w.a, w.b); });
    u.union('E:GND', 'E:GND2');
    if (c.sw) u.union('SW1', 'SW2');
    if (c.jumpers.ENA) u.union('L:ENA', 'L:5V'); // sur le module, le cavalier relie ENA au +5 V
    if (c.jumpers.ENB) u.union('L:ENB', 'L:5V');
    return u;
  }

  function gauss(A, b) {
    var n = b.length, i, j, k;
    for (i = 0; i < n; i++) {
      var p = i;
      for (k = i + 1; k < n; k++) if (Math.abs(A[k][i]) > Math.abs(A[p][i])) p = k;
      var t = A[i]; A[i] = A[p]; A[p] = t; t = b[i]; b[i] = b[p]; b[p] = t;
      var d = A[i][i];
      if (Math.abs(d) < 1e-30) continue;
      for (k = i + 1; k < n; k++) {
        var f = A[k][i] / d;
        if (!f) continue;
        for (j = i; j < n; j++) A[k][j] -= f * A[i][j];
        b[k] -= f * b[i];
      }
    }
    var x = new Array(n);
    for (i = n - 1; i >= 0; i--) {
      var s = b[i];
      for (j = i + 1; j < n; j++) s -= A[i][j] * x[j];
      x[i] = Math.abs(A[i][i]) < 1e-30 ? 0 : s / A[i][i];
    }
    return x;
  }

  /* Réseau : résistances, sources de tension avec résistance série (équivalent de Norton), sources de courant. */
  function Net(u, refTerm) {
    var idx = {}, n = 0, els = [];
    function node(t) { var r = u.find(t); if (idx[r] === undefined) idx[r] = n++; return idx[r]; }
    var ref = node(refTerm);
    return {
      node: node,
      inner: function () { return n++; },
      R: function (a, b, ohm) { els.push([a, b, 1 / ohm, 0]); },
      V: function (p, m, e, r) { els.push([p, m, 1 / r, e / r]); },
      I: function (p, m, i) { els.push([p, m, 0, i]); },
      solve: function (leak) {
        var A = [], B = [], i;
        for (i = 0; i < n; i++) { A.push(new Array(n).fill(0)); B.push(0); A[i][i] = leak; }
        els.forEach(function (e) {
          var a = e[0], b = e[1], g = e[2];
          A[a][a] += g; A[b][b] += g; A[a][b] -= g; A[b][a] -= g; B[a] += e[3]; B[b] -= e[3];
        });
        A[ref] = new Array(n).fill(0); A[ref][ref] = 1; B[ref] = 0;
        var x = gauss(A, B);
        return function (t) { var r = u.find(t); return idx[r] === undefined ? 0 : x[idx[r]]; };
      }
    };
  }

  function isBrokenW(W, k) { return !!(W.broken && W.broken[k]); }

  /* Résout le circuit sous tension. o = { gpio: { D26: 1, D32: 0.8, ... } (rapport cyclique, absent = entrée),
     echo: true si le capteur renvoie un écho, load: 'run' | 'stall' } */
  function solve(W, o) {
    o = o || {};
    var c = W.c, u = links(W), weak = activeFault(W, 'pile_faible'), cold = activeFault(W, 'soudure_froide');
    var st = { reg: 0, esp: false, hc: false, led: false, A: null, B: null }, v, i;
    var rmul = o.load === 'stall' ? 1 : 4; // shortcut: un moteur qui tourne vu comme une résistance 4 fois plus grande (force contre-électromotrice)
    var openM = { G: false, D: false };
    if (cold && o.load) openM[cold.moteur] = Math.random() < 0.35; // faux contact intermittent
    function gpioOn(t) { // rapport cyclique imposé par une GPIO reliée à la borne t
      if (!st.esp || !o.gpio) return null;
      var r = u.find(t);
      for (var p in o.gpio) if (u.find('E:' + p) === r) return o.gpio[p];
      return null;
    }
    var conv = false;
    for (var it = 0; it < 8; it++) {
      var net = Net(u, 'P0'), N = net.node;
      for (i = 1; i <= 6; i++) {
        if (i === 1 && c.cellsOut) continue; // une pile retirée : le coupleur est ouvert
        var e = c.cellV[i - 1], r = 0.15;
        if (weak && weak.pile === i) { e = weak.tension; r = 1.5; }
        net.V(N('P' + i), N('P' + (i - 1)), e, r);
      }
      net.R(N('R1:1'), N('R1:2'), c.tol.R1); net.R(N('R2:1'), N('R2:2'), c.tol.R2); net.R(N('R3:1'), N('R3:2'), c.tol.R3);
      if (!openM.G) net.R(N('MG:1'), N('MG:2'), c.rm.G * rmul);
      if (!openM.D) net.R(N('MD:1'), N('MD:2'), c.rm.D * rmul);
      net.R(N('B:+'), N('B:-'), 150);
      if (st.led) net.V(N('D:A'), N('D:K'), 1.9, 15);
      if (st.reg > 0) net.V(N('L:5V'), N('L:GND'), st.reg, 0.2);
      if (c.usb && !isBrokenW(W, 'esp32')) net.V(N('E:VIN'), N('E:GND'), 4.7, 2);
      if (st.esp) {
        net.R(N('E:VIN'), N('E:GND'), 50);
        net.V(N('E:3V3'), N('E:GND'), 3.3, 0.5);
        if (o.gpio) for (var p in o.gpio) net.V(N('E:' + p), N('E:GND'), 3.3 * o.gpio[p], 30);
      }
      if (st.hc) { net.R(N('H:VCC'), N('H:GND'), 333); net.V(N('H:ECHO'), N('H:GND'), o.echo ? 5 : 0, 50); }
      [['A', 'L:OUT1', 'L:OUT2', 'G'], ['B', 'L:OUT3', 'L:OUT4', 'D']].forEach(function (s) {
        var d = st[s[0]];
        if (!d || !d.en) return;
        var rm = c.rm[s[3]] * rmul;
        if (d.hi) {
          var lo = d.hi === s[1] ? s[2] : s[1];
          // shortcut: la PWM est représentée par une résistance série qui donne la tension moyenne d × V
          net.V(N('L:12V'), N(d.hi), 1.0, 0.5 + rm * (1 / d.en - 1));
          net.V(N(lo), N('L:GND'), 1.0, 0.5);
        } else { net.V(N(s[1]), N('L:GND'), 1.0, 0.5); net.V(N(s[2]), N('L:GND'), 1.0, 0.5); }
      });
      v = net.solve(1e-9);
      var Lv = v('L:12V') - v('L:GND'), lok = !isBrokenW(W, 'l298n');
      var ns = {
        reg: lok && c.jumpers.V5 && Lv > 3 ? Math.min(5, Lv - 2) : 0,
        esp: !isBrokenW(W, 'esp32') && (c.usb || v('E:VIN') - v('E:GND') >= 4.4),
        hc: !isBrokenW(W, 'hcsr04') && v('H:VCC') - v('H:GND') >= 4.5,
        led: v('D:A') - v('D:K') > 1.9 + (st.led ? 1e-4 : 0)
      };
      st.esp = ns.esp;
      ['A', 'B'].forEach(function (k) {
        var en = k === 'A' ? 'L:ENA' : 'L:ENB', i1 = k === 'A' ? 'L:IN1' : 'L:IN3', i2 = k === 'A' ? 'L:IN2' : 'L:IN4';
        var o1 = k === 'A' ? 'L:OUT1' : 'L:OUT3', o2 = k === 'A' ? 'L:OUT2' : 'L:OUT4';
        if (!lok || Lv < 3) { ns[k] = null; return; }
        var g = gpioOn(en), duty = g !== null ? g : (v(en) - v('L:GND') >= 2.3 ? 1 : 0);
        var h1 = v(i1) - v('L:GND') >= 2.3, h2 = v(i2) - v('L:GND') >= 2.3; // entrée en l'air lue comme 0 [à vérifier sur ton module]
        ns[k] = { en: Math.round(duty * 1000) / 1000, hi: h1 === h2 ? null : (h1 ? o1 : o2) };
      });
      if (JSON.stringify(ns) === JSON.stringify(st)) { conv = true; break; }
      st = ns;
    }
    // pas d'état stable : l'ESP32 démarre, les moteurs font chuter la tension, il redémarre… (brownout)
    var brown = !conv;
    if (brown) st.esp = false;
    return { v: v, esp: st.esp, brownout: brown, hc: st.hc, reg: st.reg, led: st.led,
      Vbat: v('P6') - v('P0'), Vl298: v('L:12V') - v('L:GND'),
      motor: function (side) { return side === 'G' ? v('MG:1') - v('MG:2') : v('MD:1') - v('MD:2'); },
      buzz: v('B:+') - v('B:-') >= 2.5, d18: v('E:D18') - v('E:GND') };
  }

  /* Résistance entre deux bornes, hors tension (piles, cartes et LED vus comme ouverts). */
  function ohms(W, a, b) {
    var u = links(W), c = W.c, cold = activeFault(W, 'soudure_froide');
    if (u.find(a) === u.find(b)) return 0.1 + Math.random() * 0.2;
    var net = Net(u, b), N = net.node;
    net.R(N('R1:1'), N('R1:2'), c.tol.R1); net.R(N('R2:1'), N('R2:2'), c.tol.R2); net.R(N('R3:1'), N('R3:2'), c.tol.R3);
    if (!(cold && cold.moteur === 'G' && Math.random() < 0.5)) net.R(N('MG:1'), N('MG:2'), c.rm.G);
    if (!(cold && cold.moteur === 'D' && Math.random() < 0.5)) net.R(N('MD:1'), N('MD:2'), c.rm.D);
    net.I(N(a), N(b), 1e-3);
    var r = net.solve(1e-12)(a) / 1e-3;
    return r > 4e7 ? Infinity : r;
  }

  function members(u, t) { var r = u.find(t); return Object.keys(TERMS).filter(function (k) { return u.find(k) === r; }); }

  /* Le circuit est-il sous tension ? (piles reliées au module, ou USB branché) */
  function energized(W) {
    if (W.c.usb) return true;
    if (W.c.cellsOut) return false;
    var u = links(W);
    return u.find('P6') !== u.find('P0') && members(u, 'P6').length > 1 && members(u, 'P0').length > 1;
  }

  /* Erreurs dangereuses détectées à la mise sous tension. Retourne [{ part, cause, d }]. */
  function dangers(W) {
    if (W.c.cellsOut && !W.c.usb) return [];
    var u = links(W), out = [], F = u.find;
    var P6 = F('P6'), P0 = F('P0'), L12 = F('L:12V'), LG = F('L:GND'), L5 = F('L:5V');
    function espPins(net) { return members(u, net).filter(function (t) { return t.indexOf('E:') === 0 && t !== 'E:GND' && t !== 'E:GND2'; }); }
    if (P6 === P0) {
      out.push({ part: 'coupleur', cause: 'Court-circuit des piles', d: 'Le + et le − des piles sont reliés sans rien entre les deux. Les fils et le coupleur chauffent en quelques secondes, l\'isolant fond, ça sent le plastique brûlé.' });
      return out;
    }
    var lok = !isBrokenW(W, 'l298n');
    if (lok && P6 === LG && P0 === L12) out.push({ part: 'l298n', cause: 'Piles branchées à l\'envers sur le L298N', d: 'Le + des piles arrive sur GND et le − sur 12V. Beaucoup de modules L298N n\'ont pas de protection contre l\'inversion [à vérifier sur le tien] : le régulateur et le circuit chauffent et grillent.' });
    else if (lok && P6 === L5) out.push({ part: 'l298n', cause: 'Piles branchées sur la borne 5V', d: 'Les 9 V arrivent sur la sortie du régulateur 5 V, qui n\'est pas faite pour ça. Le régulateur chauffe et noircit.' });
    var on = lok && P6 === L12 && P0 === LG && W.c.jumpers.V5;
    if (on && L5 === LG) out.push({ part: 'l298n', cause: '5V relié à GND', d: 'La sortie 5 V est en court-circuit avec la masse. Le régulateur du module chauffe très fort ; selon le modèle il se protège ou grille [à vérifier] — ici il grille.' });
    if (!isBrokenW(W, 'esp32')) {
      var hot = espPins(P6).concat(on ? espPins(L12) : []);
      if (hot.length) out.push({ part: 'esp32', cause: 'ESP32 alimentée par les 9 V des piles', d: 'La broche ' + hot[0].slice(2) + ' reçoit directement la tension des piles. Le petit régulateur de la carte (ou la broche) n\'est pas prévu pour ça : la carte chauffe et ne redémarre plus.' });
      else if (on && L5 !== LG) {
        var five = espPins(L5).filter(function (t) { return t !== 'E:VIN'; });
        if (five.length) out.push({ part: 'esp32', cause: '5 V sur une broche 3,3 V de l\'ESP32', d: 'La broche ' + five[0].slice(2) + ' reçoit 5 V alors qu\'elle n\'accepte que 3,3 V.' + (five.some(function (t) { return t === 'E:D32' || t === 'E:D33'; }) ? ' Cause classique : un cavalier ENA/ENB laissé en place relie ENA au +5 V du module.' : '') });
        else {
          var hcOn = !isBrokenW(W, 'hcsr04') && F('H:VCC') === L5 && (F('H:GND') === LG);
          var echo = hcOn ? espPins('H:ECHO') : [];
          if (echo.length) out.push({ part: 'esp32', cause: 'ECHO relié directement à l\'ESP32', d: 'Le signal ECHO du HC-SR04 monte à 5 V à chaque mesure et arrive sans pont diviseur sur ' + echo[0].slice(2) + '. En vrai, la broche peut tenir un moment puis lâcher ; la simulation la compte grillée dès la première mesure.' });
        }
      }
    }
    return out;
  }

  /* Mise sous tension : contrôle des dangers. Renvoie true si tout va bien. Les dégâts sont irréversibles. */
  function powerCheck(W) {
    var d = dangers(W);
    if (!d.length) return true;
    W.c.sw = false; W.c.usb = false;
    d.forEach(function (x) { burn(x.part, x.cause, x.d); });
    save();
    return false;
  }

  /* Contrôle de structure : compare les fils posés au schéma (par équipotentielles).
     Renvoie [{ k: 'manque' | 'faux', w }]. blocs : blocs attendus (tous si absent). */
  var SWAPS = [['R1:1', 'R1:2'], ['R2:1', 'R2:2'], ['R3:1', 'R3:2'], ['MG:1', 'MG:2'], ['MD:1', 'MD:2']];
  function check(wires, blocs) {
    var full = UF();
    WIRES.forEach(function (w) { full.union(w.a, w.b); });
    full.union('E:GND', 'E:GND2');
    var exp = WIRES.filter(function (w) { return !blocs || blocs.indexOf(w.bloc) >= 0; });
    var best = null;
    for (var m = 0; m < 32; m++) {
      var map = {};
      SWAPS.forEach(function (s, i) { if (m & (1 << i)) { map[s[0]] = s[1]; map[s[1]] = s[0]; } });
      var t = function (x) { return map[x] || x; };
      var u = UF();
      wires.forEach(function (w) { u.union(t(w.a), t(w.b)); });
      u.union('E:GND', 'E:GND2');
      var errs = [];
      exp.forEach(function (w) { if (u.find(w.a) !== u.find(w.b)) errs.push({ k: 'manque', w: w }); });
      wires.forEach(function (w) { if (full.find(t(w.a)) !== full.find(t(w.b))) errs.push({ k: 'faux', w: w }); });
      if (!best || errs.length < best.length) best = errs;
    }
    return best;
  }

  function fmtV(x) { if (Math.abs(x) < 0.005) x = 0; return x.toFixed(2).replace('.', ',') + ' V'; }
  function fmtR(r) {
    if (r === Infinity) return 'OL';
    if (r < 1000) return r.toFixed(1).replace('.', ',') + ' Ω';
    if (r < 1e6) return (r / 1000).toFixed(3).replace('.', ',') + ' kΩ';
    return (r / 1e6).toFixed(2).replace('.', ',') + ' MΩ';
  }

  /* Ce qu'affiche le multimètre. mode : 'V', 'ohm', 'cont'. o : état des GPIO pour le mode V. */
  function measure(W, mode, a, b, o) {
    if (!a || !b) return { txt: mode === 'V' ? '0,00 V' : 'OL' };
    if (mode === 'V') {
      var s = solve(W, o), x = s.v(a) - s.v(b) + (Math.random() - 0.5) * 0.01;
      return { txt: fmtV(x), val: x };
    }
    if (energized(W)) return { txt: (Math.random() * 900).toFixed(1).replace('.', ',') + ' Ω', live: true, note: 'Mesure de résistance ou de continuité SOUS TENSION : la valeur ne veut rien dire et tu peux abîmer le multimètre. Coupe l\'alimentation d\'abord.' };
    var r = ohms(W, a, b);
    if (mode === 'cont') return { txt: r < 50 ? fmtR(r) : 'OL', beep: r < 50, val: r };
    return { txt: fmtR(r), val: r };
  }

  /* ======================= SON (WebAudio, toujours déclenché par un clic) ======================= */
  var actx = null;
  function beep(freq, ms) {
    try {
      if (!actx) { var A = window.AudioContext || window.webkitAudioContext; if (!A) return; actx = new A(); }
      if (actx.state === 'suspended' && actx.resume) actx.resume();
      var osc = actx.createOscillator(), g = actx.createGain();
      osc.frequency.value = freq; g.gain.value = 0.08;
      osc.connect(g); g.connect(actx.destination);
      osc.start(); osc.stop(actx.currentTime + ms / 1000);
    } catch (e) { /* pas de son disponible : l'affichage suffit */ }
  }

  /* ======================= MULTIMÈTRE (interface) ======================= */
  /* opt : { points: [id] ou [{id,label}], measure(mode,a,b) → {txt, beep, note, live}, onMeasure(mode,a,b,res) } */
  var MODES = [['off', 'OFF'], ['V', 'V⎓ tension continue'], ['ohm', 'Ω résistance'], ['cont', 'Continuité (bip)']];
  function meter(el, opt) {
    var mode = 'off';
    var pts = opt.points.map(function (p) { return typeof p === 'string' ? { id: p, label: TERMS[p].label } : p; });
    var opts = '<option value="">— pointe posée nulle part —</option>' + pts.map(function (p) { return '<option value="' + esc(p.id) + '">' + esc(p.label) + '</option>'; }).join('');
    el.innerHTML = '<div class="meter"><div class="lcd">OFF</div><div class="modes">' +
      MODES.map(function (m) { return '<button type="button" data-m="' + m[0] + '">' + m[1] + '</button>'; }).join('') + '</div>' +
      '<label class="probe red">Pointe rouge (borne VΩ) <select data-p="a">' + opts + '</select></label>' +
      '<label class="probe black">Pointe noire (borne COM) <select data-p="b">' + opts + '</select></label><p class="mnote"></p></div>';
    var lcd = el.querySelector('.lcd'), note = el.querySelector('.mnote'), sa = el.querySelector('[data-p="a"]'), sb = el.querySelector('[data-p="b"]');
    function run() {
      el.querySelectorAll('[data-m]').forEach(function (b) { b.className = b.getAttribute('data-m') === mode ? 'sel' : ''; });
      note.textContent = '';
      if (mode === 'off') { lcd.textContent = 'OFF'; return; }
      var r = opt.measure(mode, sa.value, sb.value);
      lcd.textContent = r.txt + (r.beep ? '  BIP' : '');
      if (r.beep) beep(2700, 180);
      if (r.note) note.textContent = r.note;
      if (r.live && sa.value && sb.value) log('Mesure ' + (mode === 'cont' ? 'de continuité' : 'de résistance') + ' faite sous tension.', 'warn');
      if (opt.onMeasure && sa.value && sb.value) opt.onMeasure(mode, sa.value, sb.value, r);
    }
    el.querySelectorAll('[data-m]').forEach(function (b) { b.onclick = function () { mode = b.getAttribute('data-m'); run(); }; });
    sa.onchange = run; sb.onchange = run;
    return {
      set: function (a, b) { sa.value = a; sb.value = b; run(); },
      refresh: run,
      mode: function () { return mode; }
    };
  }

  /* ======================= NAVIGATION ======================= */

  var defs = {};          // définitions des phases chargées
  var app;

  function unlocked(n) { return n === 0 || !!S.done[n - 1]; }

  function setView(v) { S.view = v; save(); }

  function home() {
    setView({ screen: 'home' });
    var html = '<section class="intro"><h1>Chantier : robot Bluetooth 2 roues</h1>' +
      '<p>Tu vas construire virtuellement le robot avant de le monter pour de vrai. Chaque phase doit être validée avant la suivante. ' +
      'Les erreurs ont des conséquences, comme sur un vrai établi : pièces grillées, budget qui grimpe, robot qui ne roule pas droit.</p>' +
      '<p class="small">Les mots soulignés en pointillé sont expliqués quand tu cliques dessus, par exemple : ' + txt('{{tension}}') + '.</p></section>';
    html += '<ol class="phases">';
    PHASES.forEach(function (p, n) {
      var st = S.done[n] ? 'done' : (unlocked(n) ? 'open' : 'locked');
      var lab = st === 'done' ? 'Validée' : (st === 'open' ? (S.help[n] != null ? 'En cours' : 'À commencer') : 'Verrouillée');
      html += '<li class="ph ' + st + '"><button type="button" data-phase="' + n + '"' + (st === 'locked' ? ' disabled' : '') + '>' +
        '<span class="ph-n">' + n + '</span><span class="ph-t">' + esc(p.t) + '<small>' + esc(p.d) + '</small></span>' +
        '<span class="ph-s">' + lab + '</span></button></li>';
    });
    html += '</ol>';
    html += '<section class="a3d-cta"><h2>Atelier 3D</h2><p>Un bureau en 3D avec toutes les pièces en vrac : prends-les, tourne-les, empile-les et monte le châssis en suivant les instructions. Mode libre, il ne compte pas pour la progression.</p>' +
      '<button type="button" class="btn" data-atelier>Ouvrir l\'atelier 3D</button></section>';
    html += '<section class="parts"><h2>État des pièces</h2>';
    if (!S.owned) {
      html += '<p class="small">Le kit n\'est pas encore acheté : ce sera fait en phase 1.</p>';
    } else {
      html += '<table><thead><tr><th>Pièce</th><th>État</th><th></th></tr></thead><tbody>';
      Object.keys(PARTS).forEach(function (k) {
        var b = S.broken[k];
        html += '<tr' + (b ? ' class="hs"' : '') + '><td>' + esc(PARTS[k].nom) + '</td><td>' + (b ? 'HORS SERVICE' : 'En service') + '</td><td>' +
          (b ? '<button type="button" class="btn small" data-remount="' + k + '">Monter la pièce neuve</button>' : '') + '</td></tr>';
      });
      html += '</tbody></table>';
    }
    html += '</section>';
    app.innerHTML = html;
  }

  function loadPhase(n, cb) {
    if (defs[n]) return cb();
    var s = document.createElement('script');
    s.src = 'phases/p' + n + '.js';
    s.onload = function () {
      if (defs[n]) cb(); else app.innerHTML = '<p class="banner">La phase ' + n + ' n\'est pas encore disponible.</p>';
    };
    s.onerror = function () { app.innerHTML = '<p class="banner">La phase ' + n + ' n\'est pas encore construite.</p><p><button class="btn" type="button" id="backHome">Retour à l\'accueil</button></p>'; $('backHome').onclick = home; };
    document.head.appendChild(s);
  }

  function openPhase(n, stepId) {
    if (!unlocked(n)) return;
    app.innerHTML = '<p>Chargement de la phase ' + n + '…</p>';
    loadPhase(n, function () {
      if (S.help[n] == null) chooseHelp(n); else showPhase(n, stepId);
    });
  }

  function chooseHelp(n) {
    setView({ screen: 'help', n: n });
    var cur = S.help[n];
    var html = '<section class="helpchoice"><p class="crumb"><button type="button" class="link" data-home>← Accueil</button></p>' +
      '<h1>Phase ' + n + ' · ' + esc(PHASES[n].t) + '</h1><h2>Choisis ton niveau d\'aide</h2><div class="cards">';
    HELP.forEach(function (h, i) {
      html += '<button type="button" class="card' + (cur === i ? ' sel' : '') + '" data-help="' + i + '"><strong>' + h.t + '</strong><span>' + h.d + '</span></button>';
    });
    html += '</div><p class="small">Tu pourras changer de niveau en cours de phase ; le changement sera noté au journal.</p></section>';
    app.innerHTML = html;
    app.querySelectorAll('[data-help]').forEach(function (b) {
      b.onclick = function () {
        var lvl = +b.getAttribute('data-help');
        var first = S.help[n] == null;
        S.help[n] = lvl;
        log((first ? 'Phase ' + n + ' commencée' : 'Phase ' + n + ' : niveau d\'aide changé') + ' — mode « ' + HELP[lvl].t + ' ».');
        showPhase(n);
      };
    });
  }

  function stepsDone(n) { return S.steps[n] || (S.steps[n] = {}); }

  function stepOpen(def, n, i) { return i === 0 || !!stepsDone(n)[def.steps[i - 1].id]; }

  function showPhase(n, stepId) {
    var def = defs[n], done = stepsDone(n);
    var idx = 0;
    def.steps.forEach(function (s, i) { if (s.id === stepId && stepOpen(def, n, i)) idx = i; });
    if (!stepId) { // reprendre à la première étape non terminée
      for (var i = 0; i < def.steps.length; i++) { idx = i; if (!done[def.steps[i].id]) break; }
    }
    var step = def.steps[idx];
    var help = S.help[n];
    setView({ screen: 'phase', n: n, step: step.id });

    var html = '<div class="phase help-' + help + '"><div class="ph-head"><button type="button" class="link" data-home>← Accueil</button>' +
      '<h1>Phase ' + n + ' · ' + esc(PHASES[n].t) + '</h1>' +
      '<span class="chip">Aide : ' + HELP[help].t + ' <button type="button" class="link" id="chgHelp">changer</button></span></div>' +
      '<div class="ph-body"><ol class="steps">';
    def.steps.forEach(function (s, i) {
      var cls = done[s.id] ? 'done' : (stepOpen(def, n, i) ? 'open' : 'locked');
      html += '<li class="' + cls + (i === idx ? ' cur' : '') + '"><button type="button" data-step="' + s.id + '"' + (cls === 'locked' ? ' disabled' : '') + '>' +
        (i + 1) + '. ' + esc(s.title) + '</button></li>';
    });
    html += '</ol><section class="step" id="stepBody"></section></div></div>';
    app.innerHTML = html;
    $('chgHelp').onclick = function () { chooseHelp(n); };
    app.querySelectorAll('[data-step]').forEach(function (b) { b.onclick = function () { showPhase(n, b.getAttribute('data-step')); }; });

    var body = $('stepBody');
    var ctx = makeCtx(n, idx, body);
    body.innerHTML = '<h2>' + esc(step.title) + '</h2><div id="stepIn"></div>';
    var inner = $('stepIn');
    if (step.html) {
      inner.innerHTML = txt(step.html);
      applyHelp(inner, help);
    }
    if (step.render) {
      var box = document.createElement('div');
      inner.appendChild(box);
      step.render(box, ctx);
    } else if (step.quiz) {
      var qb = document.createElement('div');
      inner.appendChild(qb);
      quiz(qb, step.quiz, { help: help, pass: step.pass || 0.8, label: 'Phase ' + n, onPass: function () { ctx.complete(); } });
    } else {
      var p = document.createElement('p');
      p.innerHTML = done[step.id] ? '<button type="button" class="btn" id="nextStep">Étape suivante →</button>'
        : '<button type="button" class="btn" id="nextStep">J\'ai lu et compris — étape suivante</button>';
      inner.appendChild(p);
      $('nextStep').onclick = function () { ctx.complete(); };
    }
    window.scrollTo(0, 0);
  }

  /* Niveau d'aide appliqué au texte : guidé = explications ouvertes ; indices = repliées ; sans aide = retirées. */
  function applyHelp(root, help) {
    root.querySelectorAll('details.guide').forEach(function (d) {
      if (help === 0) d.open = true;
      else if (help === 1) d.open = false;
      else d.parentNode.removeChild(d);
    });
  }

  function makeCtx(n, idx, body) {
    var def = defs[n], step = def.steps[idx];
    var ctx = {
      n: n,
      help: S.help[n],
      data: S.pdata[n] || (S.pdata[n] = {}),
      save: save,
      log: log,
      burn: burn,
      txt: txt,
      shuffle: shuffle,
      rnd: rnd,
      /* Indice selon le niveau : guidé = affiché ; indices = bouton (noté au journal) ; sans aide = rien. */
      hint: function (el, text) {
        if (ctx.help === 2) return;
        var wrap = document.createElement('div');
        wrap.className = 'hintwrap';
        if (ctx.help === 0) { wrap.innerHTML = '<p class="hint">' + txt(text) + '</p>'; }
        else {
          wrap.innerHTML = '<button type="button" class="link">Voir un indice</button><p class="hint" hidden>' + txt(text) + '</p>';
          wrap.firstChild.onclick = function () { wrap.lastChild.hidden = false; wrap.firstChild.hidden = true; log('Phase ' + n + ' : indice consulté (' + step.title + ').'); };
        }
        el.appendChild(wrap);
      },
      complete: function () {
        var d = stepsDone(n), first = !d[step.id];
        d[step.id] = true;
        if (first) log('Phase ' + n + ' : étape « ' + step.title + ' » terminée.', 'ok');
        save();
        if (idx + 1 < def.steps.length) showPhase(n, def.steps[idx + 1].id);
        else validatePhase(n);
      }
    };
    return ctx;
  }

  function validatePhase(n) {
    var first = !S.done[n];
    if (first) { S.done[n] = Date.now(); log('PHASE ' + n + ' VALIDÉE : ' + PHASES[n].t + '.', 'ok'); }
    save();
    app.innerHTML = '<section class="validated"><h1>Phase ' + n + ' validée</h1><p>' + esc(PHASES[n].t) + ' : toutes les étapes sont terminées.</p>' +
      (n + 1 < PHASES.length ? '<p><button type="button" class="btn" data-phase="' + (n + 1) + '">Passer à la phase ' + (n + 1) + ' · ' + esc(PHASES[n + 1].t) + '</button></p>' : '') +
      '<p><button type="button" class="link" data-home>← Retour à l\'accueil</button></p></section>';
  }

  /* ======================= QUIZ ======================= */
  /* qs : [{ q, c:[choix], a:indexBonneRéponse, why:'explication', hint:'indice' }]
     opt : { help, pass (0..1), label, exam (pas de correction détaillée), onPass(score) } */
  function quiz(el, qs, opt) {
    var order, i, res, hints;
    function start() {
      order = shuffle(qs).map(function (q) { return { q: q, idx: shuffle(q.c.map(function (_, k) { return k; })) }; });
      i = 0; res = []; hints = 0; show();
    }
    function show() {
      if (i >= order.length) return end();
      var it = order[i], q = it.q;
      var html = '<div class="quiz"><p class="qnum">Question ' + (i + 1) + ' / ' + order.length + '</p><p class="qtxt">' + txt(q.q) + '</p><div class="choices">';
      it.idx.forEach(function (k) { html += '<button type="button" class="choice" data-k="' + k + '">' + esc(txt(q.c[k], true)) + '</button>'; });
      html += '</div>';
      if (opt.help === 1 && q.hint) html += '<p><button type="button" class="link" id="qHint">Voir un indice</button></p><p class="hint" id="qHintT" hidden>' + txt(q.hint) + '</p>';
      if (opt.help === 0 && q.hint) html += '<p class="hint">' + txt(q.hint) + '</p>';
      html += '<div class="fb" id="qfb"></div></div>';
      el.innerHTML = html;
      var hb = $('qHint');
      if (hb) hb.onclick = function () { $('qHintT').hidden = false; hb.hidden = true; hints++; };
      el.querySelectorAll('.choice').forEach(function (b) {
        b.onclick = function () { answer(+b.getAttribute('data-k'), b); };
      });
    }
    function answer(k, btn) {
      var q = order[i].q, ok = k === q.a;
      res.push({ q: q, ok: ok, k: k });
      el.querySelectorAll('.choice').forEach(function (b) { b.disabled = true; });
      if (opt.help === 2) { i++; return show(); }
      btn.className += ok ? ' good' : ' bad';
      var fb = $('qfb');
      if (opt.help === 0) {
        el.querySelectorAll('.choice').forEach(function (b) { if (+b.getAttribute('data-k') === q.a) b.className += ' good'; });
        fb.innerHTML = '<p><strong>' + (ok ? 'Exact.' : 'Non.') + '</strong> ' + txt(q.why || '') + '</p>';
      } else {
        fb.innerHTML = '<p><strong>' + (ok ? 'Exact.' : 'Non.') + '</strong> La correction complète sera donnée à la fin.</p>';
      }
      fb.innerHTML += '<button type="button" class="btn" id="qNext">' + (i + 1 < order.length ? 'Question suivante' : 'Voir le résultat') + '</button>';
      $('qNext').onclick = function () { i++; show(); };
      $('qNext').focus();
    }
    function end() {
      var good = res.filter(function (r) { return r.ok; }).length, tot = res.length;
      var pass = good / tot >= opt.pass;
      log((opt.label || 'Quiz') + ' : ' + good + '/' + tot + (hints ? ' (' + hints + ' indice' + (hints > 1 ? 's' : '') + ')' : '') + (pass ? ' — réussi.' : ' — échoué.'), pass ? 'ok' : 'warn');
      var html = '<div class="quiz-end ' + (pass ? 'pass' : 'fail') + '"><h3>' + good + ' / ' + tot + ' — ' + (pass ? 'réussi' : 'pas encore') + '</h3>' +
        '<p>Seuil de validation : ' + Math.ceil(opt.pass * tot) + ' bonnes réponses sur ' + tot + '.</p>';
      var wrong = res.filter(function (r) { return !r.ok; });
      if (wrong.length && !opt.exam) {
        html += '<h4>Corrections</h4><ol class="corr">';
        wrong.forEach(function (r) {
          html += '<li><p>' + txt(r.q.q) + '</p><p>Ta réponse : <span class="badtxt">' + esc(txt(r.q.c[r.k], true)) + '</span><br>Bonne réponse : <span class="goodtxt">' + esc(txt(r.q.c[r.q.a], true)) + '</span></p>' +
            (r.q.why ? '<p class="small">' + txt(r.q.why) + '</p>' : '') + '</li>';
        });
        html += '</ol>';
      }
      html += pass ? '<button type="button" class="btn" id="qDone">Continuer</button>' : '<button type="button" class="btn" id="qAgain">Recommencer (questions mélangées)</button>';
      html += '</div>';
      el.innerHTML = html;
      if (pass) $('qDone').onclick = function () { if (opt.onPass) opt.onPass(good, tot); };
      else $('qAgain').onclick = start;
    }
    start();
  }

  /* ======================= GLOSSAIRE ET PANNEAUX ======================= */

  /* Atelier 3D : chargé seulement quand on l'ouvre (atelier3d.js). */
  function openAtelier() {
    setView({ screen: 'atelier' });
    if (RA.atelier3d) return RA.atelier3d(app);
    app.innerHTML = '<p>Chargement de l\'atelier 3D…</p>';
    var s = document.createElement('script');
    s.src = 'atelier3d.js';
    s.onload = function () { RA.atelier3d(app); };
    s.onerror = function () { app.innerHTML = '<p class="banner">Le fichier atelier3d.js est introuvable.</p>'; };
    document.head.appendChild(s);
  }

  function glossaryView() {
    setView({ screen: 'glossaire' });
    var keys = Object.keys(GLOSSARY).sort(function (a, b) { return a.localeCompare(b, 'fr'); });
    var html = '<section><p class="crumb"><button type="button" class="link" data-home>← Accueil</button></p><h1>Glossaire</h1><dl class="gloss">';
    keys.forEach(function (k) { html += '<dt>' + esc(k) + '</dt><dd>' + esc(GLOSSARY[k]) + '</dd>'; });
    app.innerHTML = html + '</dl></section>';
  }

  function toggleTerm(btn) {
    var nx = btn.nextSibling;
    if (nx && nx.className === 'def') { nx.parentNode.removeChild(nx); return; }
    var d = document.createElement('span');
    d.className = 'def';
    d.textContent = GLOSSARY[btn.getAttribute('data-k')];
    btn.parentNode.insertBefore(d, btn.nextSibling);
  }

  function newGame() {
    if (!window.confirm('Nouvelle partie : la progression, le budget, les pièces et le journal seront remis à zéro, et de nouvelles pannes seront tirées. Continuer ?')) return;
    S = fresh();
    log('Nouvelle partie : chantier ouvert. ' + S.faults.length + ' pannes cachées ont été tirées au hasard.');
    renderHeader();
    home();
  }

  function init() {
    app = $('app');
    S = load();
    var isNew = !S;
    if (isNew) S = fresh();
    showNoSave();
    if (loadError) log('Sauvegarde illisible : une nouvelle partie a été ouverte.', 'warn');
    if (isNew) log('Premier lancement : chantier ouvert. ' + S.faults.length + ' pannes cachées ont été tirées au hasard.');
    renderHeader();

    document.addEventListener('click', function (e) {
      var t = e.target;
      if (t.closest) {
        var term = t.closest('.term'); if (term) { toggleTerm(term); return; }
        var ph = t.closest('[data-phase]'); if (ph && !ph.disabled) { openPhase(+ph.getAttribute('data-phase')); return; }
        if (t.closest('[data-home]')) { home(); return; }
        if (t.closest('[data-atelier]')) { openAtelier(); return; }
        var rm = t.closest('[data-remount]'); if (rm) { remount(rm.getAttribute('data-remount')); home(); }
      }
    });
    $('goHome').onclick = home;
    $('btnGlossaire').onclick = glossaryView;
    $('btnNew').onclick = newGame;
    $('btnJournal').onclick = function () { var j = $('journal'); j.hidden = !j.hidden; if (!j.hidden) renderJournal(); };
    $('closeJournal').onclick = function () { $('journal').hidden = true; };

    var v = S.view || {};
    if (v.screen === 'phase' && unlocked(v.n)) openPhase(v.n, v.step);
    else if (v.screen === 'help' && unlocked(v.n)) openPhase(v.n);
    else if (v.screen === 'glossaire') glossaryView();
    else if (v.screen === 'atelier') openAtelier();
    else home();
  }

  /* ======================= API PUBLIQUE ======================= */
  return {
    PHASES: PHASES, PARTS: PARTS, WIRES: WIRES, ESP32_PINS: ESP32_PINS, GLOSSARY: GLOSSARY, FAULT_TYPES: FAULT_TYPES,
    definePhase: function (n, def) { defs[n] = def; },
    state: function () { return S; },
    save: save, log: log, burn: burn, isBroken: isBroken, renderHeader: renderHeader,
    quiz: quiz, txt: txt, esc: esc, shuffle: shuffle, rnd: rnd, eur: eur,
    drawFaults: drawFaults, home: home, init: init,
    TERMS: TERMS, freshCircuit: freshCircuit, world: mainWorld, activeFault: activeFault, links: links, members: members,
    solve: solve, ohms: ohms, measure: measure, energized: energized, dangers: dangers, powerCheck: powerCheck, check: check,
    fmtV: fmtV, fmtR: fmtR, meter: meter, beep: beep, loadPhase: loadPhase, def: function (n) { return defs[n]; },
    setState: function (o) { S = o; }
  };
})();

if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', RA.init);
  else RA.init();
}
if (typeof module !== 'undefined') module.exports = RA;

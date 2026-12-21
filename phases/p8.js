/* Robot Academy — Phase 8 : Bluetooth (BLE, Bluefy sur iPhone, dépannage) et examen final chronométré.
   Partie 1 : DONNÉES. Partie 2 : LOGIQUE. Utilise RA.bench (p7.js) et RA.ide (p5.js). */
(function () {
  'use strict';

  /* ============================ DONNÉES ============================ */

  var LESSON = `
<p>Le robot se pilote depuis l'iPhone en {{BLE}} (Bluetooth Low Energy). Ce n'est pas le Bluetooth « classique » des enceintes : un appareil BLE propose des <strong>services</strong>, et le téléphone lit ou écrit leurs <strong>caractéristiques</strong>. Notre ESP32 propose le service « UART Nordic » : le téléphone écrit une lettre (F, B, L, R, S, W, H) dans la caractéristique RX.</p>
<h3>Pourquoi Bluefy ?</h3>
<ul>
<li>La page de pilotage sera une page web qui parle au robot grâce à <strong>Web Bluetooth</strong>, une fonction des navigateurs.</li>
<li><strong>Safari sur iPhone ne propose pas Web Bluetooth</strong> <span class="verify">[à vérifier : vrai au moment où ce cours est écrit]</span>. Sur iPhone, tous les navigateurs sont obligés d'utiliser le moteur de Safari, donc Chrome iOS non plus.</li>
<li><strong>Bluefy</strong> est un navigateur gratuit de l'App Store qui ajoute Web Bluetooth <span class="verify">[à vérifier sur l'App Store : nom, prix, compatibilité avec ta version d'iOS]</span>.</li>
</ul>
<h3>Comment on se connecte</h3>
<ol>
<li>Robot allumé (interrupteur ON). Il « fait de la publicité » sous le nom <code>RobotAcademy</code>.</li>
<li>Sur l'iPhone, Bluetooth activé. <strong>On ne passe pas par Réglages → Bluetooth</strong> : la connexion se fait <strong>depuis la page web</strong>, dans Bluefy.</li>
<li>Dans Bluefy, ouvrir la page de pilotage, toucher « Connecter », autoriser Bluefy à utiliser le Bluetooth (la première fois), choisir <code>RobotAcademy</code> dans la liste.</li>
</ol>
<p class="small">La page de pilotage elle-même est un autre projet : elle ne fait pas partie de cette application. Ici on simule seulement la connexion et le dépannage.</p>
<details class="guide"><summary>Portée et limites</summary>
<p>La portée du BLE est de quelques mètres à quelques dizaines de mètres selon les obstacles [à vérifier en vrai]. Un appareil BLE n'accepte en général qu'une connexion à la fois : si un autre téléphone est connecté au robot, il n'apparaît plus dans la liste.</p></details>`;

  var NEIGHBOURS = ['[TV] Samsung 7 Series', 'JBL Flip 5', 'Mi Smart Band 6', 'Appareil inconnu'];

  /* Dépannage : symptôme, causes possibles, vérifications avec le résultat observé selon la cause cachée. */
  var CASES = [
    { sym: 'Dans Bluefy, « RobotAcademy » n\'apparaît pas dans la liste.',
      causes: { off: 'Le robot est éteint (interrupteur sur OFF)', fw: 'Le programme n\'a jamais été téléversé dans cette carte', other: 'Un autre téléphone est déjà connecté au robot', bt: 'Le Bluetooth de l\'iPhone est désactivé' },
      checks: [
        { t: 'Regarder la LED rouge d\'alimentation de l\'ESP32', r: { off: 'Éteinte.', fw: 'Allumée.', other: 'Allumée.', bt: 'Allumée.' } },
        { t: 'Brancher l\'USB et ouvrir le moniteur série (115200)', r: { off: 'Robot pret, en attente d\'une connexion BLE', fw: 'Rien du tout, ou un ancien programme sans rapport.', other: 'Telephone connecte (déjà affiché avant ton essai)', bt: 'Robot pret, en attente d\'une connexion BLE' } },
        { t: 'Ouvrir le Centre de contrôle de l\'iPhone', r: { off: 'Icône Bluetooth allumée (bleue).', fw: 'Icône Bluetooth allumée.', other: 'Icône Bluetooth allumée.', bt: 'Icône Bluetooth grise, barrée.' } },
        { t: 'Demander autour de toi', r: { off: 'Personne n\'utilise le robot.', fw: 'Personne n\'utilise le robot.', other: 'Ton frère est en train de jouer avec, sur sa tablette.', bt: 'Personne n\'utilise le robot.' } }
      ] },
    { sym: 'Connexion réussie, mais dès que le robot avance, la connexion est perdue et il s\'arrête.',
      causes: { pile: 'Piles faibles : la tension s\'effondre au démarrage des moteurs et l\'ESP32 redémarre', range: 'Le robot est sorti de la portée Bluetooth', code: 'Le programme coupe la liaison quand on envoie F' },
      checks: [
        { t: 'Moniteur série pendant l\'essai', r: { pile: 'Brownout detector was triggered … rst:0xc', range: 'Commande : F … Telephone deconnecte : arret (quand il est à l\'autre bout du couloir)', code: 'Commande : F … aucun redémarrage' } },
        { t: 'Mesurer la tension aux bornes du coupleur, moteurs en marche', r: { pile: '5,8 V : chute énorme', range: '9,1 V', code: '9,2 V' } },
        { t: 'Refaire l\'essai à 1 m de l\'iPhone', r: { pile: 'Même problème au bout de 2 secondes.', range: 'Tout marche.', code: 'Même problème, à chaque F.' } }
      ] },
    { sym: 'Connecté : la lumière et le klaxon marchent, mais les roues ne tournent jamais.',
      causes: { sw: 'Interrupteur des piles sur OFF : l\'ESP32 est alimentée par l\'USB seulement', vmin: 'VITESSE trop basse : les moteurs bourdonnent sans démarrer', jumper: 'Câble USB débranché' },
      checks: [
        { t: 'Écouter les moteurs pendant la commande F', r: { sw: 'Silence total.', vmin: 'Un léger bourdonnement.', jumper: 'Silence total.' } },
        { t: 'Regarder la LED du module L298N', r: { sw: 'Éteinte.', vmin: 'Allumée.', jumper: 'Éteinte.' } },
        { t: 'Regarder où est branché le câble USB', r: { sw: 'Branché au Mac : c\'est lui qui alimente l\'ESP32.', vmin: 'Débranché.', jumper: 'Débranché… et pourtant l\'ESP32 est éteinte, la lumière ne marche pas non plus.' } }
      ], impossible: 'jumper' },
    { sym: 'Dans Safari, le bouton « Connecter » de la page affiche une erreur.',
      causes: { safari: 'Safari ne propose pas Web Bluetooth : il faut ouvrir la page dans Bluefy', robot: 'Le robot est éteint', perm: 'L\'iPhone a refusé l\'accès au Bluetooth' },
      checks: [
        { t: 'Lire le message d\'erreur', r: { safari: '« navigator.bluetooth is undefined » : la fonction n\'existe pas dans ce navigateur.', robot: '« No devices found ».', perm: '« Bluetooth permission denied ».' } },
        { t: 'Ouvrir la même page dans Bluefy', r: { safari: 'La liste des appareils s\'affiche, RobotAcademy est dedans.', robot: 'Liste vide.', perm: 'Bluefy demande l\'autorisation, puis la liste s\'affiche.' } }
      ], impossible: 'robot' }
  ];

  var QUIZ = [
    { q: 'Pourquoi utiliser Bluefy plutôt que Safari sur iPhone ?', c: ['Bluefy est plus rapide', 'Safari ne propose pas Web Bluetooth, Bluefy oui', 'Safari ne peut pas ouvrir de page web', 'Pour économiser la batterie'], a: 1 },
    { q: 'Où se fait la connexion au robot ?', c: ['Dans Réglages → Bluetooth de l\'iPhone', 'Depuis la page web, dans Bluefy, avec le bouton Connecter', 'Par câble USB', 'Dans l\'Arduino IDE'], a: 1 },
    { q: 'Sous quel nom le robot apparaît-il ?', c: ['ESP32', 'RobotAcademy', 'HC-SR04', 'iPhone'], a: 1 },
    { q: 'Le robot n\'apparaît plus dans la liste alors qu\'il est allumé. Une cause possible ?', c: ['Un autre appareil y est déjà connecté', 'Le capteur est débranché', 'La LED est grillée', 'Le seuil est trop bas'], a: 0 },
    { q: 'Que fait le robot si la liaison Bluetooth est perdue pendant qu\'il avance ?', c: ['Il continue', 'Il s\'arrête (commande S) et redevient visible', 'Il recule', 'Il klaxonne'], a: 1 },
    { q: 'Quelle lettre allume ou éteint la lumière ?', c: ['L', 'W', 'H', 'S'], a: 1 },
    { q: 'La connexion se coupe à chaque démarrage des moteurs. Que vérifies-tu d\'abord ?', c: ['La version d\'iOS', 'Les piles : moniteur série (brownout) et tension sous charge', 'Le nom du robot', 'Le pont diviseur'], a: 1 },
    { q: 'Le service « UART Nordic » sert à :', c: ['Recharger les piles', 'Échanger du texte comme une liaison série, sur BLE', 'Mesurer la distance', 'Commander la PWM'], a: 1 }
  ];

  var EXAM_MIN = 45; // durée indicative de l'examen, en minutes
  var INJECT = {
    echo: { t: 'ECHO relié directement à D18 (sans pont diviseur)', apply: function (c) { swapWire(c, 'H:ECHO', 'R1:1', 'H:ECHO', 'E:D18'); } },
    inv: { t: 'Piles inversées sur le bornier du L298N', apply: function (c) { swapWire(c, 'P0', 'L:GND', 'P0', 'L:12V'); swapWire(c, 'SW2', 'L:12V', 'SW2', 'L:GND'); } },
    vin: { t: 'VIN de l\'ESP32 relié à la borne 12V', apply: function (c) { swapWire(c, 'L:5V', 'E:VIN', 'L:12V', 'E:VIN'); } },
    jumper: { t: 'Cavalier ENA laissé en place', apply: function (c) { c.jumpers.ENA = true; } }
  };
  var EXAM_FAULTS = ['fil_coupe', 'soudure_froide', 'moteur_inverse', 'pile_faible'];

  /* ============================ LOGIQUE ============================ */

  function S() { return RA.state(); }
  function W() { return RA.world(); }
  function swapWire(c, a, b, na, nb) { c.wires.forEach(function (w) { if (w.a === a && w.b === b) { w.a = na; w.b = nb; } }); }
  function lab(t) { return RA.TERMS[t].label; }
  function needAll(list, cb) { if (!list.length) return cb(); RA.loadPhase(list[0], function () { needAll(list.slice(1), cb); }); }

  /* Le robot est-il visible en BLE ? */
  function advertising() {
    var s = RA.solve(W(), {});
    return s.esp && !s.brownout && !!S().circuit.fw && !RA.isBroken('esp32');
  }

  /* ---- Étape : appairage simulé ---- */
  function renderPair(el, ctx) {
    var d = ctx.data, box = document.createElement('div'), ws = document.createElement('div'), screen = '';
    ctx.hint(el, 'Passe par Bluefy, pas par les Réglages. Le robot doit être allumé (interrupteur ON) et programmé.');
    el.appendChild(box); el.appendChild(ws);
    function phone(html) { screen = '<div class="phone">' + html + '</div>'; draw(); }
    function draw() {
      box.innerHTML = '<p><button type="button" class="btn ghost" id="set">Réglages → Bluetooth</button> <button type="button" class="btn ghost" id="saf">Safari → page de pilotage → Connecter</button> ' +
        '<button type="button" class="btn" id="blu">Bluefy → page de pilotage → Connecter</button></p>' + screen +
        (d.connected ? '<p><button type="button" class="btn small" id="sendW">Envoyer W (lumière)</button> <button type="button" class="btn small" id="sendH">Envoyer H (klaxon)</button></p>' : '') +
        (d.ledSeen ? '<p class="ok-msg">La liaison fonctionne : la LED du robot répond à la commande W.</p><p><button type="button" class="btn" id="pDone">Étape suivante</button></p>' : '');
      box.querySelector('#set').onclick = function () {
        RA.log('Phase 8 : iPhone, Réglages → Bluetooth ouvert.');
        phone('<p><strong>Bluetooth</strong> : activé</p><p>MES APPAREILS : (aucun)</p><p>AUTRES APPAREILS : ' + RA.esc(NEIGHBOURS[0]) + '</p><p class="small">RobotAcademy ne s\'affiche pas ici en général : iOS n\'y liste pas la plupart des appareils BLE de ce type [à vérifier]. Ce n\'est pas une panne.</p>');
      };
      box.querySelector('#saf').onclick = function () {
        RA.log('Phase 8 : essai de connexion depuis Safari.', 'warn');
        phone('<p class="bad-msg">Erreur : navigator.bluetooth is undefined</p><p class="small">Safari ne propose pas Web Bluetooth.</p>');
      };
      box.querySelector('#blu').onclick = function () {
        if (d.perm === undefined) {
          phone('<p><strong>« Bluefy » souhaite utiliser le Bluetooth</strong></p><p class="small">Pour se connecter aux appareils Bluetooth.</p><p><button type="button" class="btn small ghost" id="no">Refuser</button> <button type="button" class="btn small" id="yes">Autoriser</button></p>');
          box.querySelector('#no').onclick = function () { d.perm = false; RA.log('Phase 8 : accès Bluetooth refusé à Bluefy.', 'warn'); RA.save(); phone('<p class="bad-msg">Bluetooth non autorisé.</p><p class="small">Pour corriger : Réglages → Bluefy → activer Bluetooth.</p><p><button type="button" class="btn small" id="fix">Ouvrir Réglages → Bluefy → Bluetooth : activer</button></p>'); box.querySelector('#fix').onclick = function () { d.perm = true; RA.save(); RA.log('Phase 8 : Bluetooth autorisé pour Bluefy.'); phone('<p>Autorisation activée. Retouche « Connecter » dans Bluefy.</p>'); }; };
          box.querySelector('#yes').onclick = function () { d.perm = true; RA.save(); RA.log('Phase 8 : Bluefy autorisé à utiliser le Bluetooth.'); box.querySelector('#blu').onclick(); };
          return;
        }
        if (!d.perm) return phone('<p class="bad-msg">Bluetooth non autorisé pour Bluefy.</p><p><button type="button" class="btn small" id="fix">Réglages → Bluefy → Bluetooth : activer</button></p>'), (box.querySelector('#fix').onclick = function () { d.perm = true; RA.save(); phone('<p>Autorisation activée. Retouche « Connecter ».</p>'); });
        var list = NEIGHBOURS.slice(0, 3), vis = advertising();
        if (vis) list.splice(1, 0, 'RobotAcademy');
        RA.log('Phase 8 : recherche d\'appareils dans Bluefy — RobotAcademy ' + (vis ? 'visible.' : 'absent de la liste.'), vis ? 'info' : 'warn');
        phone('<p><strong>Choisir un appareil</strong></p><div class="choices">' + list.map(function (n) { return '<button type="button" data-dev="' + RA.esc(n) + '">' + RA.esc(n) + '</button>'; }).join('') + '</div>');
        box.querySelectorAll('[data-dev]').forEach(function (b) {
          b.onclick = function () {
            var n = b.getAttribute('data-dev');
            if (n !== 'RobotAcademy') { RA.log('Phase 8 : connexion à « ' + n + ' » : ce n\'est pas le robot.', 'warn'); return phone('<p class="bad-msg">« ' + RA.esc(n) + ' » ne propose pas le service UART Nordic : connexion refusée par la page.</p>'); }
            d.connected = true; RA.save(); RA.log('Phase 8 : iPhone connecté à RobotAcademy.', 'ok');
            phone('<p class="ok-msg">Connecté à RobotAcademy.</p><pre class="console">Telephone connecte</pre>');
          };
        });
      };
      var w = box.querySelector('#sendW'), h = box.querySelector('#sendH'), p = box.querySelector('#pDone');
      if (w) w.onclick = function () {
        if (!advertising()) { d.connected = false; RA.save(); return phone('<p class="bad-msg">Connexion perdue : le robot ne répond plus.</p>'); }
        d.led = !d.led;
        var s = RA.solve(W(), { gpio: { D4: d.led ? 1 : 0 } });
        if (d.led && s.led) d.ledSeen = true;
        RA.log('Phase 8 : commande W envoyée — LED ' + (s.led ? 'allumée' : 'éteinte') + '.');
        RA.save(); phone('<p>Commande W envoyée.</p><p>Sur le robot : la LED est <strong>' + (s.led ? 'allumée' : 'éteinte') + '</strong>.</p>');
      };
      if (h) h.onclick = function () {
        var s = RA.solve(W(), { gpio: { D23: 1 } });
        if (s.buzz) RA.beep(2300, 300);
        RA.log('Phase 8 : commande H envoyée — ' + (s.buzz ? 'bip' : 'silence') + '.');
        phone('<p>Commande H envoyée : ' + (s.buzz ? 'le robot bipe.' : 'aucun son.') + '</p>');
      };
      if (p) p.onclick = ctx.complete;
    }
    RA.loadPhase(7, function () { RA.bench.workshop(ws, ctx, function () { if (!advertising() && d.connected) { d.connected = false; RA.log('Phase 8 : liaison BLE perdue (robot éteint).', 'warn'); RA.save(); } draw(); }); });
    draw();
  }

  /* ---- Étape : dépannage ---- */
  function renderTrouble(el, ctx) {
    var d = ctx.data;
    function draw() {
      if (!d.cases) {
        d.cases = RA.shuffle(CASES.map(function (c, i) { return i; })).slice(0, 3).map(function (i) {
          var ks = Object.keys(CASES[i].causes).filter(function (k) { return k !== CASES[i].impossible; });
          return { i: i, cause: RA.rnd(ks), seen: {}, ok: false };
        });
        RA.save();
      }
      var cur = d.cases.filter(function (c) { return !c.ok; })[0];
      if (!cur) {
        el.innerHTML = '<p class="ok-msg">Les trois pannes ont été diagnostiquées.</p><button type="button" class="btn" id="tDone">Étape suivante</button>';
        el.querySelector('#tDone').onclick = ctx.complete; return;
      }
      var C = CASES[cur.i], n = d.cases.indexOf(cur) + 1;
      el.innerHTML = '<p class="small">Panne ' + n + ' / 3</p><div class="danger-box">' + RA.esc(C.sym) + '</div><h3>Vérifications</h3><ul>' +
        C.checks.map(function (k, j) { return '<li><button type="button" class="link" data-k="' + j + '">' + RA.esc(k.t) + '</button>' + (cur.seen[j] ? ' → <strong>' + RA.esc(k.r[cur.cause]) + '</strong>' : '') + '</li>'; }).join('') +
        '</ul><h3>Ton diagnostic</h3><div class="choices">' + Object.keys(C.causes).map(function (k) { return '<button type="button" data-c="' + k + '">' + RA.esc(C.causes[k]) + '</button>'; }).join('') + '</div><div id="tfb"></div>';
      el.querySelectorAll('[data-k]').forEach(function (b) { b.onclick = function () { cur.seen[+b.getAttribute('data-k')] = true; RA.log('Phase 8 : dépannage — vérification « ' + C.checks[+b.getAttribute('data-k')].t + ' ».'); RA.save(); draw(); }; });
      el.querySelectorAll('[data-c]').forEach(function (b) {
        b.onclick = function () {
          var k = b.getAttribute('data-c');
          if (!Object.keys(cur.seen).length) { el.querySelector('#tfb').innerHTML = '<p class="bad-msg">Fais au moins une vérification avant de conclure.</p>'; return; }
          if (k === cur.cause) { cur.ok = true; RA.log('Phase 8 : panne « ' + C.sym + ' » — bon diagnostic : ' + C.causes[k] + '.', 'ok'); RA.save(); return draw(); }
          RA.log('Phase 8 : mauvais diagnostic (' + C.causes[k] + ').', 'warn');
          var ks = Object.keys(C.causes).filter(function (x) { return x !== C.impossible; });
          cur.cause = RA.rnd(ks); cur.seen = {}; RA.save(); draw();
          el.querySelector('#tfb').innerHTML = '<p class="bad-msg">Ce n\'était pas ça. Un nouveau cas avec le même symptôme t\'est proposé : refais les vérifications.</p>';
        };
      });
    }
    draw();
  }

  /* ============================ EXAMEN FINAL ============================ */

  function newExam() {
    var c = RA.freshCircuit();
    c.wires = RA.WIRES.map(function (w, i) { return { a: w.a, b: w.b, n: i + 1, bloc: w.bloc }; });
    c.next = c.wires.length + 1;
    c.jumpers = { ENA: false, ENB: false, V5: true };
    c.fw = JSON.parse(JSON.stringify(S().params));
    var inj = RA.rnd(Object.keys(INJECT));
    INJECT[inj].apply(c);
    var faults = RA.shuffle(EXAM_FAULTS).slice(0, 2).map(function (t, i) {
      var f = RA.FAULT_TYPES.filter(function (x) { return x.type === t; })[0].pick(); f.type = t; f.id = 'X' + (i + 1); return f;
    });
    var err = RA.rnd(['uno', 'bt', 'cable', 'boot']);
    var cc = RA.freshCircuit(); cc.usb = true; cc.needBoot = err === 'boot';
    return { start: Date.now(), stage: 'A', inject: inj, burns: 0,
      X: { c: c, faults: faults, found: {}, broken: {} },
      U: { W: { c: cc, faults: [], found: {}, broken: {} }, err: err, tries: 0, ok: false,
        st: { core: 'esp32', board: err === 'uno' ? 'Arduino Uno' : 'ESP32 Dev Module', port: err === 'bt' ? '/dev/cu.Bluetooth-Incoming-Port' : '', cable: err === 'cable' ? 'charge' : 'data', plugged: true } } };
  }

  function mmss(ms) { var s = Math.floor(ms / 1000); return Math.floor(s / 60) + ' min ' + ('0' + s % 60).slice(-2) + ' s'; }

  /* Note sur 20. Partie A : 8 pts, B : 8 pts, C : 4 pts, pénalité de temps. */
  function grade(E) {
    var X = E.X, c = X.c, errs = RA.check(c.wires), jok = !c.jumpers.ENA && !c.jumpers.ENB && c.jumpers.V5;
    var fixed = X.faults.filter(function (f) {
      if (X.found[f.id]) return true;
      return f.type === 'fil_coupe' && !c.wires.some(function (w) { return w.n === f.dupont; });
    }).length;
    var b = (errs.length === 0 && jok ? 3 : 0) + (E.burns ? 0 : 2) + 1.5 * fixed;
    var cpt = E.U.ok ? Math.max(1, 4 - Math.max(0, E.U.tries - 2)) : 0;
    var over = (E.end - E.start) / 60000 - EXAM_MIN, pen = over > 0 ? Math.ceil(over / 5) : 0;
    var note = Math.max(0, Math.round((E.a / E.aTot * 8 + b + cpt - pen) * 2) / 2);
    return { note: note, a: Math.round(E.a / E.aTot * 80) / 10, b: b, c: cpt, pen: pen, errs: errs.length, jok: jok, fixed: fixed };
  }

  function renderExam(el, ctx) {
    var top = document.createElement('div'), body = document.createElement('div'), clock = null;
    el.appendChild(top); el.appendChild(body);
    function E() { return S().exam; }
    function tick() {
      if (!top.isConnected) return clearInterval(clock);
      var e = E();
      top.innerHTML = e && !e.end ? '<p class="chip">Examen en cours — temps écoulé : ' + mmss(Date.now() - e.start) + ' (indicatif : ' + EXAM_MIN + ' min) — aucune aide</p>' : '';
    }
    function go() {
      var e = E();
      tick();
      if (!e || e.retake) return intro();
      if (e.end) return result();
      if (e.stage === 'A') return partA();
      if (e.stage === 'B') return partB();
      return partC();
    }
    function intro() {
      var e = E();
      body.innerHTML = '<p>L\'examen final se passe <strong>sans aide</strong> (aucun indice, aucune correction pendant l\'épreuve) et il est <strong>chronométré</strong> (' + EXAM_MIN + ' min indicatives, puis −1 point par tranche de 5 min).</p>' +
        '<ol><li><strong>Partie A (8 pts)</strong> : 12 questions tirées de toutes les phases.</li><li><strong>Partie B (8 pts)</strong> : un robot d\'examen déjà câblé. Il contient une <strong>erreur de câblage dangereuse</strong> et <strong>deux pannes cachées</strong>. Trouve-les et répare-les. Les pièces grillées coûtent de vrais euros à ton budget.</li><li><strong>Partie C (4 pts)</strong> : téléverser le programme malgré un problème.</li></ol>' +
        '<p>Il faut 10/20 pour valider. ' + (e && e.best != null ? 'Meilleure note précédente : ' + e.best + '/20.' : '') + '</p><button type="button" class="btn" id="eGo">Commencer l\'examen (le chronomètre démarre)</button>';
      body.querySelector('#eGo').onclick = function () {
        var best = e ? e.best : null;
        S().exam = newExam(); S().exam.best = best;
        RA.log('EXAMEN FINAL commencé (sans aide, chronométré).', 'info');
        RA.save(); go();
      };
    }
    function partA() {
      body.innerHTML = '<p>Chargement des questions…</p>';
      needAll([0, 1, 2, 3, 4, 5, 6, 7], function () {
        var all = [];
        for (var n = 0; n <= 7; n++) RA.def(n).steps.forEach(function (s) { if (s.quiz) all = all.concat(s.quiz); });
        var qs = RA.shuffle(all).slice(0, 12);
        body.innerHTML = '<h3>Partie A — 12 questions</h3><div id="qa"></div>';
        RA.quiz(body.querySelector('#qa'), qs, { help: 2, pass: 0, exam: true, label: 'Examen — partie A', onPass: function (good, tot) {
          var e = E(); e.a = good; e.aTot = tot; e.stage = 'B'; RA.save(); go();
        } });
      });
    }
    function burnX(X, list) {
      var e = E();
      X.c.sw = false;
      list.forEach(function (x) {
        if (X.broken[x.part]) return;
        X.broken[x.part] = true; e.burns++;
        var st = S(), p = RA.PARTS[x.part];
        st.budget.repl = Math.round((st.budget.repl + p.prix) * 100) / 100;
        RA.log('EXAMEN — SURCHAUFFE : ' + x.cause + ' → ' + p.nom + ' du robot d\'examen hors service (' + RA.eur(p.prix) + ').', 'danger');
      });
      RA.renderHeader(); RA.save();
      return '<div class="danger-box"><strong>SURCHAUFFE.</strong> ' + list.map(function (x) { return RA.esc(x.cause); }).join(' ; ') + '. Pièce hors service, coût ajouté à ton budget. Une pièce neuve a été montée pour continuer l\'épreuve (sans rendre les points).</div>';
    }
    function partB() {
      var e = E(), X = e.X, c = X.c, msg = '', held = {};
      body.innerHTML = '<p>Chargement du banc…</p>';
      needAll([7], function () {
        body.innerHTML = '<h3>Partie B — diagnostic et réparation du robot d\'examen</h3><div id="xb"></div><div id="xm"></div>';
        var m = RA.meter(body.querySelector('#xm'), { points: Object.keys(RA.TERMS), measure: function (mode, a, b) { return RA.measure(X, mode, a, b, held); } });
        var sa = '', terms = Object.keys(RA.TERMS);
        function live() { return c.sw && RA.energized(X); }
        function guard() { if (!live()) return true; msg = '<p class="bad-msg">Coupe l\'interrupteur avant de toucher au câblage.</p>'; RA.log('Examen : intervention refusée, circuit sous tension.', 'warn'); draw(); return false; }
        function draw() {
          var wires = c.wires.slice().sort(function (a, b) { return a.n - b.n; });
          var html = '<div class="power">Interrupteur : <strong>' + (c.sw ? 'ON' : 'OFF') + '</strong> <button type="button" class="btn small ' + (c.sw ? 'danger' : '') + '" id="xsw">' + (c.sw ? 'Passer sur OFF' : 'Passer sur ON') + '</button></div>' +
            '<p>Essais sous tension (roues en l\'air) : <button type="button" class="btn small ghost" id="xF">Commande F</button> <button type="button" class="btn small ghost" id="xW">Commande W</button> <button type="button" class="btn small ghost" id="xS">Lire le capteur (obstacle à 30 cm)</button> <button type="button" class="btn small ghost" id="xStop">Stop</button></p>' + msg +
            '<p>Cavaliers du L298N : ' + ['ENA', 'ENB', 'V5'].map(function (k) { return '<button type="button" class="btn small ghost" data-j="' + k + '">' + k + ' : ' + (c.jumpers[k] ? 'en place' : 'retiré') + '</button>'; }).join(' ') + '</p>' +
            '<p>Réparations : <button type="button" class="btn small ghost" data-sold="G">Ressouder moteur gauche</button> <button type="button" class="btn small ghost" data-sold="D">Ressouder moteur droit</button> <button type="button" class="btn small ghost" data-swap="G">Inverser fils moteur gauche</button> <button type="button" class="btn small ghost" data-swap="D">Inverser fils moteur droit</button> <button type="button" class="btn small ghost" id="xCells">6 piles neuves (' + RA.eur(RA.PARTS.piles.prix) + ')</button></p>' +
            '<h4>Fils posés</h4><ol class="wires">' + wires.map(function (w, i) { return '<li>n°' + w.n + ' : ' + RA.esc(lab(w.a)) + ' ↔ ' + RA.esc(lab(w.b)) + ' <button type="button" class="link" data-rm="' + i + '">retirer</button> <button type="button" class="link" data-rp="' + i + '">remplacer</button></li>'; }).join('') + '</ol>' +
            '<p>Poser un fil : <select id="xa"><option value="">—</option>' + terms.map(function (t) { return '<option value="' + t + '"' + (t === sa ? ' selected' : '') + '>' + RA.esc(lab(t)) + '</option>'; }).join('') + '</select> ↔ <select id="xb2"><option value="">—</option>' + terms.map(function (t) { return '<option value="' + t + '">' + RA.esc(lab(t)) + '</option>'; }).join('') + '</select> <button type="button" class="btn small" id="xAdd">Poser</button></p>' +
            '<p><button type="button" class="btn" id="xEnd">Je rends le robot réparé (partie C ensuite)</button></p>';
          var box = body.querySelector('#xb'); box.innerHTML = html;
          box.querySelector('#xsw').onclick = function () {
            c.sw = !c.sw; RA.log('Examen : interrupteur sur ' + (c.sw ? 'ON' : 'OFF') + '.');
            msg = '';
            if (c.sw) { var dg = RA.dangers(X); if (dg.length) { msg = burnX(X, dg); X.broken = {}; } }
            if (!c.sw) held = {};
            RA.save(); draw(); m.refresh();
          };
          function test(cmd) {
            if (!c.sw) { msg = '<p>Interrupteur sur OFF : rien ne se passe.</p>'; return draw(); }
            if (cmd === 'F') {
              var r = RA.bench.drive(X, 'F', c.fw.vitesse / 255, c.fw.vitesse / 255);
              held = { D26: 1, D27: 0, D14: 1, D25: 0, D32: c.fw.vitesse / 255, D33: c.fw.vitesse / 255 };
              msg = '<p>Commande F → ' + (!r.esp ? (r.brownout ? 'l\'ESP32 redémarre en boucle.' : 'rien, l\'ESP32 est éteinte.') : 'roue gauche ' + (r.G.turn ? (r.G.dir > 0 ? 'en avant' : 'en arrière') : (r.G.hum ? 'bourdonne' : 'immobile')) + ', roue droite ' + (r.D.turn ? (r.D.dir > 0 ? 'en avant' : 'en arrière') : (r.D.hum ? 'bourdonne' : 'immobile')) + '.') + '</p>';
            } else if (cmd === 'W') {
              held = { D4: 1 }; var s = RA.solve(X, { gpio: held });
              msg = '<p>Commande W → LED ' + (s.led ? 'allumée' : 'éteinte') + '.</p>';
            } else {
              held = { D5: 1 };
              msg = '<p>Moniteur série → ' + (RA.bench.sensorOK(X) ? 'Distance : ' + (29 + Math.round(Math.random() * 2)) + ' cm' : 'Distance : hors de portee') + '</p>';
            }
            RA.log('Examen : essai ' + cmd + '.'); draw(); m.refresh();
          }
          box.querySelector('#xF').onclick = function () { test('F'); };
          box.querySelector('#xW').onclick = function () { test('W'); };
          box.querySelector('#xS').onclick = function () { test('C'); };
          box.querySelector('#xStop').onclick = function () { held = {}; msg = ''; draw(); m.refresh(); };
          box.querySelectorAll('[data-j]').forEach(function (b) { b.onclick = function () { if (!guard()) return; var k = b.getAttribute('data-j'); c.jumpers[k] = !c.jumpers[k]; RA.log('Examen : cavalier ' + k + ' ' + (c.jumpers[k] ? 'mis' : 'retiré') + '.'); RA.save(); draw(); }; });
          box.querySelectorAll('[data-rm]').forEach(function (b) { b.onclick = function () { if (!guard()) return; var w = wires[+b.getAttribute('data-rm')]; c.wires.splice(c.wires.indexOf(w), 1); RA.log('Examen : fil n°' + w.n + ' retiré (' + lab(w.a) + ' ↔ ' + lab(w.b) + ').'); RA.save(); draw(); }; });
          box.querySelectorAll('[data-rp]').forEach(function (b) {
            b.onclick = function () {
              if (!guard()) return;
              var w = wires[+b.getAttribute('data-rp')], f = RA.activeFault(X, 'fil_coupe');
              if (f && f.dupont === w.n) X.found[f.id] = true;
              w.n = c.next++; RA.log('Examen : fil ' + lab(w.a) + ' ↔ ' + lab(w.b) + ' remplacé par un neuf (n°' + w.n + ').'); RA.save(); draw();
            };
          });
          box.querySelector('#xAdd').onclick = function () {
            if (!guard()) return;
            var a = box.querySelector('#xa').value, b2 = box.querySelector('#xb2').value;
            if (!a || !b2 || a === b2) return;
            c.wires.push({ a: a, b: b2, n: c.next++ }); RA.log('Examen : fil posé ' + lab(a) + ' ↔ ' + lab(b2) + '.'); RA.save(); draw();
          };
          box.querySelectorAll('[data-sold]').forEach(function (b) { b.onclick = function () { if (!guard()) return; var k = b.getAttribute('data-sold'), f = RA.activeFault(X, 'soudure_froide'); if (f && f.moteur === k) X.found[f.id] = true; RA.log('Examen : moteur ' + k + ' ressoudé.'); RA.save(); draw(); }; });
          box.querySelectorAll('[data-swap]').forEach(function (b) {
            b.onclick = function () {
              if (!guard()) return;
              var k = b.getAttribute('data-swap'), f = RA.activeFault(X, 'moteur_inverse');
              c.swapM = c.swapM || {};
              if (f && f.moteur === k) X.found[f.id] = true; else c.swapM[k] = !c.swapM[k];
              RA.log('Examen : fils du moteur ' + k + ' inversés.'); RA.save(); draw();
            };
          });
          box.querySelector('#xCells').onclick = function () {
            if (!guard()) return;
            var f = RA.activeFault(X, 'pile_faible'), st = S();
            if (f) X.found[f.id] = true;
            st.budget.repl = Math.round((st.budget.repl + RA.PARTS.piles.prix) * 100) / 100;
            RA.log('Examen : 6 piles neuves (' + RA.eur(RA.PARTS.piles.prix) + ').'); RA.renderHeader(); RA.save(); draw();
          };
          box.querySelector('#xEnd').onclick = function () { c.sw = false; e.stage = 'C'; RA.log('Examen : robot rendu, partie B terminée.'); RA.save(); go(); };
        }
        draw();
      });
    }
    function partC() {
      var e = E(), U = e.U;
      body.innerHTML = '<p>Chargement…</p>';
      needAll([5], function () {
        function draw() {
          var list = RA.ide.ports(U.W, U.st);
          body.innerHTML = '<h3>Partie C — téléverser le programme</h3><p>Un camarade a préparé l\'Arduino IDE, mais ça ne marche pas. Corrige et téléverse. Tentatives : ' + U.tries + '.</p>' +
            '<p><button type="button" class="btn small ghost" id="cab">Prendre l\'autre câble USB</button> <span class="small">câble actuel : ' + (U.st.cable === 'data' ? 'câble A' : 'câble B') + '</span></p>' +
            '<div class="ide"><div class="ide-bar"><strong>Outils → Carte</strong></div><div class="pick">' + RA.ide.BOARDS.map(function (b) { return '<button type="button" data-b="' + RA.esc(b) + '" class="' + (U.st.board === b ? 'sel' : '') + '">' + RA.esc(b) + '</button>'; }).join('') + '</div>' +
            '<div class="ide-bar"><strong>Outils → Port</strong></div><div class="pick">' + list.map(function (p) { return '<button type="button" data-p="' + RA.esc(p) + '" class="' + (U.st.port === p ? 'sel' : '') + '"><code>' + RA.esc(p) + '</code></button>'; }).join('') + '</div></div><div id="con"></div>';
          body.querySelector('#cab').onclick = function () { U.st.cable = U.st.cable === 'data' ? 'charge' : 'data'; RA.log('Examen : changement de câble USB.'); RA.save(); draw(); };
          body.querySelectorAll('[data-b]').forEach(function (b) { b.onclick = function () { U.st.board = b.getAttribute('data-b'); RA.save(); draw(); }; });
          body.querySelectorAll('[data-p]').forEach(function (b) { b.onclick = function () { U.st.port = b.getAttribute('data-p'); RA.save(); draw(); }; });
          var con = body.querySelector('#con');
          RA.ide.upload(con, { W: U.W, st: U.st, help: 2, label: 'Examen : téléversement', params: S().params, onSuccess: function () {
            U.ok = true; e.end = Date.now(); RA.save();
            con.insertAdjacentHTML('beforeend', '<p><button type="button" class="btn" id="cEnd">Voir ma note</button></p>');
            con.querySelector('#cEnd').onclick = go;
          } });
          con.querySelector('#upBtn').addEventListener('click', function () { U.tries++; RA.save(); });
        }
        draw();
        body.insertAdjacentHTML('beforeend', '<p><button type="button" class="link" id="giveUp">Abandonner la partie C (0 point) et voir ma note</button></p>');
        body.querySelector('#giveUp').onclick = function () { e.end = Date.now(); RA.log('Examen : partie C abandonnée.', 'warn'); RA.save(); go(); };
      });
    }
    function result() {
      var e = E(), g = grade(e), pass = g.note >= 10, X = e.X;
      if (!e.logged) {
        e.logged = true; e.note = g.note; e.best = Math.max(e.best || 0, g.note);
        RA.log('EXAMEN FINAL : ' + g.note + '/20 (A ' + g.a + '/8, B ' + g.b + '/8, C ' + g.c + '/4' + (g.pen ? ', pénalité de temps −' + g.pen : '') + ') — ' + (pass ? 'réussi.' : 'échoué.'), pass ? 'ok' : 'warn');
        RA.save();
      }
      var faults = X.faults.map(function (f) {
        var t = { fil_coupe: 'fil Dupont n°' + f.dupont + ' coupé à l\'intérieur', soudure_froide: 'soudure froide sur le moteur ' + (f.moteur === 'G' ? 'gauche' : 'droit'), moteur_inverse: 'moteur ' + (f.moteur === 'G' ? 'gauche' : 'droit') + ' monté à l\'envers', pile_faible: 'pile n°' + f.pile + ' faible (' + String(f.tension).replace('.', ',') + ' V)' }[f.type];
        return '<li>' + RA.esc(t) + '</li>';
      }).join('');
      body.innerHTML = '<div class="quiz-end ' + (pass ? 'pass' : 'fail') + '"><h3>Note finale : ' + String(g.note).replace('.', ',') + ' / 20</h3>' +
        '<table><tr><td>Partie A — questions</td><td class="num">' + String(g.a).replace('.', ',') + ' / 8</td></tr><tr><td>Partie B — câblage correct et cavaliers</td><td class="num">' + (g.errs === 0 && g.jok ? 3 : 0) + ' / 3</td></tr>' +
        '<tr><td>Partie B — aucune pièce grillée</td><td class="num">' + (e.burns ? 0 : 2) + ' / 2</td></tr><tr><td>Partie B — pannes réparées (' + g.fixed + ' / 2)</td><td class="num">' + String(1.5 * g.fixed).replace('.', ',') + ' / 3</td></tr>' +
        '<tr><td>Partie C — téléversement (' + e.U.tries + ' tentative' + (e.U.tries > 1 ? 's' : '') + ')</td><td class="num">' + g.c + ' / 4</td></tr><tr><td>Temps : ' + mmss(e.end - e.start) + '</td><td class="num">' + (g.pen ? '−' + g.pen : '0') + '</td></tr></table>' +
        '<h4>Ce qui était caché dans le robot d\'examen</h4><ul><li>Erreur dangereuse : ' + RA.esc(INJECT[e.inject].t) + '</li>' + faults + '</ul>' +
        (pass ? '<p>Examen réussi.</p><button type="button" class="btn" id="xOk">Valider la phase 8</button>' : '<p>Il faut 10/20. Tu peux repasser l\'examen : nouveau robot, nouvelles questions.</p>') +
        ' <button type="button" class="btn ghost" id="xAgain">Repasser l\'examen</button></div>';
      var ok = body.querySelector('#xOk');
      if (ok) ok.onclick = ctx.complete;
      body.querySelector('#xAgain').onclick = function () { e.retake = true; RA.save(); go(); };
    }
    clock = setInterval(tick, 1000);
    go();
  }

  RA.definePhase(8, {
    steps: [
      { id: 'ble', title: 'Bluetooth et Bluefy', html: LESSON },
      { id: 'pair', title: 'Connecter l\'iPhone (simulation)', render: renderPair },
      { id: 'panne', title: 'Dépannage Bluetooth', render: renderTrouble },
      { id: 'quiz', title: 'Quiz Bluetooth', html: '<p>8 questions, au moins 7 bonnes réponses.</p>', quiz: QUIZ, pass: 0.8 },
      { id: 'exam', title: 'Examen final', render: renderExam }
    ]
  });
})();

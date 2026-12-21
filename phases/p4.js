/* Robot Academy — Phase 4 : Câblage par blocs, contrôle au multimètre, mise sous tension progressive.
   Partie 1 : DONNÉES. Partie 2 : LOGIQUE. Le circuit est celui de core.js (S.circuit), partagé avec les phases 7 et 8. */
(function () {
  'use strict';

  /* ============================ DONNÉES ============================ */

  var LESSON = `
<p>On câble <strong>par blocs</strong>, dans cet ordre : <strong>puissance</strong>, puis <strong>logique</strong>, puis <strong>capteurs</strong>. Après chaque bloc : contrôle au multimètre hors tension, puis mise sous tension surveillée. Si quelque chose fume, on sait que c'est dans le dernier bloc ajouté.</p>
<h3>Méthode</h3>
<ol>
<li>Interrupteur sur OFF, USB débranché, <strong>une pile retirée</strong> du coupleur : rien ne peut être alimenté par erreur.</li>
<li>Pose les fils un par un en suivant le schéma, en cochant au fur et à mesure.</li>
<li>Contrôle chaque fil en <strong>continuité</strong> : une pointe à chaque bout.</li>
<li>Vérifie qu'il n'y a <strong>pas de court-circuit</strong> entre les alimentations et GND : pas de bip entre 12V et GND, ni entre 5V et GND.</li>
<li>Remets la pile, passe l'interrupteur sur ON et <strong>observe</strong> 5 secondes : odeur, chaleur, LED.</li>
<li>Mesure les tensions attendues, puis coupe avant le bloc suivant.</li>
</ol>
<h3>Le schéma (à suivre exactement)</h3>
<table>
<tr><th>Bloc</th><th>De</th><th>Vers</th></tr>
<tr><td rowspan="5">Puissance</td><td>Coupleur fil rouge (+)</td><td>Interrupteur, puis interrupteur → L298N borne 12V</td></tr>
<tr><td>Coupleur fil noir (−)</td><td>L298N borne GND</td></tr>
<tr><td>Moteur gauche (2 cosses)</td><td>L298N OUT1 et OUT2</td></tr>
<tr><td>Moteur droit (2 cosses)</td><td>L298N OUT3 et OUT4</td></tr>
<tr><td>Cavalier 5V-EN</td><td>laissé en place</td></tr>
<tr><td rowspan="5">Logique</td><td>L298N borne 5V</td><td>ESP32 VIN</td></tr>
<tr><td>L298N borne GND</td><td>ESP32 GND</td></tr>
<tr><td>L298N IN1, IN2, IN3, IN4</td><td>ESP32 D26, D27, D14, D25</td></tr>
<tr><td>L298N ENA, ENB</td><td>ESP32 D32, D33</td></tr>
<tr><td>Cavaliers ENA et ENB</td><td><strong>retirés</strong></td></tr>
<tr><td rowspan="6">Capteurs</td><td>L298N 5V / GND</td><td>HC-SR04 VCC / Gnd</td></tr>
<tr><td>HC-SR04 Trig</td><td>ESP32 D5</td></tr>
<tr><td>HC-SR04 Echo</td><td>résistance 1 kΩ → point milieu → ESP32 D18</td></tr>
<tr><td>Point milieu</td><td>résistance 2 kΩ → GND</td></tr>
<tr><td>ESP32 D4</td><td>résistance 220 Ω → LED anode ; LED cathode → GND</td></tr>
<tr><td>ESP32 D23</td><td>buzzer + ; buzzer − → GND</td></tr>
</table>
<p class="small">Tous les GND sont reliés : n'importe quelle borne GND (L298N ou ESP32) convient. Une borne à vis peut recevoir plusieurs fils : torsade-les ensemble avant de serrer.</p>
<details class="guide"><summary>Comment poser un fil dans l'appli</summary>
<p>Clique une borne, puis une seconde : le fil est posé. Clique deux fois la même borne pour annuler la sélection. Les fils posés sont numérotés dans l'ordre où tu les prends dans ton lot de fils Dupont (les fils écartés en phase 2 sont sautés).</p></details>
<div class="danger-box">Câbler sous tension est possible dans l'appli, comme dans la vraie vie : un fil peut glisser sur la broche voisine, avec les conséquences qui vont avec.</div>`;

  var COMPS = {
    coupleur: { t: 'Coupleur de piles', terms: ['P6', 'P0'] },
    inter: { t: 'Interrupteur', terms: ['SW1', 'SW2'] },
    l298nP: { t: 'L298N — bornes à vis', part: 'l298n', terms: ['L:12V', 'L:GND', 'L:5V', 'L:OUT1', 'L:OUT2', 'L:OUT3', 'L:OUT4'] },
    chassis: { t: 'Moteurs', terms: ['MG:1', 'MG:2', 'MD:1', 'MD:2'] },
    l298nH: { t: 'L298N — barrette de commande', part: 'l298n', terms: ['L:ENA', 'L:IN1', 'L:IN2', 'L:IN3', 'L:IN4', 'L:ENB'] },
    esp32: { t: 'ESP32 DevKit (gauche puis droite)', terms: null },
    hcsr04: { t: 'Capteur HC-SR04', terms: ['H:VCC', 'H:TRIG', 'H:ECHO', 'H:GND'] },
    resist: { t: 'Résistances', terms: ['R1:1', 'R1:2', 'R2:1', 'R2:2', 'R3:1', 'R3:2'] },
    led: { t: 'LED', terms: ['D:A', 'D:K'] },
    buzzer: { t: 'Buzzer actif', terms: ['B:+', 'B:-'] }
  };
  var BLOCS = {
    puissance: { t: 'puissance', comps: ['coupleur', 'inter', 'l298nP', 'chassis'],
      shorts: [['L:12V', 'L:GND'], ['L:5V', 'L:GND']],
      volts: [{ a: 'L:12V', b: 'L:GND', min: 7.5, max: 10, t: 'borne 12V du L298N (≈ 9 V)' }, { a: 'L:5V', b: 'L:GND', min: 4.8, max: 5.2, t: 'borne 5V du L298N (≈ 5 V)' }] },
    logique: { t: 'logique', comps: ['coupleur', 'inter', 'l298nP', 'chassis', 'l298nH', 'esp32'],
      shorts: [['E:VIN', 'E:GND'], ['E:3V3', 'E:GND']],
      volts: [{ a: 'E:VIN', b: 'E:GND', min: 4.8, max: 5.2, t: 'VIN de l\'ESP32 (≈ 5 V)' }, { a: 'E:3V3', b: 'E:GND', min: 3.2, max: 3.4, t: '3V3 de l\'ESP32 (≈ 3,3 V)' }] },
    capteurs: { t: 'capteurs', comps: ['coupleur', 'inter', 'l298nP', 'chassis', 'l298nH', 'esp32', 'hcsr04', 'resist', 'led', 'buzzer'],
      shorts: [['H:VCC', 'H:GND']],
      volts: [{ a: 'H:VCC', b: 'H:GND', min: 4.8, max: 5.2, t: 'VCC du capteur (≈ 5 V)' }, { a: 'E:D18', b: 'E:GND', min: -0.1, max: 0.3, t: 'D18 au repos (≈ 0 V, aucun écho)' }] }
  };
  var ORDER = ['puissance', 'logique', 'capteurs'];

  var QUIZ = [
    { q: 'Dans quel ordre câble-t-on ?', c: ['Capteurs, logique, puissance', 'Puissance, logique, capteurs', 'Tout d\'un coup', 'Logique, puissance, capteurs'], a: 1 },
    { q: 'Avant la mise sous tension d\'un bloc, que contrôle-t-on ?', c: ['Rien', 'La continuité de chaque fil et l\'absence de court-circuit entre alimentation et GND', 'La tension des piles en ohms', 'Le Bluetooth'], a: 1 },
    { q: 'Pourquoi retire-t-on une pile pendant les mesures de continuité ?', c: ['Pour l\'économiser', 'Pour être sûr que rien n\'est sous tension pendant les mesures en ohms', 'Pour alléger le robot', 'Ce n\'est pas utile'], a: 1 },
    { q: 'Les cavaliers ENA et ENB sont restés en place alors que D32 et D33 sont câblées. Risque ?', c: ['Aucun', 'Le +5 V du module arrive sur les broches de l\'ESP32 (3,3 V maximum)', 'Les moteurs tournent moins vite', 'Le Bluetooth ne marche pas'], a: 1 },
    { q: 'Le bip retentit entre la borne 5V et GND hors tension. Que faire ?', c: ['Mettre sous tension pour voir', 'Chercher le court-circuit avant toute mise sous tension', 'Rien, c\'est normal', 'Changer les piles'], a: 1 },
    { q: 'Sous tension, la borne 5V du L298N affiche 0 V. Une cause possible ?', c: ['Cavalier 5V-EN retiré, ou piles non reliées à la borne 12V', 'LED à l\'envers', 'Câble USB', 'Résistance 220 Ω'], a: 0 },
    { q: 'Un fil ne bipe pas en continuité alors qu\'il est bien posé. Que fais-tu ?', c: ['Je le laisse', 'Je le remplace par un fil neuf et je recontrôle', 'Je mets sous tension', 'Je le colle'], a: 1 }
  ];

  /* ============================ LOGIQUE ============================ */

  function S() { return RA.state(); }
  function W() { return RA.world(); }
  function C() { return S().circuit; }
  function label(t) { return RA.TERMS[t].label; }

  function espTerms() {
    return RA.ESP32_PINS.gauche.map(function (p) { return 'E:' + p; }).concat(RA.ESP32_PINS.droite.map(function (p) { return p === 'GND' ? 'E:GND2' : 'E:' + p; }));
  }
  function compTerms(k) { return COMPS[k].terms || espTerms(); }
  function blocTerms(b) { var out = []; BLOCS[b].comps.forEach(function (k) { out = out.concat(compTerms(k)); }); return out; }

  /* Un fil qui glisse sous tension touche la borne voisine. */
  function neighbour(t) {
    var list = null;
    Object.keys(COMPS).forEach(function (k) { var ts = compTerms(k); if (ts.indexOf(t) >= 0) list = ts; });
    if (t.indexOf('E:') === 0) list = espTerms().indexOf(t) < 15 ? espTerms().slice(0, 15) : espTerms().slice(15);
    if (!list) return null;
    var i = list.indexOf(t), cand = [list[i - 1], list[i + 1]].filter(Boolean);
    return cand.length ? cand[Math.floor(Math.random() * cand.length)] : null;
  }

  function slipUnderPower(t, what) {
    if (!RA.energized(W())) return;
    RA.log('Câblage SOUS TENSION : ' + what + '.', 'danger');
    var nb = neighbour(t);
    if (!nb || Math.random() > 0.4) return;
    var c = C(), tmp = { a: t, b: nb, n: -1 };
    c.wires.push(tmp);
    var d = RA.dangers(W());
    c.wires.splice(c.wires.indexOf(tmp), 1);
    if (d.length) {
      c.sw = false; c.usb = false;
      d.forEach(function (x) { RA.burn(x.part, 'Fil qui a glissé sous tension (' + label(t) + ' ↔ ' + label(nb) + ')', x.d); });
    } else RA.log('Le fil a frotté ' + label(nb) + ' au passage : étincelle, sans dégât cette fois.', 'warn');
    RA.save();
  }

  function addWire(a, b, bloc) {
    var c = C(), out = (S().pdata[2] && S().pdata[2].out) || {}, n = c.next || 1;
    while (out[n]) n++;
    c.wires.push({ a: a, b: b, n: n, bloc: bloc });
    c.next = n + 1;
    RA.log('Fil Dupont n°' + n + ' posé : ' + label(a) + ' ↔ ' + label(b) + '.');
    slipUnderPower(b, 'pose du fil ' + label(a) + ' ↔ ' + label(b));
    RA.save();
  }

  function removeWire(w) {
    var c = C();
    slipUnderPower(w.b, 'retrait du fil ' + label(w.a) + ' ↔ ' + label(w.b));
    c.wires.splice(c.wires.indexOf(w), 1);
    RA.log('Fil n°' + w.n + ' retiré : ' + label(w.a) + ' ↔ ' + label(w.b) + '.');
    RA.save();
  }

  function replaceWire(w) {
    var cut = RA.activeFault(W(), 'fil_coupe');
    removeWire(w);
    if (cut && cut.dupont === w.n) { S().found[cut.id] = true; RA.log('Fil n°' + w.n + ' (coupé à l\'intérieur) remplacé : panne trouvée.', 'ok'); }
    addWire(w.a, w.b, w.bloc);
  }

  /* Panneau de câblage : bornes cliquables + liste des fils posés. */
  function wiringPanel(el, bloc, ctx, onChange) {
    var first = null;
    function count(t) { return C().wires.filter(function (w) { return w.a === t || w.b === t; }).length; }
    function draw() {
      var c = C(), html = '<div class="power"><span>Interrupteur : <strong>' + (c.sw ? 'ON' : 'OFF') + '</strong></span> <span>Pile : <strong>' + (c.cellsOut ? 'une pile retirée' : 'coupleur complet') + '</strong></span>' +
        (RA.energized(W()) ? ' <strong class="verify">CIRCUIT SOUS TENSION</strong>' : '') + '</div>';
      html += '<p class="small">' + (first ? 'Borne choisie : <strong>' + RA.esc(label(first)) + '</strong>. Clique la seconde borne.' : 'Clique une première borne.') + '</p><div class="comps">';
      BLOCS[bloc].comps.forEach(function (k) {
        var part = COMPS[k].part || (k === 'resist' ? null : k);
        var hs = part && RA.isBroken(part);
        html += '<div class="compcard' + (hs ? ' hs' : '') + '"><strong>' + COMPS[k].t + (hs ? ' — HORS SERVICE' : '') + '</strong><div class="terms">' +
          compTerms(k).map(function (t) {
            var n = count(t);
            return '<button type="button" data-t="' + t + '" class="' + (t === first ? 'sel' : (n ? 'used' : '')) + '"' + (hs ? ' disabled' : '') + '>' +
              RA.esc(label(t).replace(/^[^:]+ : /, '')) + (n ? ' •' + n : '') + '</button>';
          }).join('') + '</div></div>';
      });
      html += '</div>';
      if (bloc === 'logique' || bloc === 'capteurs') {
        var j = c.jumpers;
        html += '<p>Cavaliers du L298N : ' + ['ENA', 'ENB', 'V5'].map(function (k) {
          return '<button type="button" class="btn small ghost" data-j="' + k + '">' + (k === 'V5' ? '5V-EN' : k) + ' : ' + (j[k] ? 'en place' : 'retiré') + '</button>';
        }).join(' ') + '</p>';
      }
      var mine = c.wires.slice().sort(function (x, y) { return x.n - y.n; });
      html += '<h3>Fils posés (' + mine.length + ')</h3><ol class="wires">' + mine.map(function (w, i) {
        return '<li>n°' + w.n + ' : ' + RA.esc(label(w.a)) + ' ↔ ' + RA.esc(label(w.b)) + ' <button type="button" class="link" data-rm="' + i + '">retirer</button> <button type="button" class="link" data-rp="' + i + '">remplacer par un fil neuf</button></li>';
      }).join('') + '</ol>';
      el.innerHTML = html;
      el.querySelectorAll('[data-t]').forEach(function (b) {
        b.onclick = function () {
          var t = b.getAttribute('data-t');
          if (!first) first = t;
          else if (first === t) first = null;
          else { addWire(first, t, bloc); first = null; if (onChange) onChange(); }
          draw();
        };
      });
      el.querySelectorAll('[data-rm]').forEach(function (b) { b.onclick = function () { removeWire(mine[+b.getAttribute('data-rm')]); draw(); if (onChange) onChange(); }; });
      el.querySelectorAll('[data-rp]').forEach(function (b) { b.onclick = function () { replaceWire(mine[+b.getAttribute('data-rp')]); draw(); if (onChange) onChange(); }; });
      el.querySelectorAll('[data-j]').forEach(function (b) {
        b.onclick = function () {
          var k = b.getAttribute('data-j');
          if (RA.energized(W())) RA.log('Cavalier manipulé sous tension.', 'warn');
          c.jumpers[k] = !c.jumpers[k];
          RA.log('Cavalier ' + (k === 'V5' ? '5V-EN' : k) + ' ' + (c.jumpers[k] ? 'remis en place' : 'retiré') + '.');
          RA.save(); draw();
        };
      });
    }
    draw();
    return { redraw: draw };
  }

  function renderWire(bloc) {
    return function (el, ctx) {
      el.innerHTML = '<div id="wp"></div><div id="wfb"></div><p><button type="button" class="btn" id="wDone">Bloc ' + BLOCS[bloc].t + ' terminé</button></p>';
      wiringPanel(el.querySelector('#wp'), bloc, ctx);
      ctx.hint(el.querySelector('#wfb'), 'Suis le tableau du schéma ligne par ligne. Pour le bloc logique, pense aux cavaliers ENA et ENB.');
      el.querySelector('#wDone').onclick = function () {
        var upto = ORDER.slice(0, ORDER.indexOf(bloc) + 1);
        var errs = RA.check(C().wires, upto), fb = el.querySelector('#wfb');
        var jumpErr = bloc !== 'puissance' && (C().jumpers.ENA || C().jumpers.ENB);
        if (ctx.help < 2 && (errs.length || jumpErr)) {
          ctx.log('Phase 4 : contrôle visuel du bloc ' + bloc + ' — ' + (errs.length + (jumpErr ? 1 : 0)) + ' anomalie(s).', 'warn');
          if (ctx.help === 0) {
            fb.innerHTML = '<div class="bad-msg"><strong>Relecture du schéma :</strong><ul>' + errs.map(function (e) {
              return '<li>' + (e.k === 'manque' ? 'Liaison manquante : ' : 'Fil qui ne correspond pas au schéma : ') + RA.esc(label(e.w.a)) + ' ↔ ' + RA.esc(label(e.w.b)) + '</li>';
            }).join('') + (jumpErr ? '<li>Un cavalier ENA ou ENB est encore en place.</li>' : '') + '</ul></div>';
          } else fb.innerHTML = '<p class="bad-msg">En relisant le schéma, tu repères ' + (errs.length + (jumpErr ? 1 : 0)) + ' anomalie(s). Corrige avant de continuer.</p>';
          return;
        }
        ctx.log('Phase 4 : bloc ' + bloc + ' câblé (' + C().wires.length + ' fils au total).', 'ok');
        ctx.complete();
      };
    };
  }

  function powerControls(el, onChange) {
    var c = C();
    el.innerHTML = '<button type="button" class="btn ghost" id="pPile">' + (c.cellsOut ? 'Remettre la pile dans le coupleur' : 'Retirer une pile du coupleur') + '</button> ' +
      '<button type="button" class="btn ' + (c.sw ? 'danger' : '') + '" id="pSw">Interrupteur : ' + (c.sw ? 'ON → passer sur OFF' : 'OFF → passer sur ON') + '</button>';
    el.querySelector('#pPile').onclick = function () {
      c.cellsOut = !c.cellsOut;
      RA.log(c.cellsOut ? 'Une pile retirée du coupleur.' : 'Pile remise dans le coupleur.');
      if (!c.cellsOut && c.sw) RA.powerCheck(W());
      RA.save(); powerControls(el, onChange); onChange();
    };
    el.querySelector('#pSw').onclick = function () {
      c.sw = !c.sw;
      RA.log('Interrupteur sur ' + (c.sw ? 'ON' : 'OFF') + '.');
      if (c.sw && RA.energized(W())) {
        if (RA.powerCheck(W())) RA.log('Mise sous tension : pas d\'odeur, pas de chaleur anormale.', 'ok');
      }
      RA.save(); powerControls(el, onChange); onChange();
    };
  }

  RA.wiring = { addWire: addWire, removeWire: removeWire, replaceWire: replaceWire, powerControls: powerControls }; // réutilisé en phases 7 et 8

  function renderControl(bloc) {
    return function (el, ctx) {
      var t = ctx.data[bloc] || (ctx.data[bloc] = { w: {}, s: {} });
      el.innerHTML = '<div id="pc"></div><div id="m"></div><div id="list"></div>';
      powerControls(el.querySelector('#pc'), function () { m.refresh(); draw(); });
      var m = RA.meter(el.querySelector('#m'), {
        points: blocTerms(bloc),
        measure: function (mode, a, b) { return RA.measure(W(), mode, a, b, {}); },
        onMeasure: function (mode, a, b, r) {
          if (mode !== 'cont' || r.live) return;
          C().wires.forEach(function (w) { if (w.bloc === bloc && r.beep && ((w.a === a && w.b === b) || (w.a === b && w.b === a))) t.w[w.n] = true; });
          BLOCS[bloc].shorts.forEach(function (s) { if (!r.beep && ((s[0] === a && s[1] === b) || (s[0] === b && s[1] === a))) t.s[s.join()] = true; });
          ctx.save(); draw();
        }
      });
      ctx.hint(el, 'Mode continuité, une pile retirée. Pour chaque fil : une pointe sur chaque bout. Un fil qui ne bipe pas se remplace (étape précédente, « remplacer par un fil neuf »).');
      function draw() {
        var mine = C().wires.filter(function (w) { return w.bloc === bloc; });
        var okW = mine.filter(function (w) { return t.w[w.n]; }).length, okS = BLOCS[bloc].shorts.filter(function (s) { return t.s[s.join()]; }).length;
        var html = '<p>Fils de ce bloc contrôlés : ' + okW + ' / ' + mine.length + ' — absences de court-circuit vérifiées : ' + okS + ' / ' + BLOCS[bloc].shorts.length + '</p>';
        if (ctx.help === 0) {
          html += '<ul>' + mine.map(function (w) { return '<li>' + (t.w[w.n] ? '✓ ' : '○ ') + 'n°' + w.n + ' : ' + RA.esc(label(w.a)) + ' ↔ ' + RA.esc(label(w.b)) + '</li>'; }).join('') +
            BLOCS[bloc].shorts.map(function (s) { return '<li>' + (t.s[s.join()] ? '✓ ' : '○ ') + 'pas de bip entre ' + RA.esc(label(s[0])) + ' et ' + RA.esc(label(s[1])) + '</li>'; }).join('') + '</ul>';
        }
        var done = okW === mine.length && okS === BLOCS[bloc].shorts.length;
        if (done || ctx.help === 2) html += '<button type="button" class="btn" id="cDone">Contrôle terminé</button>';
        el.querySelector('#list').innerHTML = html;
        var b = el.querySelector('#cDone');
        if (b) b.onclick = function () {
          if (!done) ctx.log('Phase 4 : contrôle du bloc ' + bloc + ' incomplet (' + okW + '/' + mine.length + ' fils).', 'warn');
          else ctx.log('Phase 4 : bloc ' + bloc + ' contrôlé en continuité.', 'ok');
          ctx.complete();
        };
      }
      draw();
    };
  }

  function renderPower(bloc) {
    return function (el, ctx) {
      var t = ctx.data['v' + bloc] || (ctx.data['v' + bloc] = {});
      el.innerHTML = '<p>Remets la pile, passe l\'interrupteur sur ON et observe. Puis mesure les tensions attendues, et coupe avant de passer au bloc suivant.</p><div id="pc"></div><div id="state"></div><div id="m"></div><div id="list"></div>';
      powerControls(el.querySelector('#pc'), function () { m.refresh(); draw(); });
      var m = RA.meter(el.querySelector('#m'), {
        points: blocTerms(bloc),
        measure: function (mode, a, b) { return RA.measure(W(), mode, a, b, {}); },
        onMeasure: function (mode, a, b, r) {
          if (mode !== 'V') return;
          BLOCS[bloc].volts.forEach(function (x, i) { if (x.a === a && x.b === b && r.val >= x.min && r.val <= x.max) t[i] = true; });
          ctx.save(); draw();
        }
      });
      ctx.hint(el, 'Mode V⎓, pointe rouge sur la borne à mesurer, pointe noire sur un GND.');
      function draw() {
        var s = RA.solve(W(), {}), c = C();
        el.querySelector('#state').innerHTML = '<p class="small">Observation : LED rouge du L298N ' + (s.reg > 4 ? 'allumée' : 'éteinte') +
          (bloc !== 'puissance' ? ' — LED d\'alimentation de l\'ESP32 ' + (s.esp ? 'allumée' : 'éteinte') : '') + '.</p>';
        var vs = BLOCS[bloc].volts, n = vs.filter(function (x, i) { return t[i]; }).length;
        var html = '<p>Tensions correctes relevées : ' + n + ' / ' + vs.length + '</p>';
        if (ctx.help === 0) html += '<ul>' + vs.map(function (x, i) { return '<li>' + (t[i] ? '✓ ' : '○ ') + RA.esc(x.t) + '</li>'; }).join('') + '</ul>';
        if (n === vs.length && !c.sw) html += '<p class="ok-msg">Tensions correctes et alimentation coupée.</p><button type="button" class="btn" id="vDone">Étape suivante</button>';
        else if (n === vs.length) html += '<p>Coupe l\'interrupteur pour terminer.</p>';
        el.querySelector('#list').innerHTML = html;
        var b = el.querySelector('#vDone');
        if (b) b.onclick = function () { ctx.log('Phase 4 : bloc ' + bloc + ' mis sous tension et mesuré.', 'ok'); ctx.complete(); };
      }
      draw();
    };
  }

  var steps = [{ id: 'lecon', title: 'Méthode et schéma', html: LESSON }];
  ORDER.forEach(function (b) {
    steps.push({ id: 'w' + b, title: 'Bloc ' + b + ' : câbler', render: renderWire(b) });
    steps.push({ id: 'c' + b, title: 'Bloc ' + b + ' : continuité', render: renderControl(b) });
    steps.push({ id: 'p' + b, title: 'Bloc ' + b + ' : sous tension', render: renderPower(b) });
  });
  steps.push({ id: 'quiz', title: 'Quiz de validation', html: '<p>7 questions, au moins 6 bonnes réponses.</p>', quiz: QUIZ, pass: 0.8 });

  RA.definePhase(4, { steps: steps });
})();

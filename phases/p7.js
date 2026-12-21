/* Robot Academy — Phase 7 : Tests et calibration (roues en l'air, moniteur série, moteurs, vitesse minimale,
   équilibrage, terrain 2D). Partie 1 : DONNÉES. Partie 2 : LOGIQUE. RA.bench est réutilisé en phase 8. */
(function () {
  'use strict';

  /* ============================ DONNÉES ============================ */

  var LESSON = `
<p>Le robot est câblé et programmé. Avant de le poser par terre, on le teste <strong>roues en l'air</strong> : posé sur une boîte ou un rouleau de ruban adhésif, les roues ne touchent rien. S'il démarre d'un coup, il ne tombe pas de la table.</p>
<h3>Ordre des essais</h3>
<ol>
<li><strong>Moniteur série</strong> : l'ESP32 démarre-t-elle ? Le capteur mesure-t-il ?</li>
<li><strong>Moteurs un par un</strong> : chaque roue tourne-t-elle, et dans le bon sens ?</li>
<li><strong>Vitesse minimale</strong> : en dessous d'une certaine valeur de PWM, un moteur bourdonne sans tourner.</li>
<li><strong>Équilibrage</strong> : deux moteurs « identiques » ne tournent jamais exactement à la même vitesse ; on corrige avec TRIM_G et TRIM_D.</li>
<li><strong>Terrain d'essai</strong> : pilotage, arrêt automatique devant un obstacle, lumière et klaxon.</li>
</ol>
<h3>Quand ça ne marche pas</h3>
<p>Chaque étape a un <strong>atelier</strong> : interrupteur, câble USB, multimètre, et les réparations possibles (remplacer un fil, ressouder un moteur, inverser deux fils de moteur, changer les piles). Personne ne te dira quelle est la panne : <strong>observe, mesure, puis répare</strong>. Une réparation se fait hors tension.</p>
<details class="guide"><summary>Méthode de diagnostic</summary>
<p>Pars du symptôme et remonte le chemin du courant ou du signal : alimentation (piles, 12V, 5V, VIN) → commande (GPIO, IN1…IN4, ENA/ENB) → sortie (OUT1…OUT4) → moteur. En tension, mesure entre le point et GND. Hors tension, teste les fils en continuité, une pointe à chaque bout.</p></details>`;

  var QUIZ = [
    { q: 'Pourquoi tester d\'abord roues en l\'air ?', c: ['Pour économiser les piles', 'Pour que le robot ne parte pas d\'un coup et ne tombe pas', 'Parce que le capteur ne marche pas au sol', 'Pour aller plus vite'], a: 1 },
    { q: 'Le moniteur série affiche des caractères illisibles. Cause probable ?', c: ['Câble USB défectueux', 'Vitesse du moniteur différente de Serial.begin (115200)', 'Capteur débranché', 'Piles faibles'], a: 1 },
    { q: 'Le moniteur affiche « Brownout detector was triggered » quand les moteurs démarrent. Cause probable ?', c: ['Programme faux', 'Tension qui s\'effondre : piles faibles ou mauvais contact d\'alimentation', 'Capteur mal câblé', 'Mauvais port'], a: 1 },
    { q: 'Commande F : la roue gauche recule, la droite avance. Que fais-tu ?', c: ['Je change le programme', 'J\'inverse les deux fils du moteur gauche sur le bornier, hors tension', 'Je change les piles', 'J\'inverse IN1 et IN3'], a: 1 },
    { q: 'Le capteur affiche toujours « hors de portée », même avec un obstacle à 20 cm. Que vérifies-tu ?', c: ['Le Bluetooth', 'L\'alimentation du capteur (VCC/GND), les fils TRIG et ECHO, le pont diviseur', 'Les moteurs', 'Le port USB'], a: 1 },
    { q: 'Avec VITESSE = 60, les moteurs bourdonnent sans tourner. Pourquoi ?', c: ['Ils sont grillés', 'La tension moyenne est trop faible pour vaincre les frottements', 'La PWM est cassée', 'Le cavalier ENA est en place'], a: 1 },
    { q: 'Le robot dérive vers la droite. Le moteur gauche est donc…', c: ['plus lent', 'plus rapide : on baisse TRIM_G ou on monte TRIM_D', 'débranché', 'inversé'], a: 1, why: 'Si la roue gauche va plus vite, le robot tourne vers la droite.' },
    { q: 'Tu as changé TRIM_G dans le programme mais le robot dérive toujours pareil. Pourquoi ?', c: ['Le trim ne sert à rien', 'Le programme n\'a pas été retéléversé', 'Les piles sont neuves', 'Le capteur est trop loin'], a: 1 }
  ];

  var OBST = [{ k: 'none', t: 'Rien devant le capteur' }, { k: 80, t: 'Main à 80 cm' }, { k: 30, t: 'Main à 30 cm' }, { k: 12, t: 'Main à 12 cm' }];

  /* Terrain : murs et obstacles en cm (x, y, largeur, hauteur). */
  var MAP = { w: 300, h: 200, obst: [[120, 0, 15, 120], [200, 80, 15, 120], [55, 95, 30, 30]], flag: [255, 15, 35, 35] };

  /* ============================ LOGIQUE ============================ */

  function S() { return RA.state(); }
  function W() { return RA.world(); }
  function C() { return S().circuit; }
  function data() { return S().pdata[7] || (S().pdata[7] = {}); }
  function needP4(cb) { RA.loadPhase(4, cb); } // les outils de câblage sont dans p4.js

  var GPIO = { F: [1, 0, 1, 0], B: [0, 1, 0, 1], L: [0, 1, 1, 0], R: [1, 0, 0, 1], S: [0, 0, 0, 0] };

  /* Ce que fait chaque roue pour une commande. dG, dD : rapport cyclique (0..1) envoyé sur ENA / ENB. */
  function drive(Wd, cmd, dG, dD) {
    var c = Wd.c, g = GPIO[cmd] || GPIO.S;
    var s = RA.solve(Wd, { load: 'run', gpio: c.fw ? { D26: g[0], D27: g[1], D14: g[2], D25: g[3], D32: dG, D33: dD, D5: 0, D4: 0, D23: 0 } : null });
    var inv = RA.activeFault(Wd, 'moteur_inverse'), sw = c.swapM || {};
    var out = { s: s, esp: s.esp, brownout: s.brownout };
    ['G', 'D'].forEach(function (k) {
      var v = s.motor(k), eff = Math.abs(v) * c.gain[k], sign = v >= 0 ? 1 : -1;
      if (!!(inv && inv.moteur === k) !== !!sw[k]) sign = -sign;
      var turn = eff > c.vstart[k];
      out[k] = { v: v, turn: turn, hum: !turn && eff > 0.4, dir: turn ? sign : 0, speed: turn ? 55 * (eff - c.vstart[k]) / 7 : 0 };
    });
    return out;
  }

  /* Le capteur renvoie-t-il une mesure exploitable à l'ESP32 ? */
  function sensorOK(Wd) {
    var s = RA.solve(Wd, { echo: true, gpio: { D5: 1 } }), u = RA.links(Wd);
    return s.esp && !s.brownout && s.hc && u.find('H:TRIG') === u.find('E:D5') && s.d18 >= 2.475; // seuil haut ≈ 0,75 × 3,3 V [à vérifier dans la fiche technique ESP32]
  }

  function wheelTxt(w) {
    if (w.turn) return w.dir > 0 ? 'tourne vers l\'avant' : 'tourne vers l\'arrière';
    return w.hum ? 'bourdonne sans tourner' : 'ne bouge pas';
  }

  /* Atelier : alimentation, multimètre, réparations. onChange est appelé après chaque action. */
  function workshop(el, ctx, onChange) {
    needP4(function () {
      el.innerHTML = '<details class="atelier"' + (ctx.data.open ? ' open' : '') + '><summary>Atelier : alimentation, multimètre, réparations</summary>' +
        '<div class="power" id="wsPow"></div><p><button type="button" class="btn ghost" id="wsUsb"></button></p><div id="wsMeter"></div><h3>Réparations (hors tension)</h3><div id="wsRep"></div></details>';
      el.querySelector('details').ontoggle = function () { ctx.data.open = this.open; ctx.save(); };
      function changed() { drawUsb(); drawRep(); m.refresh(); if (onChange) onChange(); }
      RA.wiring.powerControls(el.querySelector('#wsPow'), changed);
      var usb = el.querySelector('#wsUsb');
      function drawUsb() { usb.textContent = C().usb ? 'Débrancher le câble USB' : 'Brancher le câble USB (Mac)'; }
      usb.onclick = function () {
        C().usb = !C().usb; RA.log('Câble USB ' + (C().usb ? 'branché' : 'débranché') + '.');
        if (C().usb) RA.powerCheck(W());
        RA.save(); changed();
      };
      var m = RA.meter(el.querySelector('#wsMeter'), {
        points: Object.keys(RA.TERMS),
        measure: function (mode, a, b) { return RA.measure(W(), mode, a, b, ctx.gpio ? ctx.gpio() : {}); },
        onMeasure: function (mode, a, b, r) { if (!r.live) RA.log('Phase 7 : mesure ' + mode + ' ' + RA.TERMS[a].label + ' / ' + RA.TERMS[b].label + ' = ' + r.txt + '.'); }
      });
      function off() {
        if (!C().sw && !C().usb) return true; // piles coupées par l'interrupteur et USB débranché
        RA.log('Réparation refusée : le circuit est sous tension.', 'warn');
        el.querySelector('#wsRep').insertAdjacentHTML('afterbegin', '<p class="bad-msg">Coupe d\'abord l\'alimentation (interrupteur OFF et USB débranché).</p>');
        return false;
      }
      function drawRep() {
        var wires = C().wires.slice().sort(function (a, b) { return a.n - b.n; });
        el.querySelector('#wsRep').innerHTML =
          '<p><button type="button" class="btn small ghost" data-sold="G">Ressouder le moteur gauche</button> <button type="button" class="btn small ghost" data-sold="D">Ressouder le moteur droit</button> ' +
          '<button type="button" class="btn small ghost" data-swap="G">Inverser les 2 fils du moteur gauche</button> <button type="button" class="btn small ghost" data-swap="D">Inverser les 2 fils du moteur droit</button> ' +
          '<button type="button" class="btn small ghost" id="wsCells">Mettre 6 piles neuves (' + RA.eur(RA.PARTS.piles.prix) + ')</button></p>' +
          '<details><summary>Remplacer un fil Dupont (' + wires.length + ' fils)</summary><ol class="wires">' + wires.map(function (w, i) {
            return '<li>n°' + w.n + ' : ' + RA.esc(RA.TERMS[w.a].label) + ' ↔ ' + RA.esc(RA.TERMS[w.b].label) + ' <button type="button" class="link" data-rp="' + i + '">remplacer</button></li>';
          }).join('') + '</ol></details>';
        el.querySelectorAll('[data-rp]').forEach(function (b) { b.onclick = function () { if (off()) { RA.wiring.replaceWire(wires[+b.getAttribute('data-rp')]); changed(); } }; });
        el.querySelectorAll('[data-sold]').forEach(function (b) {
          b.onclick = function () {
            if (!off()) return;
            var k = b.getAttribute('data-sold'), f = RA.activeFault(W(), 'soudure_froide');
            RA.log('Moteur ' + (k === 'G' ? 'gauche' : 'droit') + ' ressoudé.', 'info');
            if (f && f.moteur === k) { S().found[f.id] = true; RA.log('La soudure était froide (terne, en boule) : panne réparée.', 'ok'); }
            RA.save(); changed();
          };
        });
        el.querySelectorAll('[data-swap]').forEach(function (b) {
          b.onclick = function () {
            if (!off()) return;
            var k = b.getAttribute('data-swap'), f = RA.activeFault(W(), 'moteur_inverse'), c = C();
            c.swapM = c.swapM || {};
            if (f && f.moteur === k) { S().found[f.id] = true; RA.log('Fils du moteur ' + (k === 'G' ? 'gauche' : 'droit') + ' inversés sur le bornier : il était monté à l\'envers.', 'ok'); }
            else { c.swapM[k] = !c.swapM[k]; RA.log('Fils du moteur ' + (k === 'G' ? 'gauche' : 'droit') + ' inversés sur le bornier.'); }
            RA.save(); changed();
          };
        });
        el.querySelector('#wsCells').onclick = function () {
          if (!off()) return;
          var st = S(), f = RA.activeFault(W(), 'pile_faible');
          st.budget.repl = Math.round((st.budget.repl + RA.PARTS.piles.prix) * 100) / 100;
          C().cellV = C().cellV.map(function () { return Math.round((1.57 + Math.random() * 0.06) * 1000) / 1000; });
          if (f) st.found[f.id] = true;
          RA.log('6 piles neuves achetées et mises en place (' + RA.eur(RA.PARTS.piles.prix) + ').' + (f ? ' La pile faible a disparu du coupleur.' : ''), f ? 'ok' : 'info');
          RA.renderHeader(); RA.save(); changed();
        };
      }
      drawUsb(); drawRep();
    });
  }

  function needFw(el, ctx) {
    if (C().fw) return false;
    el.innerHTML = '<p class="bad-msg">Aucun programme dans l\'ESP32 : termine d\'abord la phase 5 (téléversement).</p>';
    return true;
  }

  /* ---- Étape : moniteur série ---- */
  function renderSerial(el, ctx) {
    var d = data(), obst = d.obst || 'none', baud = d.baud || '9600', lines = [];
    ctx.hint(el, 'Choisis 115200 bauds, la vitesse écrite dans Serial.begin(). Branche le câble USB : il suffit pour l\'ESP32 et le capteur ? Non : le capteur est alimenté par le 5V du L298N, donc par les piles.');
    var box = document.createElement('div'), ws = document.createElement('div');
    el.appendChild(box); el.appendChild(ws);
    if (needFw(box, ctx)) return;
    var timer = null;
    function garble(t) { return t.replace(/./g, function () { return '�ÿ#x~¿'.charAt(Math.floor(Math.random() * 6)); }); }
    function tick() {
      var Wd = W(), s = RA.solve(Wd, { gpio: { D5: 0 } });
      if (!box.isConnected) { clearInterval(timer); return; }
      if (!C().usb) { lines = []; draw('(le moniteur série attend : aucune carte reliée au Mac)'); return; }
      var add = [];
      if (s.brownout) add = ['Brownout detector was triggered', 'ets Jul 29 2019 12:21:46', 'rst:0xc (SW_CPU_RESET),boot:0x13 (SPI_FAST_FLASH_BOOT)'];
      else if (!s.esp) add = [];
      else if (!d.booted) { add = ['ets Jul 29 2019 12:21:46', 'rst:0x1 (POWERON_RESET),boot:0x13 (SPI_FAST_FLASH_BOOT)', 'Robot pret, en attente d\'une connexion BLE']; d.booted = true; }
      else {
        var ok = sensorOK(Wd);
        if (obst === 'none' || !ok) add = ['Distance : hors de portee'];
        else { add = ['Distance : ' + Math.max(2, Math.round(obst + (Math.random() - 0.5) * 2)) + ' cm']; }
        if (ok && obst !== 'none') { d.okObs = d.okObs || {}; d.okObs[obst] = true; }
      }
      if (s.brownout) d.booted = false;
      add.forEach(function (l) { lines.push(baud === '115200' ? l : garble(l)); });
      lines = lines.slice(-14);
      draw();
    }
    function draw(msg) {
      var okN = d.okObs ? Object.keys(d.okObs).length : 0;
      box.innerHTML = '<div class="ide"><div class="ide-bar"><strong>Moniteur série</strong> <select id="baud">' + ['9600', '115200'].map(function (b) { return '<option' + (b === baud ? ' selected' : '') + '>' + b + '</option>'; }).join('') + '</select> bauds</div>' +
        '<pre class="console">' + RA.esc(msg || lines.join('\n')) + '</pre></div>' +
        '<p>Devant le capteur : ' + OBST.map(function (o) { return '<button type="button" class="btn small ' + (o.k === obst ? '' : 'ghost') + '" data-o="' + o.k + '">' + o.t + '</button>'; }).join(' ') + '</p>' +
        '<p class="small">Distances correctement lues : ' + okN + ' / 3</p>' +
        (okN >= 3 ? '<p><button type="button" class="btn" id="sDone">Le capteur fonctionne : étape suivante</button></p>' : '');
      box.querySelector('#baud').onchange = function () { baud = d.baud = this.value; RA.log('Phase 7 : moniteur série réglé sur ' + baud + ' bauds.'); RA.save(); lines = []; };
      box.querySelectorAll('[data-o]').forEach(function (b) { b.onclick = function () { var v = b.getAttribute('data-o'); obst = d.obst = v === 'none' ? v : +v; RA.save(); draw(); }; });
      var dn = box.querySelector('#sDone');
      if (dn) dn.onclick = function () { clearInterval(timer); ctx.log('Phase 7 : moniteur série et capteur vérifiés.', 'ok'); ctx.complete(); };
    }
    workshop(ws, ctx, function () { if (!C().usb) d.booted = false; });
    draw('(clique sur « Atelier » pour brancher l\'USB et mettre sous tension)');
    timer = setInterval(tick, 500);
  }

  /* ---- Étape : moteurs un par un ---- */
  function renderMotors(el, ctx) {
    var d = data(), box = document.createElement('div'), ws = document.createElement('div');
    d.tests = d.tests || {};
    ctx.hint(el, 'Interrupteur sur ON. Teste chaque roue dans les deux sens. Une roue qui tourne à l\'envers dans les deux cas : inverse ses deux fils. Une roue qui ne bouge pas : mesure la tension entre ses deux cosses pendant le test.');
    el.appendChild(box); el.appendChild(ws);
    if (needFw(box, ctx)) return;
    var last = null, held = null;
    ctx.gpio = function () { return held || {}; };
    function test(side, dir) {
      var cmd = side === 'G' ? (dir > 0 ? 'F' : 'B') : (dir > 0 ? 'F' : 'B'), duty = 1;
      var r = drive(W(), cmd, side === 'G' ? duty : 0, side === 'D' ? duty : 0);
      var g = GPIO[cmd];
      held = { D26: g[0], D27: g[1], D14: g[2], D25: g[3], D32: side === 'G' ? duty : 0, D33: side === 'D' ? duty : 0 };
      var w = r[side], nom = side === 'G' ? 'gauche' : 'droite';
      var txt = !r.esp ? (r.brownout ? 'L\'ESP32 redémarre en boucle (la LED de la carte clignote), la roue donne des à-coups.' : 'Rien : l\'ESP32 n\'est pas alimentée.') : 'Roue ' + nom + ' : ' + wheelTxt(w) + '.';
      d.tests[side + dir] = w.turn ? w.dir : 0;
      last = '<p><strong>Test roue ' + nom + ' ' + (dir > 0 ? 'en avant' : 'en arrière') + '</strong> → ' + txt + '</p>';
      RA.log('Phase 7 : test moteur ' + nom + ' ' + (dir > 0 ? 'avant' : 'arrière') + ' — ' + txt);
      RA.save(); draw();
    }
    function allOk() {
      return ['G', 'D'].every(function (k) { return d.tests[k + '1'] === 1 && d.tests[k + '-1'] === -1; });
    }
    function draw() {
      box.innerHTML = '<p>Commande de test : seule la roue choisie reçoit de la PWM (255 = maximum).</p><p>' +
        [['G', 1, 'Roue gauche en avant'], ['G', -1, 'Roue gauche en arrière'], ['D', 1, 'Roue droite en avant'], ['D', -1, 'Roue droite en arrière']].map(function (t) {
          return '<button type="button" class="btn small" data-t="' + t[0] + ':' + t[1] + '">' + t[2] + '</button>';
        }).join(' ') + ' <button type="button" class="btn small ghost" id="stop">Stop</button></p>' + (last || '') +
        (allOk() ? '<p class="ok-msg">Les deux roues tournent, dans le bon sens.</p><p><button type="button" class="btn" id="mDone">Étape suivante</button></p>' : '');
      box.querySelectorAll('[data-t]').forEach(function (b) { b.onclick = function () { var x = b.getAttribute('data-t').split(':'); test(x[0], +x[1]); }; });
      box.querySelector('#stop').onclick = function () { held = null; last = '<p>Moteurs arrêtés.</p>'; draw(); };
      var dn = box.querySelector('#mDone');
      if (dn) dn.onclick = function () { ctx.log('Phase 7 : moteurs testés un par un.', 'ok'); ctx.complete(); };
    }
    workshop(ws, ctx, function () { d.tests = {}; last = '<p class="small">Quelque chose a changé : refais les quatre tests.</p>'; draw(); });
    draw();
  }

  /* PWM minimale qui fait tourner une roue (recherche par dichotomie sur le modèle). */
  function minPwm(side) {
    var lo = 0, hi = 255;
    while (hi - lo > 1) {
      var m = (lo + hi) >> 1, r = drive(W(), 'F', side === 'G' ? m / 255 : 0, side === 'D' ? m / 255 : 0);
      if (r[side].turn) hi = m; else lo = m;
    }
    return hi;
  }

  /* ---- Étape : vitesse minimale de démarrage ---- */
  function renderVmin(el, ctx) {
    var d = data(), box = document.createElement('div'), ws = document.createElement('div'), pwm = d.pwm || 120, side = 'G', obs = '';
    ctx.hint(el, 'Descends la PWM jusqu\'à ce que la roue s\'arrête, puis remonte de 1 en 1 : la première valeur où elle tourne est le minimum. Fais-le pour chaque roue.');
    el.appendChild(box); el.appendChild(ws);
    if (needFw(box, ctx)) return;
    function draw(fb) {
      box.innerHTML = '<p>Roue : <button type="button" class="btn small ' + (side === 'G' ? '' : 'ghost') + '" data-s="G">gauche</button> <button type="button" class="btn small ' + (side === 'D' ? '' : 'ghost') + '" data-s="D">droite</button></p>' +
        '<p>PWM : ' + [-10, -1].map(function (x) { return '<button type="button" class="btn small ghost" data-p="' + x + '">' + x + '</button>'; }).join(' ') +
        ' <strong class="num">' + pwm + '</strong> ' + [1, 10].map(function (x) { return '<button type="button" class="btn small ghost" data-p="' + x + '">+' + x + '</button>'; }).join(' ') +
        ' <button type="button" class="btn small" id="go">Essayer</button></p><p>' + obs + '</p>' +
        '<p>Minimum noté : gauche <input type="number" id="mG" min="0" max="255" value="' + (d.minG || '') + '"> droite <input type="number" id="mD" min="0" max="255" value="' + (d.minD || '') + '"> ' +
        '<button type="button" class="btn small" id="chk">Valider mes valeurs</button></p><div>' + (fb || '') + '</div>';
      box.querySelectorAll('[data-s]').forEach(function (b) { b.onclick = function () { side = b.getAttribute('data-s'); obs = ''; draw(); }; });
      box.querySelectorAll('[data-p]').forEach(function (b) { b.onclick = function () { pwm = Math.max(0, Math.min(255, pwm + (+b.getAttribute('data-p')))); d.pwm = pwm; draw(); }; });
      box.querySelector('#go').onclick = function () {
        var r = drive(W(), 'F', side === 'G' ? pwm / 255 : 0, side === 'D' ? pwm / 255 : 0);
        obs = 'PWM ' + pwm + ' → roue ' + (side === 'G' ? 'gauche' : 'droite') + ' : ' + (r.esp ? wheelTxt(r[side]) : 'rien (ESP32 non alimentée ou qui redémarre)') + '.';
        draw();
      };
      box.querySelector('#chk').onclick = function () {
        var g = +box.querySelector('#mG').value, dd = +box.querySelector('#mD').value, tg = minPwm('G'), td = minPwm('D');
        d.minG = g; d.minD = dd; RA.save();
        var ok = Math.abs(g - tg) <= 3 && Math.abs(dd - td) <= 3;
        RA.log('Phase 7 : vitesse minimale notée — gauche ' + g + ', droite ' + dd + (ok ? ' (correct).' : ' (imprécis).'), ok ? 'ok' : 'warn');
        if (!ok) return draw('<p class="bad-msg">Au moins une valeur est à plus de 3 du vrai seuil. Refais l\'essai de 1 en 1 autour de la valeur.</p>');
        var v = RA.state().params.vitesse, low = v < Math.max(tg, td) + 30;
        draw('<p class="ok-msg">Mesures justes : gauche ' + tg + ', droite ' + td + '.</p>' + (low ? '<p class="bad-msg">Ta VITESSE (' + v + ') est trop proche de ces minimums : avec des piles qui baissent, le robot calera. Reviens en phase 6 pour l\'augmenter.</p>' : '<p>VITESSE = ' + v + ' laisse une marge suffisante.</p><p><button type="button" class="btn" id="vDone">Étape suivante</button></p>'));
        var dn = box.querySelector('#vDone');
        if (dn) dn.onclick = ctx.complete;
      };
    }
    workshop(ws, ctx, function () { obs = ''; draw(); });
    draw();
  }

  /* Vitesses en cm/s des deux roues pour la commande cmd, avec le programme téléversé (fw). */
  function speeds(Wd, cmd) {
    var fw = Wd.c.fw, clamp = function (x) { return Math.max(0, Math.min(255, x)); };
    var r = drive(Wd, cmd, clamp(fw.vitesse + fw.trimG) / 255, clamp(fw.vitesse + fw.trimD) / 255);
    return { G: r.G.dir * r.G.speed, D: r.D.dir * r.D.speed, r: r };
  }

  /* Dérive latérale en cm après 2 m en ligne droite (voie entre roues ≈ 13 cm [à vérifier sur ton châssis]). */
  function drift(Wd) {
    var v = speeds(Wd, 'F');
    if (v.G <= 0 || v.D <= 0) return null;
    var rel = (v.G - v.D) / ((v.G + v.D) / 2);
    return 200 * 200 * rel / (2 * 13) + (Math.random() - 0.5) * 4;
  }

  /* ---- Étape : équilibrage ---- */
  function renderTrim(el, ctx) {
    var box = document.createElement('div'), up = document.createElement('div'), ws = document.createElement('div'), p = RA.state().params, res = '';
    ctx.hint(el, 'Le robot dérive à droite : la roue gauche va trop vite, baisse TRIM_G (ou monte TRIM_D). Puis retéléverse : sans ça, rien ne change. Objectif : moins de 15 cm sur 2 m.');
    el.appendChild(box); el.appendChild(up); el.appendChild(ws);
    if (needFw(box, ctx)) return;
    function draw() {
      var fw = C().fw;
      box.innerHTML = '<p>Dans le programme : TRIM_G <button type="button" class="btn small ghost" data-t="trimG:-1">−1</button> <strong>' + p.trimG + '</strong> <button type="button" class="btn small ghost" data-t="trimG:1">+1</button>' +
        ' &nbsp; TRIM_D <button type="button" class="btn small ghost" data-t="trimD:-1">−1</button> <strong>' + p.trimD + '</strong> <button type="button" class="btn small ghost" data-t="trimD:1">+1</button></p>' +
        '<p class="small">Dans l\'ESP32 (dernier téléversement) : TRIM_G = ' + fw.trimG + ', TRIM_D = ' + fw.trimD + ', VITESSE = ' + fw.vitesse + ', SEUIL_CM = ' + fw.seuil + '.</p>' +
        '<p><button type="button" class="btn" id="run">Essai au sol : 2 m tout droit</button></p>' + res;
      box.querySelectorAll('[data-t]').forEach(function (b) {
        b.onclick = function () { var x = b.getAttribute('data-t').split(':'); p[x[0]] = Math.max(-40, Math.min(40, p[x[0]] + (+x[1]))); RA.save(); draw(); };
      });
      box.querySelector('#run').onclick = function () {
        var dr = drift(W()), sp = speeds(W(), 'F');
        if (dr === null) res = '<p class="bad-msg">Le robot ne part pas droit devant : roue gauche ' + wheelTxt(sp.r.G) + ', roue droite ' + wheelTxt(sp.r.D) + '. Retourne aux tests moteurs.</p>';
        else {
          var ok = Math.abs(dr) < 15, x = 150 + Math.max(-140, Math.min(140, dr * 2));
          res = '<svg class="scene" viewBox="0 0 300 220"><line x1="150" y1="210" x2="150" y2="10" stroke="#999" stroke-dasharray="4 4"/><path d="M150 210 Q150 110 ' + x + ' 10" fill="none" stroke="#c2410c" stroke-width="3"/><text x="155" y="205" font-size="11">départ</text></svg>' +
            '<p class="' + (ok ? 'ok-msg' : 'bad-msg') + '">Dérive après 2 m : ' + Math.abs(dr).toFixed(0) + ' cm vers la ' + (dr > 0 ? 'droite' : 'gauche') + '.</p>';
          RA.log('Phase 7 : essai 2 m — dérive ' + Math.abs(dr).toFixed(0) + ' cm vers la ' + (dr > 0 ? 'droite' : 'gauche') + ' (TRIM_G ' + C().fw.trimG + ', TRIM_D ' + C().fw.trimD + ').', ok ? 'ok' : 'info');
          if (ok) res += '<p><button type="button" class="btn" id="tDone">Le robot roule droit : étape suivante</button></p>';
        }
        draw();
        var dn = box.querySelector('#tDone');
        if (dn) dn.onclick = ctx.complete;
      };
    }
    var st = S().pdata[5] || {};
    up.innerHTML = '<h3>Retéléverser</h3>';
    var con = document.createElement('div'); up.appendChild(con);
    RA.loadPhase(5, function () {
      RA.ide.upload(con, { W: W(), st: { core: st.core, board: st.board, port: st.port, cable: st.cable, plugged: true }, help: ctx.help, label: 'Phase 7 : téléversement',
        onSuccess: function () { RA.log('Nouveaux réglages dans l\'ESP32.'); draw(); } });
      var b = con.querySelector('#upBtn');
      b.addEventListener('click', function () { C().usb = true; RA.powerCheck(W()); }, true);
    });
    workshop(ws, ctx, draw);
    draw();
  }

  /* ---- Étape : terrain d'essai (canvas 2D) ---- */
  function renderField(el, ctx) {
    var box = document.createElement('div'), ws = document.createElement('div');
    ctx.hint(el, 'Conduis jusqu\'au drapeau. Fonce au moins une fois tout droit vers un mur pour vérifier l\'arrêt automatique. Clavier : flèches ou Z Q S D (le robot roule tant que la touche est enfoncée), espace = stop, W = lumière, H = klaxon. Les boutons, eux, restent actifs jusqu\'à Stop, comme les commandes Bluetooth.');
    el.appendChild(box); el.appendChild(ws);
    if (needFw(box, ctx)) return;
    box.innerHTML = '<canvas id="fld" width="600" height="400" tabindex="0" aria-label="Terrain d\'essai vu de dessus"></canvas>' +
      '<div class="pad"><button type="button" class="btn" data-c="F">▲ Avancer</button><button type="button" class="btn" data-c="L">◀ Gauche</button><button type="button" class="btn danger" data-c="S">■ Stop</button><button type="button" class="btn" data-c="R">Droite ▶</button><button type="button" class="btn" data-c="B">▼ Reculer</button></div>' +
      '<p><button type="button" class="btn ghost" data-c="W">Lumière</button> <button type="button" class="btn ghost" data-c="H">Klaxon</button> <button type="button" class="btn ghost" id="reset">Replacer le robot au départ</button></p>' +
      '<p id="fmsg" class="small"></p>';
    var cv = box.querySelector('#fld'), g = cv.getContext('2d'), msg = box.querySelector('#fmsg'), k = 2; // 2 px par cm
    var rob, cmd = 'S', light = false, horn = 0, stops = 0, reached = false, lastSense = 0, dist = -1, sens = sensorOK(W()), sp = null;
    function reset() { rob = { x: 30, y: 170, a: 0 }; cmd = 'S'; sp = null; }
    reset();
    function say(t, cls) { msg.textContent = t; msg.className = cls || 'small'; }
    function hit(x, y) {
      if (x < 6 || y < 6 || x > MAP.w - 6 || y > MAP.h - 6) return true;
      return MAP.obst.some(function (o) { return x > o[0] - 6 && x < o[0] + o[2] + 6 && y > o[1] - 6 && y < o[1] + o[3] + 6; });
    }
    function sonar() { // distance mesurée par le capteur (cône étroit ≈ ±15°, portée 400 cm)
      var best = -1;
      [-0.26, 0, 0.26].forEach(function (da) {
        for (var d = 2; d < 400; d += 1) {
          var x = rob.x + Math.cos(rob.a + da) * (d + 8), y = rob.y + Math.sin(rob.a + da) * (d + 8);
          var wall = x < 0 || y < 0 || x > MAP.w || y > MAP.h || MAP.obst.some(function (o) { return x > o[0] && x < o[0] + o[2] && y > o[1] && y < o[1] + o[3]; });
          if (wall) { if (best < 0 || d < best) best = d; break; }
        }
      });
      return best;
    }
    function send(c) {
      if (c === 'W') { light = !light; RA.log('Terrain : lumière ' + (light ? 'allumée' : 'éteinte') + '.'); return; }
      if (c === 'H') { horn = 300; RA.beep(2300, 300); RA.log('Terrain : klaxon.'); return; } // fréquence d'un buzzer actif courant ≈ 2,3 kHz [à vérifier]
      if (c === 'F' && sens && dist > 0 && dist < C().fw.seuil) { say('Commande F refusée : obstacle à ' + dist + ' cm (le robot répond OBSTACLE).', 'bad-msg'); return; }
      cmd = c; sp = c === 'S' ? null : speeds(W(), c);
      if (sp && !sp.r.esp) { say(sp.r.brownout ? 'L\'ESP32 redémarre à chaque démarrage des moteurs (brownout).' : 'L\'ESP32 n\'est pas alimentée : interrupteur ?', 'bad-msg'); cmd = 'S'; sp = null; }
    }
    box.querySelectorAll('[data-c]').forEach(function (b) { b.onclick = function () { send(b.getAttribute('data-c')); cv.focus(); }; });
    box.querySelector('#reset').onclick = function () { reset(); say('Robot replacé au départ.'); };
    var KEYS = { ArrowUp: 'F', ArrowDown: 'B', ArrowLeft: 'L', ArrowRight: 'R', ' ': 'S', z: 'F', w: 'W', s: 'B', q: 'L', a: 'L', d: 'R', h: 'H' };
    cv.addEventListener('keydown', function (e) {
      var c = KEYS[e.key] || KEYS[e.key.toLowerCase()];
      if (!c) return;
      e.preventDefault();
      if (!e.repeat) send(c);
    });
    cv.addEventListener('keyup', function (e) { // au clavier, le robot roule tant que la touche est enfoncée
      var c = KEYS[e.key] || KEYS[e.key.toLowerCase()];
      if (c && 'FBLR'.indexOf(c) >= 0 && cmd === c) send('S');
    });
    var prev = Date.now(), cv0 = { G: 0, D: 0 };
    function step() {
      if (!cv.isConnected) return;
      var now = Date.now(), dt = Math.min(0.05, (now - prev) / 1000); prev = now;
      if (!C().sw) { if (sp) say('Interrupteur sur OFF : les moteurs ne sont plus alimentés.', 'bad-msg'); cmd = 'S'; sp = null; }
      var vG = sp ? sp.G : 0, vD = sp ? sp.D : 0;
      if (!sp) { // roue libre après l'arrêt : le robot glisse encore un peu tout droit, mais ne pivote plus (les pneus frottent)
        var m = (cv0.G + cv0.D) / 2 * Math.max(0, 1 - dt * 6); cv0 = { G: m, D: m }; vG = vD = m;
      } else { cv0.G = vG; cv0.D = vD; }
      if (now - lastSense >= 60) {
        lastSense = now; dist = sens ? sonar() : -1;
        if (cmd === 'F' && dist > 0 && dist < C().fw.seuil) { cmd = 'S'; sp = null; stops++; say('Arrêt automatique : obstacle à ' + dist + ' cm.', 'ok-msg'); RA.log('Terrain : arrêt automatique à ' + dist + ' cm.', 'ok'); }
      }
      var v = (vG + vD) / 2, w = (vG - vD) / 13;
      var nx = rob.x + Math.cos(rob.a) * v * dt, ny = rob.y + Math.sin(rob.a) * v * dt;
      if (hit(nx, ny)) {
        if (Math.abs(v) > 3) { say('CHOC contre un obstacle !', 'bad-msg'); RA.log('Terrain : choc contre un obstacle à ' + Math.abs(v).toFixed(0) + ' cm/s.', 'warn'); }
        cmd = 'S'; sp = null; cv0 = { G: 0, D: 0 };
      } else { rob.x = nx; rob.y = ny; }
      rob.a += w * dt;
      var f = MAP.flag;
      if (!reached && rob.x > f[0] && rob.x < f[0] + f[2] && rob.y > f[1] && rob.y < f[1] + f[3]) { reached = true; RA.log('Terrain : drapeau atteint.', 'ok'); }
      if (horn > 0) horn -= dt * 1000;
      paint();
      if (reached && stops > 0 && !box.querySelector('#fDone')) {
        box.insertAdjacentHTML('beforeend', '<p class="ok-msg">Drapeau atteint et arrêt automatique vérifié.</p><p><button type="button" class="btn" id="fDone">Étape suivante</button></p>');
        box.querySelector('#fDone').onclick = function () { ctx.log('Phase 7 : essais sur terrain réussis.', 'ok'); ctx.complete(); };
      }
      requestAnimationFrame(step);
    }
    function paint() {
      g.fillStyle = '#efe9dc'; g.fillRect(0, 0, 600, 400);
      g.fillStyle = '#7a5c3a'; MAP.obst.forEach(function (o) { g.fillRect(o[0] * k, o[1] * k, o[2] * k, o[3] * k); });
      var f = MAP.flag; g.strokeStyle = '#15803d'; g.lineWidth = 2; g.strokeRect(f[0] * k, f[1] * k, f[2] * k, f[3] * k); g.fillStyle = '#15803d'; g.fillText('arrivée', f[0] * k + 8, f[1] * k + 40);
      g.save(); g.translate(rob.x * k, rob.y * k); g.rotate(rob.a);
      if (sens) { g.fillStyle = 'rgba(194,65,12,0.12)'; g.beginPath(); g.moveTo(16, 0); g.lineTo(16 + 120, -32); g.lineTo(16 + 120, 32); g.fill(); }
      g.fillStyle = '#1f2b3a'; g.fillRect(-14, -11, 28, 22);
      g.fillStyle = '#444'; g.fillRect(-8, -15, 14, 4); g.fillRect(-8, 11, 14, 4);
      g.fillStyle = light ? '#facc15' : '#7f1d1d'; g.beginPath(); g.arc(10, 0, 4, 0, 7); g.fill();
      g.restore();
      g.fillStyle = '#1f2b3a'; g.font = '13px sans-serif';
      g.fillText('Capteur : ' + (dist > 0 ? dist + ' cm' : 'hors de portée') + '   Seuil : ' + C().fw.seuil + ' cm' + (horn > 0 ? '   BIP !' : ''), 8, 392);
    }
    workshop(ws, ctx, function () { sens = sensorOK(W()); if (sp) sp = speeds(W(), cmd); });
    if (!C().sw) say('Allume l\'interrupteur (atelier, en bas) avant de rouler.');
    requestAnimationFrame(step);
  }

  RA.bench = { drive: drive, sensorOK: sensorOK, speeds: speeds, drift: drift, minPwm: minPwm, workshop: workshop };

  RA.definePhase(7, {
    steps: [
      { id: 'lecon', title: 'Méthode de test', html: LESSON },
      { id: 'serie', title: 'Moniteur série et capteur', render: renderSerial },
      { id: 'moteurs', title: 'Moteurs un par un (roues en l\'air)', render: renderMotors },
      { id: 'vmin', title: 'Vitesse minimale de démarrage', render: renderVmin },
      { id: 'trim', title: 'Équilibrage gauche / droite', render: renderTrim },
      { id: 'terrain', title: 'Terrain d\'essai', render: renderField },
      { id: 'quiz', title: 'Quiz de validation', html: '<p>8 questions, au moins 7 bonnes réponses.</p>', quiz: QUIZ, pass: 0.8 }
    ]
  });
})();

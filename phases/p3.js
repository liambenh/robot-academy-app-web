/* Robot Academy — Phase 3 : Assemblage mécanique.
   Partie 1 : DONNÉES (étapes, choix, défauts, symptômes). Partie 2 : LOGIQUE (montage, essai de roulage, démontage). */
(function () {
  'use strict';

  /* ============================ DONNÉES ============================ */

  var LESSON = `
<p>Le montage mécanique se fait <strong>dans un ordre précis</strong> : certaines pièces cachent les vis des autres. Une erreur ici ne se voit souvent qu'à l'essai : robot qui tire d'un côté, roue qui se détache, capteur qui voit des obstacles imaginaires.</p>
<h3>Avant de commencer</h3>
<ul>
<li>Retire le film protecteur de la plaque acrylique (papier ou plastique collé des deux côtés).</li>
<li>Range la visserie par taille dans la boîte à compartiments : les vis M3 longues servent aux moteurs, les courtes aux entretoises.</li>
<li>L'acrylique est cassant : on serre fermement, mais on ne force pas.</li>
</ul>
<h3>La répartition du poids</h3>
<p>Le robot repose sur trois points : les deux roues motrices et la roue folle. Les roues motrices ont besoin de poids pour accrocher le sol ; la roue folle doit juste suivre. La pièce la plus lourde, le coupleur avec 6 piles (environ 140 g de piles [à vérifier selon la marque]), se place donc près de l'axe des roues motrices, au centre.</p>
<details class="guide"><summary>Pourquoi les moteurs sont-ils montés « en miroir » ?</summary>
<p>Les deux moteurs sont identiques, mais l'un est à gauche et l'autre à droite : on les monte face à face, axes vers l'extérieur. Conséquence : pour avancer, l'un tourne dans le sens horaire et l'autre dans le sens inverse. C'est normal, et on le règle au câblage ou au programme.</p></details>
<p>Pour chaque étape, choisis ce que tu fais. ` + `<span class="small">En mode guidé, une erreur est corrigée tout de suite. Dans les autres modes, tu découvriras les conséquences à l'essai de roulage.</span></p>`;

  /* Chaque étape : choix possibles ; ok = bon geste ; sinon defect = défaut créé. */
  var STEPS = [
    { id: 'supports', t: 'Fixer les supports des moteurs', c: [
      { t: 'Insérer les supports en T dans les fentes prévues, de l\'intérieur vers l\'extérieur de la plaque', ok: true },
      { t: 'Coller les supports à la colle forte, c\'est plus rapide', defect: 'colle' } ] },
    { id: 'sens', t: 'Orienter les moteurs', c: [
      { t: 'Face à face (en miroir) : axes vers l\'extérieur, cosses vers l\'intérieur du châssis', ok: true },
      { t: 'Les deux dans le même sens, comme deux copies', defect: 'axe_dedans' },
      { t: 'Cosses tournées vers l\'extérieur, côté roues', defect: 'cosses_ext' } ] },
    { id: 'vis', t: 'Serrer les vis des moteurs', c: [
      { t: 'Vis longues M3 traversantes avec écrous, serrées fermement sans écraser le carter', ok: true },
      { t: 'Serrer au maximum, jusqu\'à ce que le carter plastique se déforme', defect: 'carter' },
      { t: 'Visser juste de quoi tenir, on resserrera plus tard', defect: 'vis_lache' } ] },
    { id: 'roues', t: 'Monter les roues', c: [
      { t: 'Aligner le méplat de l\'axe avec le trou en D de la roue, puis l\'enfoncer à fond en soutenant le moteur', ok: true },
      { t: 'L\'enfoncer à moitié : elle tient, c\'est suffisant', defect: 'roue_lache' },
      { t: 'Forcer sans regarder le méplat', defect: 'roue_voilee' } ] },
    { id: 'folle', t: 'Monter la roue folle', c: [
      { t: 'Avec les entretoises fournies, pour que la plaque soit à plat', ok: true },
      { t: 'Directement sous la plaque, sans entretoises', defect: 'folle_basse' } ] },
    { id: 'coupleur', t: 'Placer le coupleur de piles', c: [
      { t: 'Au centre, au-dessus ou juste devant l\'axe des roues motrices', ok: true },
      { t: 'Tout au bout, au-dessus de la roue folle', defect: 'poids_folle' },
      { t: 'Sur un côté de la plaque, là où il reste de la place', defect: 'poids_cote' } ] },
    { id: 'cartes', t: 'Fixer l\'ESP32 et le module L298N', c: [
      { t: 'Sur des entretoises, sans aucun métal qui touche le dessous des cartes', ok: true },
      { t: 'Posées à plat sur la plaque, maintenues par une vis métallique sous chaque carte', defect: 'dessous_metal' } ] },
    { id: 'capteur', t: 'Fixer le capteur HC-SR04', c: [
      { t: 'À l\'avant, bien droit et horizontal, rien devant les deux « yeux »', ok: true },
      { t: 'À l\'avant, penché vers le sol pour voir les petits obstacles', defect: 'capteur_sol' },
      { t: 'Un peu en retrait, derrière le bord avant de la plaque', defect: 'capteur_masque' } ] },
    { id: 'fils', t: 'Ranger les fils des moteurs et du coupleur', c: [
      { t: 'Regroupés avec des colliers, loin des roues', ok: true },
      { t: 'Laissés libres, on verra au câblage', defect: 'fils_roue' } ] }
  ];

  /* Défauts : effet sur l'essai (dérive en cm sur 2 m, événement) et symptôme visible. */
  var DEFECTS = {
    colle: { step: 'supports', drift: 0, sym: 'Les supports se décollent dès qu\'on serre les vis : un moteur pend sous le châssis.', ev: 'Un moteur se détache du châssis.' },
    axe_dedans: { step: 'sens', drift: 0, sym: 'Une roue ne peut pas se monter : son axe sort vers l\'intérieur et la roue frotte contre l\'autre moteur.', ev: 'Le robot tourne sur place au lieu d\'avancer.' },
    cosses_ext: { step: 'sens', drift: 0, sym: 'Les cosses des moteurs frottent contre les roues ; un fil de moteur est arraché après quelques tours.', ev: 'Un moteur s\'arrête en route.' },
    carter: { step: 'vis', drift: 18, sym: 'Un moteur force et chauffe : son carter déformé freine les engrenages.', ev: 'Le robot tire d\'un côté.' },
    vis_lache: { step: 'vis', drift: 25, sym: 'Un moteur bouge dans son support : claquements, la direction change à chaque à-coup.', ev: 'Trajectoire en zigzag, dérive variable.' },
    roue_lache: { step: 'roues', drift: 0, sym: 'La roue gauche glisse sur son axe puis se détache.', ev: 'La roue gauche se détache après environ 1 m.' },
    roue_voilee: { step: 'roues', drift: 10, sym: 'La roue est montée de travers sur le méplat : elle est voilée et oscille.', ev: 'Le robot ondule et dérive.' },
    folle_basse: { step: 'folle', drift: 0, sym: 'Le châssis penche vers l\'avant : le capteur vise le sol et l\'arrière frotte sur les bosses.', ev: 'Le capteur voit le sol à 15 cm : arrêts sans obstacle.' },
    poids_folle: { step: 'coupleur', drift: 8, sym: 'Trop de poids sur la roue folle : les roues motrices patinent au démarrage et en virage.', ev: 'Les roues patinent, le robot démarre en crabe.' },
    poids_cote: { step: 'coupleur', drift: 30, sym: 'Tout le poids sur un côté : une roue porte plus que l\'autre.', ev: 'Dérive constante vers le côté lourd.' },
    dessous_metal: { step: 'cartes', drift: 0, sym: 'Une vis métallique touche les soudures sous l\'ESP32 : risque de court-circuit entre broches.', ev: 'Inspection : une vis touche les soudures sous la carte (court-circuit possible à la mise sous tension).' },
    capteur_sol: { step: 'capteur', drift: 0, sym: 'Le capteur penché voit le sol comme un obstacle.', ev: 'Le robot s\'arrête sans obstacle.' },
    capteur_masque: { step: 'capteur', drift: 0, sym: 'Le capteur « voit » le bord de la plaque à 2 ou 3 cm.', ev: 'Le capteur mesure toujours 3 cm : le robot ne veut jamais avancer.' },
    fils_roue: { step: 'fils', drift: 0, sym: 'Un fil pendant se prend dans une roue.', ev: 'Un fil s\'enroule autour d\'une roue et s\'arrache.' }
  };

  var QUIZ = [
    { q: 'Où placer le coupleur de piles ?', c: ['Au-dessus de la roue folle', 'Au centre, près de l\'axe des roues motrices', 'Sur un côté', 'Sous le châssis, n\'importe où'], a: 1, why: 'Le poids doit appuyer les roues motrices sur le sol, de façon égale.' },
    { q: 'Le robot dérive toujours vers le même côté. Cause mécanique possible ?', c: ['Poids mal réparti ou moteur qui force', 'Programme mal téléversé', 'LED à l\'envers', 'Câble USB'], a: 0 },
    { q: 'Comment monter une roue sur l\'axe d\'un moteur TT ?', c: ['L\'enfoncer à moitié', 'Aligner le méplat avec le trou en D et enfoncer à fond en soutenant le moteur', 'La coller', 'Forcer sans regarder'], a: 1 },
    { q: 'Pourquoi des entretoises sous les cartes ?', c: ['Pour la décoration', 'Pour qu\'aucun métal ne touche les soudures et ne fasse de court-circuit', 'Pour refroidir le Bluetooth', 'Pour alourdir le robot'], a: 1 },
    { q: 'Le capteur est penché vers le sol. Conséquence ?', c: ['Il voit mieux', 'Il prend le sol pour un obstacle', 'Il consomme plus', 'Aucune'], a: 1 },
    { q: 'Les deux moteurs montés en miroir tournent-ils dans le même sens pour avancer ?', c: ['Oui', 'Non : l\'un tourne dans le sens horaire, l\'autre dans le sens inverse', 'Seulement en marche arrière', 'Ça dépend des piles'], a: 1 },
    { q: 'Les vis des moteurs sont serrées jusqu\'à déformer le carter. Conséquence ?', c: ['Le moteur est mieux tenu', 'Les engrenages frottent : le moteur force, chauffe et le robot dérive', 'Aucune', 'Le robot va plus vite'], a: 1 }
  ];

  /* ============================ LOGIQUE ============================ */

  function chassisSVG(done, defects) {
    function has(id) { return defects.indexOf(id) >= 0; }
    var s = '<svg class="scene" viewBox="0 0 420 300" xmlns="http://www.w3.org/2000/svg" style="max-width:460px"><text x="210" y="16" font-size="12" text-anchor="middle">Vue de dessus — avant du robot en haut</text>';
    s += '<rect x="110" y="30" width="200" height="240" rx="18" fill="#dfe9f0" stroke="#7a8a96"/>';
    if (done.supports) s += '<rect x="120" y="170" width="20" height="40" fill="#555"/><rect x="280" y="170" width="20" height="40" fill="#555"/>';
    if (done.sens) {
      s += '<rect x="140" y="175" width="55" height="30" fill="#f2c94c" stroke="#a07c00"/><rect x="225" y="175" width="55" height="30" fill="#f2c94c" stroke="#a07c00"/>';
      if (has('axe_dedans')) s += '<rect x="280" y="175" width="20" height="30" fill="#f2c94c" stroke="#b42318" stroke-width="3"/>';
    }
    if (done.roues) {
      s += '<rect x="80" y="150" width="28" height="80" rx="6" fill="#333"/><rect x="312" y="150" width="28" height="80" rx="6" fill="#333"/>';
      if (has('roue_lache')) s += '<rect x="66" y="150" width="28" height="80" rx="6" fill="#333" stroke="#b42318" stroke-width="3"/>';
    }
    if (done.folle) s += '<circle cx="210" cy="' + (has('poids_folle') ? 245 : 60) + '" r="14" fill="#888"/>';
    if (done.coupleur) {
      var x = has('poids_cote') ? 120 : 160, y = has('poids_folle') ? 210 : 140;
      s += '<rect x="' + x + '" y="' + y + '" width="100" height="45" fill="#2d3238"/><text x="' + (x + 50) + '" y="' + (y + 27) + '" font-size="11" fill="#fff" text-anchor="middle">6 × AA</text>';
    }
    if (done.cartes) s += '<rect x="150" y="80" width="50" height="40" fill="#b3241c"/><text x="175" y="104" font-size="10" fill="#fff" text-anchor="middle">L298N</text><rect x="215" y="70" width="40" height="70" fill="#1f2b3a"/><text x="235" y="108" font-size="10" fill="#fff" text-anchor="middle">ESP32</text>';
    if (done.capteur) s += '<rect x="170" y="' + (has('capteur_masque') ? 44 : 22) + '" width="80" height="18" fill="#1f5fd0"/>';
    if (done.fils && has('fils_roue')) s += '<path d="M150 200 Q100 240 95 270" stroke="#c0392b" stroke-width="2" fill="none"/>';
    return s + '</svg>';
  }

  function renderBuild(el, ctx) {
    var d = ctx.data;
    d.done = d.done || {}; d.defects = d.defects || [];
    function next() {
      for (var i = 0; i < STEPS.length; i++) if (!d.done[STEPS[i].id]) return i;
      return -1;
    }
    function draw() {
      var i = next();
      if (i < 0) {
        el.innerHTML = chassisSVG(d.done, d.defects) + '<p class="ok-msg">Montage terminé. Place à l\'essai de roulage.</p><button type="button" class="btn" id="bNext">Étape suivante</button>';
        el.querySelector('#bNext').onclick = ctx.complete;
        return;
      }
      var s = STEPS[i], opts = ctx.shuffle(s.c);
      el.innerHTML = '<p class="small">Étape de montage ' + (i + 1) + ' / ' + STEPS.length + '</p><h3>' + RA.esc(s.t) + '</h3>' + chassisSVG(d.done, d.defects) +
        '<div class="choices">' + opts.map(function (o, k) { return '<button type="button" data-k="' + k + '">' + RA.esc(o.t) + '</button>'; }).join('') + '</div><div id="bfb"></div>';
      el.querySelectorAll('[data-k]').forEach(function (b) {
        b.onclick = function () {
          var o = opts[+b.getAttribute('data-k')];
          if (!o.ok && ctx.help === 0) {
            el.querySelector('#bfb').innerHTML = '<p class="bad-msg"><strong>Conséquence :</strong> ' + RA.esc(DEFECTS[o.defect].sym) + ' Choisis un autre geste.</p>';
            ctx.log('Phase 3 : mauvais geste corrigé (' + s.t + ').', 'warn');
            b.disabled = true; return;
          }
          d.done[s.id] = true;
          if (!o.ok) d.defects.push(o.defect);
          ctx.log('Phase 3 : ' + s.t + ' — ' + o.t + '.');
          ctx.save(); draw();
        };
      });
    }
    draw();
  }

  /* Essai de roulage : trajectoire sur 2 m calculée à partir des défauts. */
  function renderTest(el, ctx) {
    var d = RA.state().pdata[3] || {}, defects = d.defects || [];
    el.innerHTML = '<p>Le robot est posé au sol, roues tournant à la même consigne, pour 2 m en ligne droite. (Un petit programme d\'essai est fourni par le vendeur du kit.)</p>' +
      '<p><button type="button" class="btn" id="go">Lancer l\'essai de roulage</button></p><div id="track"></div><div id="tfb"></div>';
    el.querySelector('#go').onclick = function () {
      var drift = defects.reduce(function (s, k) { return s + DEFECTS[k].drift; }, 0);
      var side = defects.indexOf('poids_cote') >= 0 ? -1 : 1;
      var lost = defects.indexOf('roue_lache') >= 0, spin = defects.indexOf('axe_dedans') >= 0;
      var natural = 3 + Math.random() * 4; // les meilleurs montages dérivent un peu : réglé en phase 7
      var total = (drift + natural) * side, len = lost ? 100 : (spin ? 5 : 200);
      var pts = [];
      for (var k = 0; k <= 20; k++) {
        var y = len * k / 20, x = total * Math.pow(y / 200, 2) + (defects.indexOf('vis_lache') >= 0 || defects.indexOf('roue_voilee') >= 0 ? Math.sin(k) * 3 : 0);
        pts.push((150 + x * 1.5).toFixed(1) + ' ' + (330 - y * 1.5).toFixed(1));
      }
      var svg = '<svg class="scene" viewBox="0 0 300 350" xmlns="http://www.w3.org/2000/svg" style="max-width:320px"><path d="M150 330 V30" stroke="#999" stroke-dasharray="6 6"/><text x="156" y="26" font-size="11">2 m</text>' +
        '<polyline points="' + pts.join(' ') + '" fill="none" stroke="#c2410c" stroke-width="3"/>' +
        (lost ? '<circle cx="' + pts[20].split(' ')[0] + '" cy="' + pts[20].split(' ')[1] + '" r="8" fill="#b42318"/><text x="160" y="' + (330 - len * 1.5) + '" font-size="11">roue détachée</text>' : '') + '</svg>';
      el.querySelector('#track').innerHTML = svg;
      var events = defects.map(function (k) { return DEFECTS[k].ev; });
      var html = '<p><strong>Écart à l\'arrivée :</strong> ' + (lost || spin ? 'essai interrompu' : Math.abs(Math.round(total)) + ' cm sur 2 m') + '.</p>';
      if (events.length) {
        html += '<div class="bad-msg"><strong>Observations :</strong><ul>' + events.map(function (e) { return '<li>' + RA.esc(e) + '</li>'; }).join('') + '</ul></div>' +
          '<h3>Démonter pour corriger</h3><p>Quelle étape refais-tu ? (Démonter prend du temps : vise juste.)</p><div class="pick">' +
          STEPS.map(function (s) { return '<button type="button" data-r="' + s.id + '">' + RA.esc(s.t) + '</button>'; }).join('') + '</div><div id="rfb"></div>';
        ctx.log('Phase 3 : essai de roulage — ' + events.length + ' problème(s) observé(s).', 'warn');
      } else {
        html += '<p class="ok-msg">Aucun problème mécanique. Il reste une petite dérive naturelle : deux moteurs TT ne sont jamais identiques. On la corrigera par l\'équilibrage en phase 7.</p><button type="button" class="btn" id="tDone">Étape suivante</button>';
        ctx.log('Phase 3 : essai de roulage réussi (' + Math.abs(Math.round(total)) + ' cm de dérive naturelle).', 'ok');
        RA.state().mech = { ok: true }; RA.save();
      }
      el.querySelector('#tfb').innerHTML = html;
      var t = el.querySelector('#tDone'); if (t) t.onclick = ctx.complete;
      el.querySelectorAll('[data-r]').forEach(function (b) {
        b.onclick = function () {
          var id = b.getAttribute('data-r'), fixed = defects.filter(function (k) { return DEFECTS[k].step === id; });
          var name = STEPS.filter(function (s) { return s.id === id; })[0].t;
          if (fixed.length) {
            d.defects = defects = defects.filter(function (k) { return DEFECTS[k].step !== id; });
            ctx.log('Phase 3 : démontage et correction — ' + name + '.', 'ok');
            el.querySelector('#rfb').innerHTML = '<p class="ok-msg">Démonté et refait correctement : ' + RA.esc(name) + '. Relance l\'essai.</p>';
          } else {
            ctx.log('Phase 3 : démontage inutile — ' + name + ' était bien monté.', 'warn');
            el.querySelector('#rfb').innerHTML = '<p class="bad-msg">Démonté pour rien : ' + RA.esc(name) + ' était correct. Remonté à l\'identique.</p>';
          }
          RA.save();
        };
      });
    };
    ctx.hint(el, 'Associe chaque observation à une étape : un problème de trajectoire vient souvent des vis, des roues ou du poids ; un arrêt sans obstacle vient du capteur ou de la roue folle.');
  }

  RA.definePhase(3, {
    steps: [
      { id: 'lecon', title: 'Ordre de montage et poids', html: LESSON },
      { id: 'montage', title: 'Monter le châssis', render: renderBuild },
      { id: 'essai', title: 'Essai de roulage', render: renderTest },
      { id: 'quiz', title: 'Quiz de validation', html: '<p>7 questions, au moins 6 bonnes réponses.</p>', quiz: QUIZ, pass: 0.8 }
    ]
  });
})();

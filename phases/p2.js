/* Robot Academy — Phase 2 : Outils et mesures (multimètre simulé sur les vraies pièces du kit).
   Partie 1 : DONNÉES. Partie 2 : LOGIQUE. Les valeurs mesurées viennent du modèle électrique de core.js. */
(function () {
  'use strict';

  /* ============================ DONNÉES ============================ */

  var LESSON_MULTI = `
<p>Le {{multimètre}} est ton outil de diagnostic. Sur un vrai chantier, on ne devine pas : on <strong>mesure</strong>. Toutes les pannes cachées de ta partie se trouvent avec lui et avec des tests.</p>
<h3>Les trois bornes</h3>
<ul>
<li><strong>COM</strong> (commun) : toujours la pointe <strong>noire</strong>.</li>
<li><strong>VΩmA</strong> : la pointe <strong>rouge</strong>, pour les tensions, les résistances et la continuité.</li>
<li><strong>10A</strong> : uniquement pour mesurer de forts courants. <strong>On ne s'en sert pas dans ce projet.</strong> Une pointe laissée dans cette borne puis posée sur les piles fait un court-circuit à travers l'appareil.</li>
</ul>
<h3>Le sélecteur</h3>
<table>
<tr><th>Position</th><th>Ce qu'on mesure</th><th>Conditions</th></tr>
<tr><td>V⎓ (trait plein + pointillés)</td><td>Tension continue : piles, 5 V, 3,3 V</td><td>Circuit <strong>sous tension</strong>, pointes posées en parallèle</td></tr>
<tr><td>V~ (vague)</td><td>Tension alternative (secteur)</td><td><strong>Ne pas utiliser ici</strong></td></tr>
<tr><td>Ω</td><td>Résistance</td><td>Circuit <strong>hors tension</strong></td></tr>
<tr><td>Continuité (symbole de son)</td><td>« Est-ce relié ? » : bip si oui</td><td>Circuit <strong>hors tension</strong></td></tr>
</table>
<p>Beaucoup de multimètres d'entrée de gamme ont des <strong>calibres manuels</strong> (par exemple 2 V, 20 V, 200 V) : on choisit le calibre juste au-dessus de la valeur attendue (20 V pour des piles de 9 V). Le multimètre simulé ici choisit le calibre tout seul (« auto-calibre »).</p>
<h3>Lire l'écran</h3>
<ul>
<li><strong>OL</strong> (overload) : hors limite. En ohms ou en continuité, cela veut dire « pas de liaison » (circuit ouvert).</li>
<li>Un <strong>signe −</strong> devant une tension : les pointes sont inversées. Ce n'est pas dangereux, c'est même un moyen de vérifier une polarité.</li>
<li>Une valeur qui <strong>saute</strong> sans arrêt quand on remesure : faux contact (fil abîmé, {{soudure froide}}).</li>
</ul>
<div class="danger-box"><strong>Règles de sécurité du multimètre :</strong><br>
1. On choisit le mode <strong>avant</strong> de poser les pointes.<br>
2. Résistance et continuité : <strong>toujours hors tension</strong> (interrupteur coupé, USB débranché). Sous tension, la valeur est fausse et on peut abîmer l'appareil.<br>
3. Ne tiens pas les deux pointes métalliques avec tes doigts pendant une mesure de résistance : ton corps fausse le résultat.<br>
4. Pile du multimètre faible (souvent un petit symbole de pile) : les mesures deviennent fausses.</div>
<details class="guide"><summary>Pourquoi mesure-t-on une tension « en parallèle » ?</summary>
<p>La tension est une différence entre deux points. On pose donc une pointe sur chaque point, sans rien débrancher : le multimètre « regarde » le circuit sans le modifier (il a une très grande résistance interne, souvent environ 10 MΩ [à vérifier sur ton modèle]).</p></details>
<details class="guide"><summary>Seuil du bip de continuité</summary>
<p>Le multimètre bipe quand la résistance est faible, en général sous quelques dizaines d'ohms [à vérifier sur ton modèle]. Un fil ou une soudure saine bipent. Une résistance de 220 Ω ne bipe pas.</p></details>
<p>Dans les étapes suivantes, tu mesures les pièces de <strong>ton</strong> kit. Les valeurs dépendent de l'état réel des pièces de ta partie, y compris des pannes cachées.</p>`;

  var LESSON_PILES = `
<p>Avant de monter quoi que ce soit, on contrôle la source d'énergie. Le coupleur est ouvert sur l'établi : tu as accès au fil rouge (+), au fil noir (−) et aux contacts entre les piles.</p>
<ol>
<li>Mets le multimètre en <strong>V⎓</strong>.</li>
<li>Pointe rouge sur le fil rouge, pointe noire sur le fil noir : tu lis la tension totale (environ 9,6 V avec 6 alcalines neuves).</li>
<li>Puis mesure <strong>chaque pile</strong> séparément, entre deux contacts voisins. Une pile neuve fait environ 1,6 V au repos.</li>
</ol>
<details class="guide"><summary>Pourquoi mesurer chaque pile si le total paraît correct ?</summary>
<p>Une seule pile faible ne fait baisser le total que d'environ 0,5 à 0,8 V : le total peut sembler « presque bon ». Mais sous la charge des moteurs, cette pile s'effondre et peut faire redémarrer l'ESP32. On ne la trouve qu'en mesurant pile par pile.</p></details>`;

  var LESSON_RESIST = `
<p>Tu as trois résistances, sorties du sachet : A, B et C. Les anneaux sont parfois difficiles à lire (marron et rouge se ressemblent sous une lampe jaune). On confirme au multimètre en mode <strong>Ω</strong>, la résistance seule sur l'établi.</p>
<p>Une résistance mesure rarement sa valeur exacte : la {{tolérance}} de 5 % (anneau or) autorise par exemple 950 à 1 050 Ω pour une 1 kΩ.</p>`;

  var LESSON_DUPONT = `
<p>Un fil Dupont peut être coupé <strong>à l'intérieur</strong> de sa gaine ou mal serti dans son embout, sans que rien ne se voie. C'est une des pannes les plus fréquentes et les plus agaçantes : tout semble bien câblé, mais un signal n'arrive pas.</p>
<p>Avant le câblage, on teste les 27 fils prévus pour le montage, un par un, en mode <strong>continuité</strong> : une pointe à chaque bout. Un bon fil bipe. Un fil qui ne bipe pas (OL) est écarté.</p>
<details class="guide"><summary>Astuce de pro</summary>
<p>Pendant le test, plie légèrement le fil près des embouts : un fil fragilisé peut biper droit et couper une fois plié. Ici, le test simulé est fait fil tendu.</p></details>`;

  var LESSON_MOTEURS = `
<p>On mesure la résistance du bobinage de chaque moteur, entre ses deux cosses, en mode <strong>Ω</strong>. Pour un petit moteur TT on s'attend à quelques ohms [à vérifier sur la fiche de tes moteurs].</p>
<ul>
<li>Valeur stable de quelques ohms : bobinage et soudures sains.</li>
<li>OL permanent : fil coupé ou bobinage détruit.</li>
<li>Valeur qui <strong>saute</strong> entre OL et quelques ohms quand on remesure : faux contact, typiquement une {{soudure froide}} sur une cosse.</li>
</ul>
<p>Mesure plusieurs fois chaque moteur (choisis une autre borne puis reviens) pour voir si la valeur est stable.</p>`;

  var LESSON_INTER = `
<p>L'interrupteur n'a souvent aucune inscription ON/OFF fiable. On trouve la position « fermé » (le courant passe) au multimètre en mode <strong>continuité</strong>, pointes sur ses deux bornes, en basculant le levier.</p>`;

  var QUIZ = [
    { q: 'Dans quelle borne va la pointe noire ?', c: ['COM', 'VΩmA', '10A', 'N\'importe laquelle'], a: 0 },
    { q: 'Pourquoi ne jamais laisser la pointe rouge dans la borne 10A pour mesurer les piles ?', c: ['La mesure serait juste moins précise', 'L\'appareil devient presque un fil : c\'est un court-circuit des piles à travers le multimètre', 'Ça décharge le multimètre', 'Ce n\'est pas un problème'], a: 1 },
    { q: 'Quel mode pour vérifier qu\'un fil Dupont n\'est pas coupé ?', c: ['V⎓', 'V~', 'Continuité, hors tension', 'Continuité, sous tension'], a: 2 },
    { q: 'Le multimètre affiche « OL » en mode continuité entre les deux bouts d\'un fil. Conclusion ?', c: ['Le fil est bon', 'Pas de liaison : le fil est coupé ou mal serti', 'La pile du multimètre est neuve', 'Il faut passer en V~'], a: 1 },
    { q: 'On mesure −9,4 V sur le coupleur. Que se passe-t-il ?', c: ['Les piles sont mortes', 'Les pointes sont inversées : rouge sur le −, noire sur le +', 'Le multimètre est cassé', 'C\'est du courant alternatif'], a: 1 },
    { q: 'Pile par pile, on lit : 1,61 – 1,60 – 0,92 – 1,62 – 1,61 – 1,60 V. Que faire ?', c: ['Rien, le total est correct', 'Remplacer la pile à 0,92 V', 'Remplacer toutes les piles sauf celle à 0,92 V', 'Recharger la pile à 0,92 V'], a: 1, why: 'Une seule pile faible suffit à faire chuter la tension quand les moteurs démarrent.' },
    { q: 'Peut-on mesurer une résistance sur un circuit sous tension ?', c: ['Oui', 'Non : la valeur est fausse et on peut abîmer le multimètre', 'Seulement en continuité', 'Seulement au-dessus de 9 V'], a: 1 },
    { q: 'Une résistance marquée 1 kΩ (5 %) mesure 1,012 kΩ. Est-elle bonne ?', c: ['Non, elle devrait faire exactement 1 000 Ω', 'Oui, elle est dans la tolérance de 950 à 1 050 Ω', 'Non, elle est trop faible', 'On ne peut pas savoir'], a: 1 },
    { q: 'La résistance d\'un moteur saute entre « OL » et 6 Ω à chaque mesure. Cause probable ?', c: ['Moteur neuf', 'Faux contact : soudure froide ou fil abîmé sur une cosse', 'Pile faible', 'Mauvais calibre'], a: 1 },
    { q: 'Comment mesurer la tension de la sortie 5V du L298N ?', c: ['Hors tension, en Ω', 'Sous tension, en V⎓, rouge sur 5V et noire sur GND', 'Sous tension, en continuité', 'En débranchant le fil 5V et en mettant le multimètre à la place'], a: 1 },
    { q: 'Pourquoi ne pas tenir les deux pointes avec les doigts en mesurant une grande résistance ?', c: ['Risque d\'électrocution', 'Le corps conduit un peu et fausse la mesure', 'Ça use les pointes', 'Ça n\'a aucune importance'], a: 1 },
    { q: 'Avant de mesurer, que choisit-on en premier ?', c: ['Les points de mesure', 'Le mode du multimètre', 'La couleur des fils', 'La pile du multimètre'], a: 1 }
  ];

  /* ============================ LOGIQUE ============================ */

  function bench() {
    var S = RA.state(), c = {};
    Object.keys(S.circuit).forEach(function (k) { c[k] = S.circuit[k]; });
    c.wires = []; c.usb = false; c.sw = !!(S.pdata[2] && S.pdata[2].sw);
    return { c: c, faults: S.faults, found: S.found, broken: S.broken };
  }

  function needKit(el) {
    if (RA.state().owned) return false;
    el.innerHTML = '<p class="bad-msg">Le kit n\'a pas été acheté (phase 1).</p>';
    return true;
  }

  function faultOf(type) { var W = bench(); return RA.activeFault(W, type); }
  function markFound(f, msg) { RA.state().found[f.id] = true; RA.log(msg, 'ok'); RA.save(); }

  function renderPiles(el, ctx) {
    if (needKit(el)) return;
    var pts = ['P6', 'P5', 'P4', 'P3', 'P2', 'P1', 'P0'], packOk = false;
    el.innerHTML = '<div id="m"></div><div id="verdict"></div>';
    var m = RA.meter(el.querySelector('#m'), {
      points: pts,
      measure: function (mode, a, b) { return RA.measure(bench(), mode, a, b); },
      onMeasure: function (mode, a, b, r) {
        if (mode === 'V' && ((a === 'P6' && b === 'P0') || (a === 'P0' && b === 'P6')) && !packOk) {
          packOk = true; ctx.log('Phase 2 : tension du coupleur mesurée : ' + r.txt + '.'); draw();
        }
      }
    });
    ctx.hint(el, 'Une pile se mesure entre deux contacts voisins : par exemple « fil noir » et « entre piles 1 et 2 » pour la pile 1.');
    function draw() {
      var v = el.querySelector('#verdict');
      if (!packOk) { v.innerHTML = '<p class="small">Commence par mesurer la tension totale du coupleur.</p>'; return; }
      v.innerHTML = '<h3>Ton verdict</h3><div class="pick">' +
        '<button type="button" data-p="0">Les 6 piles sont bonnes</button>' +
        [1, 2, 3, 4, 5, 6].map(function (k) { return '<button type="button" data-p="' + k + '">Remplacer la pile ' + k + '</button>'; }).join('') + '</div><div id="vfb"></div>';
      v.querySelectorAll('[data-p]').forEach(function (b) { b.onclick = function () { verdict(+b.getAttribute('data-p')); }; });
    }
    function verdict(k) {
      var weak = faultOf('pile_faible'), fb = el.querySelector('#vfb');
      if (k === 0) {
        if (weak && ctx.help < 2) { fb.innerHTML = '<p class="bad-msg">Tes mesures ne permettent pas de conclure ça. Mesure chaque pile, une par une.</p>'; return; }
        if (weak) ctx.log('Phase 2 : piles déclarées bonnes (non vérifié par la simulation).', 'warn');
        else ctx.log('Phase 2 : les 6 piles sont bonnes.', 'ok');
        return ctx.complete();
      }
      var d = ctx.data; d.spares = (d.spares === undefined ? 2 : d.spares) - 1;
      if (d.spares < 0) {
        var st = RA.state(); st.budget.repl = Math.round((st.budget.repl + RA.PARTS.piles.prix) * 100) / 100;
        ctx.log('Phase 2 : plus de pile de rechange, nouveau lot acheté (' + RA.eur(RA.PARTS.piles.prix) + ').', 'warn');
        d.spares = 7; RA.renderHeader();
      }
      if (weak && weak.pile === k) {
        markFound(weak, 'Phase 2 : pile ' + k + ' faible trouvée au multimètre et remplacée.');
        fb.innerHTML = '<p class="ok-msg">Pile ' + k + ' remplacée par une neuve. Remesure le coupleur pour vérifier.</p>';
      } else {
        ctx.log('Phase 2 : pile ' + k + ' remplacée (elle était bonne).', 'warn');
        fb.innerHTML = '<p class="' + (ctx.help < 2 ? 'bad-msg' : 'ok-msg') + '">Pile ' + k + ' remplacée.' + (ctx.help < 2 ? ' Elle était pourtant bonne : une pile de rechange gaspillée.' : '') + '</p>';
      }
      var sel = el.querySelector('[data-p="0"]'); if (sel) sel.textContent = 'Les 6 piles sont maintenant bonnes';
      m.refresh();
    }
    draw();
  }

  function renderResist(el, ctx) {
    if (needKit(el)) return;
    var d = ctx.data;
    if (!d.rmap) { d.rmap = ctx.shuffle(['R1', 'R2', 'R3']); ctx.save(); }
    var NAMES = ['A', 'B', 'C'], BANDS = { R1: 'marron, noir, rouge, or', R2: 'rouge, noir, rouge, or', R3: 'rouge, rouge, marron, or' }, VAL = { R1: 1000, R2: 2000, R3: 220 };
    var pts = [];
    d.rmap.forEach(function (r, i) {
      pts.push({ id: r + ':1', label: 'Résistance ' + NAMES[i] + ' : patte 1' }, { id: r + ':2', label: 'Résistance ' + NAMES[i] + ' : patte 2' });
    });
    el.innerHTML = '<ul>' + d.rmap.map(function (r, i) { return '<li>Résistance ' + NAMES[i] + (ctx.help === 0 ? ' — anneaux : ' + BANDS[r] : ' — anneaux peu lisibles sous la lampe') + '</li>'; }).join('') + '</ul><div id="m"></div>' +
      '<h3>Identifie chaque résistance</h3><p>' + NAMES.map(function (n, i) {
        return '<label>' + n + ' = <select data-i="' + i + '"><option value="">?</option><option value="220">220 Ω</option><option value="1000">1 kΩ</option><option value="2000">2 kΩ</option></select></label> ';
      }).join('') + '</p><button type="button" class="btn" id="rOk">Valider</button><div id="rfb"></div>';
    RA.meter(el.querySelector('#m'), { points: pts, measure: function (mode, a, b) { return RA.measure(bench(), mode, a, b); } });
    ctx.hint(el, 'Mode Ω, une pointe sur chaque patte de la même résistance.');
    el.querySelector('#rOk').onclick = function () {
      var ok = d.rmap.every(function (r, i) { return +el.querySelector('[data-i="' + i + '"]').value === VAL[r]; });
      if (ok) { ctx.log('Phase 2 : les 3 résistances identifiées au multimètre.', 'ok'); return ctx.complete(); }
      ctx.log('Phase 2 : identification des résistances fausse.', 'warn');
      el.querySelector('#rfb').innerHTML = '<p class="bad-msg">Au moins une résistance est mal identifiée. Remesure. Une 220 Ω et une 2 kΩ mal triées, c\'est une LED trop forte ou un pont diviseur faux.</p>';
    };
  }

  function renderDupont(el, ctx) {
    if (needKit(el)) return;
    var N = RA.WIRES.length, d = ctx.data;
    d.tested = d.tested || {}; d.out = d.out || {};
    var pts = [];
    for (var k = 1; k <= N; k++) pts.push({ id: 'W' + k + 'a', label: 'Fil n°' + k + ' : bout A' }, { id: 'W' + k + 'b', label: 'Fil n°' + k + ' : bout B' });
    el.innerHTML = '<div id="m"></div><p>Poser les pointes sur les deux bouts d\'un fil :</p><div class="pick" id="wl"></div><div id="dfb"></div>';
    function wireNo(p) { var m = /^W(\d+)([ab])$/.exec(p); return m ? { k: +m[1], end: m[2] } : null; }
    var meter = RA.meter(el.querySelector('#m'), {
      points: pts,
      measure: function (mode, a, b) {
        var A = wireNo(a), B = wireNo(b);
        if (!A || !B) return { txt: mode === 'V' ? '0,00 V' : 'OL' };
        if (mode === 'V') return { txt: '0,00 V' };
        var cut = faultOf('fil_coupe');
        var linked = A.k === B.k && A.end !== B.end && !(cut && cut.dupont === A.k);
        if (!linked) return { txt: 'OL' };
        var r = 0.1 + Math.random() * 0.2;
        return { txt: r.toFixed(1).replace('.', ',') + ' Ω', beep: mode === 'cont', val: r };
      },
      onMeasure: function (mode, a, b) {
        var A = wireNo(a), B = wireNo(b);
        if (mode === 'cont' && A && B && A.k === B.k && A.end !== B.end && !d.tested[A.k]) { d.tested[A.k] = true; ctx.save(); draw(); }
      }
    });
    ctx.hint(el, 'Il faut être en mode continuité avant de poser les pointes. Un fil sain bipe.');
    function draw() {
      var html = '';
      for (var k = 1; k <= N; k++) {
        html += '<button type="button" data-w="' + k + '" class="' + (d.out[k] ? 'bad' : (d.tested[k] ? 'good' : '')) + '">Fil n°' + k + (d.out[k] ? ' — écarté' : (d.tested[k] ? ' — testé' : '')) + '</button>';
      }
      el.querySelector('#wl').innerHTML = html;
      el.querySelectorAll('[data-w]').forEach(function (b) { b.onclick = function () { meter.set('W' + b.getAttribute('data-w') + 'a', 'W' + b.getAttribute('data-w') + 'b'); cur = +b.getAttribute('data-w'); foot(); }; });
      foot();
    }
    var cur = 0;
    function foot() {
      var n = Object.keys(d.tested).length, fb = el.querySelector('#dfb');
      var html = '<p>Fils testés en continuité : ' + n + ' / ' + N + '.</p>';
      if (cur && !d.out[cur]) html += '<button type="button" class="btn ghost" id="dOut">Écarter le fil n°' + cur + '</button> ';
      if (n === N || ctx.help === 2) html += '<button type="button" class="btn" id="dDone">Lot contrôlé : étape suivante</button>';
      fb.innerHTML = html;
      var o = el.querySelector('#dOut');
      if (o) o.onclick = function () {
        d.out[cur] = true; ctx.save();
        var cut = faultOf('fil_coupe');
        if (cut && cut.dupont === cur) markFound(cut, 'Phase 2 : fil Dupont n°' + cur + ' coupé à l\'intérieur, trouvé en continuité et écarté.');
        else ctx.log('Phase 2 : fil Dupont n°' + cur + ' écarté.', 'warn');
        draw();
      };
      var dn = el.querySelector('#dDone');
      if (dn) dn.onclick = function () {
        if (faultOf('fil_coupe')) ctx.log('Phase 2 : lot de fils déclaré bon.', 'info');
        ctx.complete();
      };
    }
    draw();
  }

  function renderMoteurs(el, ctx) {
    if (needKit(el)) return;
    el.innerHTML = '<div id="m"></div><div class="pick"><button type="button" data-s="G">Refaire la soudure des cosses du moteur gauche</button><button type="button" data-s="D">Refaire la soudure des cosses du moteur droit</button></div><div id="mfb"></div>' +
      '<p><button type="button" class="btn" id="mDone">Moteurs contrôlés : étape suivante</button></p>';
    RA.meter(el.querySelector('#m'), { points: ['MG:1', 'MG:2', 'MD:1', 'MD:2'], measure: function (mode, a, b) { return RA.measure(bench(), mode, a, b); } });
    ctx.hint(el, 'Mesure un moteur, change une pointe de place puis remets-la : si la valeur change entre OL et quelques ohms, la soudure est mauvaise.');
    el.querySelectorAll('[data-s]').forEach(function (b) {
      b.onclick = function () {
        var s = b.getAttribute('data-s'), cold = faultOf('soudure_froide'), nom = s === 'G' ? 'gauche' : 'droit';
        ctx.log('Phase 2 : soudures du moteur ' + nom + ' refaites (fer à souder, pièce aérée).');
        if (cold && cold.moteur === s) markFound(cold, 'Phase 2 : soudure froide du moteur ' + nom + ' trouvée et refaite.');
        el.querySelector('#mfb').innerHTML = '<p class="ok-msg">Soudures du moteur ' + nom + ' refaites. Remesure pour vérifier.</p>';
      };
    });
    el.querySelector('#mDone').onclick = function () { ctx.complete(); };
  }

  function renderInter(el, ctx) {
    if (needKit(el)) return;
    var seen = { on: false, off: false };
    el.innerHTML = '<p><button type="button" class="btn ghost" id="flip">Basculer le levier</button> <span id="lev"></span></p><div id="m"></div><div id="ifb"></div>';
    var d = ctx.data;
    function lev() { el.querySelector('#lev').textContent = 'Levier côté ' + (d.sw ? 'repère I' : 'repère O'); }
    var m = RA.meter(el.querySelector('#m'), {
      points: ['SW1', 'SW2'],
      measure: function (mode, a, b) { return RA.measure(bench(), mode, a, b); },
      onMeasure: function (mode, a, b, r) {
        if (mode !== 'cont' || a === b) return;
        seen[r.beep ? 'on' : 'off'] = true;
        if (seen.on && seen.off) {
          el.querySelector('#ifb').innerHTML = '<p class="ok-msg">Le courant passe quand le levier est côté « I ». C\'est la position ON.</p><button type="button" class="btn" id="iDone">Étape suivante</button>';
          el.querySelector('#iDone').onclick = function () { d.sw = false; ctx.save(); ctx.log('Phase 2 : position ON de l\'interrupteur identifiée en continuité.', 'ok'); ctx.complete(); };
        }
      }
    });
    el.querySelector('#flip').onclick = function () { d.sw = !d.sw; ctx.save(); lev(); m.refresh(); };
    lev();
  }

  RA.definePhase(2, {
    steps: [
      { id: 'multi', title: 'Le multimètre', html: LESSON_MULTI },
      { id: 'piles', title: 'Contrôler les piles', html: LESSON_PILES, render: renderPiles },
      { id: 'resist', title: 'Identifier les résistances', html: LESSON_RESIST, render: renderResist },
      { id: 'dupont', title: 'Tester les fils Dupont', html: LESSON_DUPONT, render: renderDupont },
      { id: 'moteurs', title: 'Contrôler les moteurs', html: LESSON_MOTEURS, render: renderMoteurs },
      { id: 'inter', title: 'Trouver la position ON', html: LESSON_INTER, render: renderInter },
      { id: 'quiz', title: 'Quiz de validation', html: '<p>12 questions, au moins 10 bonnes réponses.</p>', quiz: QUIZ, pass: 0.8 }
    ]
  });
})();

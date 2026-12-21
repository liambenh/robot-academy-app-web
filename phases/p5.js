/* Robot Academy — Phase 5 : Installation logicielle (Arduino IDE, carte ESP32, port, téléversement).
   Partie 1 : DONNÉES. Partie 2 : LOGIQUE. RA.ide.upload est réutilisé en phase 7 et à l'examen. */
(function () {
  'use strict';

  /* ============================ DONNÉES ============================ */

  var LESSON_IDE = `
<p>Le programme du robot (<code>robot.ino</code>) est écrit en langage Arduino (du C++ simplifié). L'<strong>Arduino IDE</strong> est le logiciel qui le <strong>compile</strong> (le traduit en instructions pour l'ESP32) puis le <strong>téléverse</strong> (l'envoie dans la carte par le câble USB).</p>
<h3>Installer l'Arduino IDE sur le Mac</h3>
<ol>
<li>Va sur le site officiel <strong>arduino.cc</strong>, rubrique « Software », et télécharge l'Arduino IDE 2 pour macOS (version Intel pour un MacBook de 2015).</li>
<li>Vérifie la version de macOS exigée sur la page de téléchargement. L'IDE 2 demande un macOS récent (10.15 Catalina ou plus [à vérifier sur la page]). Un MacBook Pro ou Air début 2015 peut aller jusqu'à macOS 12 Monterey [à vérifier pour ton modèle exact] : c'est suffisant. Sur un macOS plus ancien, il reste l'IDE 1.8.19 [à vérifier].</li>
<li>Ouvre le fichier <code>.dmg</code> et glisse « Arduino IDE » dans le dossier Applications.</li>
<li>Au premier lancement, si macOS refuse d'ouvrir l'application, fais clic droit → Ouvrir.</li>
</ol>
<h3>Le pilote USB</h3>
<p>Entre le port USB et l'ESP32, la carte a une petite puce « USB-série » : souvent une <strong>CP2102</strong> (Silicon Labs) ou une <strong>CH340</strong> (WCH). Lis son nom à la loupe, près du connecteur USB. Les macOS récents reconnaissent souvent ces puces sans rien installer [à vérifier pour ta version] ; sinon, on installe le pilote depuis le site du fabricant de la puce.</p>
<details class="guide"><summary>Qu'est-ce qu'un « port série » ?</summary>
<p>Quand la carte est branchée et reconnue, le Mac crée un fichier spécial dans <code>/dev/</code>, par exemple <code>/dev/cu.usbserial-0001</code>. C'est par lui que l'IDE parle à la carte. Le Mac a aussi toujours un port <code>/dev/cu.Bluetooth-Incoming-Port</code> qui n'a <strong>rien à voir</strong> avec ta carte : c'est le piège classique.</p></details>`;

  var LESSON_CARTE = `
<p>L'Arduino IDE ne connaît pas l'ESP32 au départ. On ajoute le « paquet de cartes » d'Espressif, le fabricant de l'ESP32 :</p>
<ol>
<li><strong>Arduino IDE → Réglages</strong> (Settings) : dans « URL de gestionnaire de cartes supplémentaires », colle l'adresse du fichier d'index d'Espressif.</li>
<li><strong>Outils → Carte → Gestionnaire de cartes</strong> : cherche « esp32 » et installe <strong>esp32 by Espressif Systems</strong> (plusieurs centaines de Mo : sois patient).</li>
</ol>
<p>L'adresse officielle est donnée dans la documentation d'Espressif (« Installing using Arduino IDE »). Au moment où ce cours est écrit, c'est :<br><code>https://espressif.github.io/arduino-esp32/package_esp32_index.json</code> <span class="verify">[à vérifier dans la documentation d'Espressif]</span></p>
<details class="guide"><summary>Pourquoi il y a deux paquets « ESP32 » dans la liste ?</summary>
<p>« Arduino ESP32 Boards » (par Arduino) sert aux cartes de la marque Arduino, comme la Nano ESP32. Ta DevKit a besoin de <strong>esp32 by Espressif Systems</strong>.</p></details>`;

  var LESSON_PORT = `
<p>On choisit la carte et le port avant de téléverser :</p>
<ul>
<li><strong>Outils → Carte → esp32 → ESP32 Dev Module</strong> (ou « DOIT ESP32 DEVKIT V1 », qui convient aussi à la DevKit 30 broches).</li>
<li><strong>Outils → Port</strong> : le port de ta carte (<code>usbserial</code> ou <code>wchusbserial</code>), jamais le port Bluetooth.</li>
</ul>
<h3>Le port n'apparaît pas ? Méthode de diagnostic</h3>
<ol>
<li>La LED rouge de la carte s'allume-t-elle ? Sinon : pas d'alimentation (câble, port USB du Mac, carte grillée).</li>
<li>Débranche la carte, regarde la liste des ports, rebranche, regarde à nouveau : le port qui apparaît est le tien.</li>
<li>Rien n'apparaît alors que la LED s'allume : <strong>câble « charge seulement »</strong> (sans fils de données) ou pilote manquant.</li>
<li>Menu Pomme → À propos de ce Mac → Rapport système → USB : la puce (CP2102, CH340) doit y être listée.</li>
</ol>
<p>Pour cette étape, l'interrupteur des piles reste sur OFF : l'USB suffit à alimenter l'ESP32.</p>`;

  var LESSON_UPLOAD = `
<p>On clique sur <strong>Téléverser</strong> (la flèche →). L'IDE compile, puis l'outil <code>esptool</code> envoie le programme. La console affiche ce qui se passe : <strong>lis-la</strong>, les erreurs y sont expliquées.</p>
<table>
<tr><th>Message</th><th>Cause probable</th></tr>
<tr><td><code>no upload port provided</code></td><td>Aucun port choisi</td></tr>
<tr><td><code>Failed to connect to ESP32: No serial data received</code></td><td>Mauvais port (Bluetooth), carte non alimentée ou grillée</td></tr>
<tr><td><code>Wrong boot mode detected</code> / <code>Timed out waiting for packet header</code></td><td>La carte ne passe pas seule en mode téléversement : maintiens <strong>BOOT</strong> pendant « Connecting… »</td></tr>
<tr><td><code>BLEDevice.h: No such file or directory</code></td><td>Mauvaise carte choisie (pas une ESP32)</td></tr>
<tr><td><code>This chip is ESP32, not ESP32-S3</code></td><td>Mauvais modèle d'ESP32 choisi dans le menu Carte</td></tr>
</table>
<details class="guide"><summary>Le bouton BOOT, comment faire</summary>
<p>Clique Téléverser. Quand la console affiche <code>Connecting....</code>, appuie sur BOOT et maintiens-le ; relâche quand les pourcentages « Writing at… » commencent. Certaines cartes le font automatiquement, d'autres non.</p></details>`;

  var URLS = [
    { u: 'https://espressif.github.io/arduino-esp32/package_esp32_index.json', ok: 'esp32' },
    { u: 'https://arduino.esp8266.com/stable/package_esp8266com_index.json', ok: 'esp8266' },
    { u: 'https://github.com/espressif/arduino-esp32', ok: null }
  ];
  var BOARDS = ['Arduino Uno', 'ESP32 Dev Module', 'DOIT ESP32 DEVKIT V1', 'ESP32S3 Dev Module', 'Arduino Nano ESP32'];

  var QUIZ = [
    { q: 'Que fait le bouton « Téléverser » ?', c: ['Il compile le programme puis l\'envoie dans la carte par USB', 'Il sauvegarde le fichier', 'Il connecte le Bluetooth', 'Il teste les moteurs'], a: 0 },
    { q: 'Quel paquet installer pour une ESP32 DevKit ?', c: ['Arduino ESP32 Boards', 'esp32 by Espressif Systems', 'esp8266 by ESP8266 Community', 'Arduino AVR Boards'], a: 1 },
    { q: 'Le port /dev/cu.Bluetooth-Incoming-Port correspond à :', c: ['Ta carte ESP32', 'Un port du Mac sans rapport avec ta carte', 'Le Bluetooth de l\'ESP32', 'L\'iPhone'], a: 1 },
    { q: 'La LED de la carte s\'allume mais aucun port n\'apparaît. Cause la plus probable ?', c: ['Carte grillée', 'Câble « charge seulement » ou pilote manquant', 'Programme faux', 'Piles faibles'], a: 1 },
    { q: 'La console affiche « Wrong boot mode detected ». Que fais-tu ?', c: ['Je change de câble', 'Je retéléverse en maintenant BOOT pendant « Connecting… »', 'Je change de carte dans le menu', 'Je retire les piles'], a: 1 },
    { q: 'Erreur « BLEDevice.h: No such file or directory ». Cause ?', c: ['Mauvaise carte choisie dans le menu (pas une ESP32)', 'Câble défectueux', 'Port Bluetooth', 'Piles faibles'], a: 0 },
    { q: 'Comment trouver à coup sûr le port de ta carte ?', c: ['Prendre le premier de la liste', 'Comparer la liste des ports carte débranchée puis branchée', 'Prendre celui qui contient Bluetooth', 'Redémarrer le Mac'], a: 1 },
    { q: 'Tu modifies une valeur dans le programme. Le robot change-t-il de comportement tout seul ?', c: ['Oui, immédiatement', 'Non, il faut retéléverser le programme', 'Oui, au prochain allumage', 'Seulement en Bluetooth'], a: 1 }
  ];

  /* ============================ LOGIQUE ============================ */

  function realPort(W) { return W.c.chip === 'CP2102' ? '/dev/cu.usbserial-0001' : '/dev/cu.wchusbserial14310'; }
  function ports(W, st) {
    var p = ['/dev/cu.Bluetooth-Incoming-Port'];
    if (st.plugged && st.cable === 'data' && !(W.broken && W.broken.esp32)) p.push(realPort(W));
    return p;
  }

  /* État de l'IDE pour le robot principal. */
  function mainIde() {
    var S = RA.state(), d = S.pdata[5] || (S.pdata[5] = {}), W = RA.world(), f = RA.activeFault(W, 'mauvais_port');
    if (d.cable === undefined) {
      d.cable = f && f.variante === 'cable' ? 'charge' : 'data';
      d.port = f && f.variante === 'port' ? '/dev/cu.Bluetooth-Incoming-Port' : '';
      d.board = ''; d.url = ''; d.core = ''; d.plugged = false;
    }
    return d;
  }

  /* Console de téléversement. cfg : { W, st, help, onSuccess, label } */
  function upload(el, cfg) {
    var W = cfg.W, st = cfg.st, timer = null, bootPressed = false;
    el.innerHTML = '<div class="ide"><div class="ide-bar"><button type="button" class="btn small" id="upBtn">→ Téléverser</button> ' +
      '<button type="button" class="btn small ghost" id="bootBtn" disabled>Appuyer sur BOOT (maintenir)</button> <span class="small">Carte : ' + RA.esc(st.board || '—') + ' · Port : ' + RA.esc(st.port || '—') + '</span></div>' +
      '<pre class="console" id="cons"></pre></div>';
    var cons = el.querySelector('#cons'), up = el.querySelector('#upBtn'), boot = el.querySelector('#bootBtn');
    function out(lines, cls) { lines.forEach(function (l) { cons.innerHTML += '<span class="' + (cls || '') + '">' + RA.esc(l) + '</span>\n'; }); cons.scrollTop = cons.scrollHeight; }
    function fail(lines, why) { out(lines, 'err'); up.disabled = false; boot.disabled = true; RA.log((cfg.label || 'Téléversement') + ' échoué : ' + why + '.', 'warn'); }
    boot.onclick = function () { bootPressed = true; boot.textContent = 'BOOT maintenu…'; out(['(tu maintiens le bouton BOOT)'], 'note'); };
    up.onclick = function () {
      cons.innerHTML = ''; bootPressed = false; up.disabled = true; boot.textContent = 'Appuyer sur BOOT (maintenir)';
      out(['Compilation du croquis…']);
      if (!st.core) return fail(['Erreur : aucune carte ESP32 installée. Ajoute le paquet dans le gestionnaire de cartes.'], 'paquet ESP32 absent');
      if (!st.board) return fail(['Erreur : aucune carte sélectionnée (Outils → Carte).'], 'aucune carte choisie');
      if (st.board === 'Arduino Uno') {
        return fail(['robot.ino:9:10: fatal error: BLEDevice.h: No such file or directory', 'compilation terminated.', 'exit status 1', 'Compilation error: BLEDevice.h: No such file or directory'], 'mauvaise carte (compilation)');
      }
      if (st.core !== 'esp32' && st.board !== 'Arduino Nano ESP32') return fail(['Error: platform esp32:esp32 is not installed', 'Compilation error: platform not installed'], 'paquet esp32 by Espressif absent');
      var size = 1000000 + Math.floor(Math.random() * 90000);
      out(['Le croquis utilise ' + size + ' octets (' + Math.round(size / 13107.2) + '%) de l\'espace de stockage de programmes. Le maximum est de 1310720 octets.',
        'Les variables globales utilisent 45120 octets (13%) de mémoire dynamique, ce qui laisse 282560 octets pour les variables locales. Le maximum est de 327680 octets.']);
      if (!st.port) return fail(['Failed uploading: no upload port provided'], 'aucun port choisi');
      if (ports(W, st).indexOf(st.port) < 0) return fail(['Port ' + st.port + ' introuvable.', 'Failed uploading: uploading error: exit status 2'], 'port absent');
      out(['esptool.py v4.8.1', 'Serial port ' + st.port, 'Connecting...']);
      if (st.port.indexOf('Bluetooth') >= 0) return setTimeout(function () { fail(['', 'A fatal error occurred: Failed to connect to ESP32: No serial data received.', 'Failed uploading: uploading error: exit status 2'], 'port Bluetooth choisi'); }, 1200);
      boot.disabled = false;
      var dots = 0;
      timer = setInterval(function () {
        cons.innerHTML = cons.innerHTML.replace(/Connecting(\.*_*)\n$/, function (m, p) { return 'Connecting' + p + (dots % 6 === 5 ? '_' : '.') + '\n'; });
        dots++;
        var ok = !W.c.needBoot || bootPressed;
        if (ok && dots > 6) { clearInterval(timer); boot.disabled = true; return flash(); }
        if (dots > 24) {
          clearInterval(timer);
          fail(['', 'A fatal error occurred: Failed to connect to ESP32: Wrong boot mode detected (0x13)! The chip needs to be in download mode.', 'Failed uploading: uploading error: exit status 2'], 'mode de démarrage (BOOT non maintenu)');
        }
      }, 200);
    };
    function flash() {
      if (st.board === 'ESP32S3 Dev Module' || st.board === 'Arduino Nano ESP32') return fail(['', 'A fatal error occurred: This chip is ESP32, not ESP32-S3. Wrong --chip argument?', 'Failed uploading: uploading error: exit status 2'], 'mauvais modèle d\'ESP32 dans le menu Carte');
      out(['Chip is ESP32-D0WD-V3 (revision v3.0)', 'Features: WiFi, BT, Dual Core, 240MHz', 'Crystal is 40MHz', 'Uploading stub...', 'Running stub...', 'Stub running...', 'Changing baud rate to 921600', 'Changed.', 'Configuring flash size...']);
      var pct = 0;
      var t2 = setInterval(function () {
        pct += 12 + Math.floor(Math.random() * 10);
        if (pct >= 100) {
          clearInterval(t2);
          out(['Writing at 0x0010f2a0... (100 %)', 'Wrote ' + 1000000 + ' bytes at 0x00010000 in 9.8 seconds.', 'Hash of data verified.', '', 'Leaving...', 'Hard resetting via RTS pin...'], 'ok');
          up.disabled = false;
          W.c.fw = JSON.parse(JSON.stringify(cfg.params || RA.state().params));
          RA.log((cfg.label || 'Téléversement') + ' réussi : programme envoyé dans l\'ESP32 (seuil ' + W.c.fw.seuil + ' cm, vitesse ' + W.c.fw.vitesse + ').', 'ok');
          RA.save();
          if (cfg.onSuccess) cfg.onSuccess();
          return;
        }
        out(['Writing at 0x000' + (0x10000 + pct * 9000).toString(16) + '... (' + pct + ' %)']);
      }, 250);
    }
  }

  RA.ide = { upload: upload, ports: ports, realPort: realPort, URLS: URLS, BOARDS: BOARDS };

  function renderCarte(el, ctx) {
    var st = mainIde();
    function draw(msg) {
      var html = '<div class="ide"><div class="ide-bar"><strong>Arduino IDE → Réglages</strong></div><p>URL de gestionnaire de cartes supplémentaires :</p><div class="choices">' +
        URLS.map(function (x, i) { return '<button type="button" data-u="' + i + '" class="' + (st.url === x.u ? 'sel' : '') + '"><code>' + RA.esc(x.u) + '</code></button>'; }).join('') + '</div>';
      if (st.url) {
        var src = URLS.filter(function (x) { return x.u === st.url; })[0].ok;
        html += '<div class="ide-bar"><strong>Gestionnaire de cartes</strong> — recherche « esp32 »</div>';
        if (!src) html += '<pre class="console"><span class="err">Error downloading https://github.com/espressif/arduino-esp32: le fichier n\'est pas un index de cartes valide.</span></pre>';
        else {
          var res = src === 'esp32' ? [['esp32', 'esp32 by Espressif Systems'], ['arduino', 'Arduino ESP32 Boards by Arduino']] : [['esp8266', 'esp8266 by ESP8266 Community'], ['arduino', 'Arduino ESP32 Boards by Arduino']];
          html += '<div class="choices">' + res.map(function (r) { return '<button type="button" data-c="' + r[0] + '">' + (st.core === r[0] ? '✓ installé — ' : 'Installer — ') + RA.esc(r[1]) + '</button>'; }).join('') + '</div>';
        }
      }
      html += '</div><div id="cfb">' + (msg || '') + '</div>';
      el.innerHTML = html;
      el.querySelectorAll('[data-u]').forEach(function (b) { b.onclick = function () { st.url = URLS[+b.getAttribute('data-u')].u; ctx.log('Phase 5 : URL de cartes renseignée : ' + st.url); ctx.save(); draw(); }; });
      el.querySelectorAll('[data-c]').forEach(function (b) {
        b.onclick = function () {
          var k = b.getAttribute('data-c');
          st.core = k; ctx.save();
          ctx.log('Phase 5 : paquet installé : ' + b.textContent.replace(/^.*— /, '') + '.', k === 'esp32' ? 'ok' : 'warn');
          if (k === 'esp32') {
            draw('<pre class="console">Téléchargement de esp32:xtensa-esp-elf-gcc…\nTéléchargement de esp32:esptool_py…\nInstallation de esp32:esp32…\n<span class="ok">Plateforme esp32:esp32 installée</span></pre><button type="button" class="btn" id="cDone">Étape suivante</button>');
            el.querySelector('#cDone').onclick = ctx.complete;
          } else draw('<p class="' + (ctx.help === 2 ? '' : 'bad-msg') + '">Installé. ' + (ctx.help === 2 ? '' : 'Mais ce paquet ne contient pas « ESP32 Dev Module » : ce n\'est pas celui de ta carte.') + '</p>');
        };
      });
    }
    ctx.hint(el, 'L\'URL correcte vient de la documentation d\'Espressif et se termine par package_esp32_index.json.');
    var box = document.createElement('div'); el.appendChild(box); el = box;
    draw();
  }

  function renderPort(el, ctx) {
    var st = mainIde(), W = RA.world(), diag = el;
    function draw(note) {
      var list = ports(W, st), s = RA.solve(W, {});
      var html = '<div class="power">Câble : <strong>' + (st.plugged ? 'branché' : 'débranché') + '</strong> — LED rouge de l\'ESP32 : <strong>' + (st.plugged && s.esp ? 'allumée' : 'éteinte') + '</strong></div>' +
        '<p><button type="button" class="btn ghost" id="plug">' + (st.plugged ? 'Débrancher le câble USB' : 'Brancher le câble USB') + '</button> ' +
        '<button type="button" class="btn ghost" id="sys">Rapport système → USB</button> ' +
        '<button type="button" class="btn ghost" id="cable">Prendre l\'autre câble USB</button></p>' +
        '<div class="ide"><div class="ide-bar"><strong>Outils → Carte</strong></div><div class="pick">' +
        BOARDS.map(function (b) { return '<button type="button" data-b="' + RA.esc(b) + '" class="' + (st.board === b ? 'sel' : '') + '">' + RA.esc(b) + '</button>'; }).join('') + '</div>' +
        '<div class="ide-bar"><strong>Outils → Port</strong></div><div class="pick">' +
        list.map(function (p) { return '<button type="button" data-p="' + RA.esc(p) + '" class="' + (st.port === p ? 'sel' : '') + '"><code>' + RA.esc(p) + '</code></button>'; }).join('') + '</div></div>' +
        '<div id="pfb">' + (note || '') + '</div><p><button type="button" class="btn" id="pDone">Carte et port choisis : étape suivante</button></p>';
      el.innerHTML = html;
      el.querySelector('#plug').onclick = function () {
        st.plugged = !st.plugged; W.c.usb = st.plugged;
        ctx.log('Phase 5 : câble USB ' + (st.plugged ? 'branché' : 'débranché') + '.');
        if (st.plugged) RA.powerCheck(W);
        ctx.save(); draw();
      };
      el.querySelector('#sys').onclick = function () {
        var seen = st.plugged && st.cable === 'data' && !RA.isBroken('esp32');
        draw('<pre class="console">Arborescence des périphériques USB :\n  Contrôleur de bus USB\n' + (seen ? '    ' + (W.c.chip === 'CP2102' ? 'CP2102 USB to UART Bridge Controller' : 'USB Serial (CH340)') + '\n' : '    (aucun périphérique série)\n') + '</pre>');
        ctx.log('Phase 5 : rapport système USB consulté.');
      };
      el.querySelector('#cable').onclick = function () {
        st.cable = st.cable === 'data' ? 'charge' : 'data';
        var f = RA.activeFault(W, 'mauvais_port');
        ctx.log('Phase 5 : changement de câble USB (' + (st.cable === 'data' ? 'câble de données acheté en phase 1' : 'vieux câble de téléphone') + ').');
        if (f && f.variante === 'cable' && st.cable === 'data') { RA.state().found[f.id] = true; ctx.log('Phase 5 : le premier câble était « charge seulement » : panne trouvée.', 'ok'); }
        ctx.save(); draw();
      };
      el.querySelectorAll('[data-b]').forEach(function (b) { b.onclick = function () { st.board = b.getAttribute('data-b'); ctx.save(); draw(); }; });
      el.querySelectorAll('[data-p]').forEach(function (b) { b.onclick = function () { st.port = b.getAttribute('data-p'); ctx.log('Phase 5 : port choisi : ' + st.port + '.'); ctx.save(); draw(); }; });
      el.querySelector('#pDone').onclick = function () {
        if (ctx.help < 2 && (!st.board || !st.port)) { el.querySelector('#pfb').innerHTML = '<p class="bad-msg">Choisis une carte et un port.</p>'; return; }
        ctx.complete();
      };
    }
    ctx.hint(diag, 'Débranche, regarde la liste des ports, rebranche : le port qui apparaît est celui de la carte. S\'il n\'apparaît jamais alors que la LED s\'allume, soupçonne le câble.');
    var box = document.createElement('div'); el.appendChild(box); el = box;
    draw();
  }

  function renderUpload(el, ctx) {
    var st = mainIde(), W = RA.world();
    if (!st.plugged) { st.plugged = true; W.c.usb = true; RA.save(); }
    var box = document.createElement('div'); el.appendChild(box);
    ctx.hint(el, 'Lis la dernière ligne rouge de la console : elle dit quoi corriger. Pour changer de port ou de carte, reviens à l\'étape précédente.');
    var res = document.createElement('div'); el.appendChild(res);
    upload(box, { W: W, st: st, help: ctx.help, label: 'Phase 5 : téléversement', onSuccess: function () {
      var f = RA.activeFault(W, 'mauvais_port');
      if (f) { RA.state().found[f.id] = true; ctx.log('Phase 5 : problème de port/câble résolu.', 'ok'); }
      res.innerHTML = '<p class="ok-msg">Programme téléversé. L\'ESP32 a redémarré avec robot.ino.</p><button type="button" class="btn" id="uDone">Étape suivante</button>';
      res.querySelector('#uDone').onclick = function () { st.plugged = false; W.c.usb = false; RA.save(); ctx.complete(); };
    } });
  }

  RA.definePhase(5, {
    steps: [
      { id: 'ide', title: 'Installer l\'Arduino IDE', html: LESSON_IDE },
      { id: 'carte', title: 'Ajouter la carte ESP32', html: LESSON_CARTE, render: renderCarte },
      { id: 'port', title: 'Choisir la carte et le port', html: LESSON_PORT, render: renderPort },
      { id: 'upload', title: 'Téléverser', html: LESSON_UPLOAD, render: renderUpload },
      { id: 'quiz', title: 'Quiz de validation', html: '<p>8 questions, au moins 7 bonnes réponses.</p>', quiz: QUIZ, pass: 0.8 }
    ]
  });
})();

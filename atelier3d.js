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
      { m: 'b', s: [0.3, 0.6, 0.8], p: [-3.4, 1.6, 0], c: '#c08a00' }] },
    roue: { nom: 'Roue', p: [
      { m: 'c', s: [6.6, 2.6, 6.6], p: [0, 3.3, 0], r: 'x', c: '#222222' },
      { m: 'c', s: [3.4, 2.7, 3.4], p: [0, 3.3, 0], r: 'x', c: '#f2c200' }] },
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
      { m: 'b', s: [2.3, 2, 1.6], p: [0, 1.2, -0.6], c: '#202020' },
      { m: 'b', s: [0.9, 1, 3], p: [-1.6, 0.7, 0.3], c: '#2563eb' },
      { m: 'b', s: [0.9, 1, 3], p: [1.6, 0.7, 0.3], c: '#2563eb' }] },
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
      { m: 'c', s: [1.6, 1.2, 1.6], p: [1.3, 1.3, 0.1], r: 'z', c: '#d1d5db' }] },
    inter: { nom: 'Interrupteur', p: [
      { m: 'b', s: [1.9, 1.3, 1.3], p: [0, 0.65, 0], c: '#1f1f1f' },
      { m: 'c', s: [0.4, 0.9, 0.4], p: [0.3, 1.6, 0], c: '#e5e7eb' }] }
  };

  /* Pièces sur le bureau au départ (à droite du tapis), avec leur rotation de départ. */
  var START = [
    ['support', 'support', 14, -20, 0], ['chassis', 'chassis', 30, -18, 90], ['moteur1', 'moteur', 14, -4, 90], ['moteur2', 'moteur', 22, -4, 270],
    ['roue1', 'roue', 32, 2, 90], ['roue2', 'roue', 42, 2, 90], ['folle', 'folle', 48, -10, 0], ['coupleur', 'coupleur', 16, 12, 0],
    ['l298n', 'l298n', 26, 14, 0], ['esp32', 'esp32', 36, 16, 90], ['hcsr04', 'hcsr04', 46, 18, 180], ['inter', 'inter', 50, -22, 0]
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
      t: 'Pose l\'interrupteur à l\'avant droit, facile à atteindre.', d: 'Tu dois pouvoir couper le robot vite, même quand il roule.' }
  ];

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

    app.innerHTML = '<section class="a3d"><p class="crumb"><button type="button" class="link" data-home>← Accueil</button></p>' +
      '<h1>Atelier 3D · montage du châssis</h1><p class="small">Mode libre : il ne compte pas pour la progression des phases. Glisse une pièce pour la prendre et la poser. ' +
      'Pour la tourner de 90° : touche <strong>R</strong> pendant que tu la tiens, ou double-clic (double-tap) dessus. Glisse sur le fond pour tourner autour du bureau, molette ou boutons +/− pour zoomer.</p>' +
      '<div class="a3d-wrap"><div class="a3d-view"><canvas id="a3dCv" aria-label="Bureau en 3D avec les pièces du robot"></canvas><div class="a3d-tip" id="a3dTip" hidden></div>' +
      '<div class="a3d-cam"><button type="button" class="btn small ghost" data-v="iso">Vue 3/4</button><button type="button" class="btn small ghost" data-v="top">Dessus</button><button type="button" class="btn small ghost" data-v="front">Face</button>' +
      '<button type="button" class="btn small ghost" data-z="-1">+</button><button type="button" class="btn small ghost" data-z="1">−</button><button type="button" class="btn small ghost" id="a3dReset">Tout remettre sur le bureau</button></div></div>' +
      '<aside class="a3d-steps"><h2>Instructions</h2><ol id="a3dList"></ol><div id="a3dMsg" aria-live="polite"></div></aside></div></section>';

    var cv = document.getElementById('a3dCv'), tip = document.getElementById('a3dTip'), list = document.getElementById('a3dList'), msgEl = document.getElementById('a3dMsg');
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
    var VIEWS = { iso: { th: 30, ph: 45, d: 100, t: [12, 0, 0] }, top: { th: 0, ph: 85, d: 80, t: [0, 0, 0] }, front: { th: 0, ph: 12, d: 45, t: [O[0], 3, O[2]] } };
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
        var p = P[k], M = partM(p), lift = k === held ? 1.06 : 1;
        DEFS[p.kind].p.forEach(function (q) {
          var c = rgba(q.c, 1);
          if (k === hover && k !== held) c = [c[0] * 1.15 + 0.05, c[1] * 1.15 + 0.05, c[2] * 1.15 + 0.05, 1];
          prim(M, q, lift > 1 ? [Math.min(1, c[0] * 1.1), Math.min(1, c[1] * 1.1), Math.min(1, c[2] * 1.1), 1] : c);
        });
      });
      // transparents : ombre de la pièce tenue, fantôme de l'instruction en cours ou de l'emplacement visé
      gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
      if (held) {
        var h = P[held], f = footprint(h), top = stackTop(held, h.x, h.z);
        prim(I, { m: 'b', M: mul(trans((f.lo[0] + f.hi[0]) / 2, top + 0.05, (f.lo[2] + f.hi[2]) / 2), scal(f.hi[0] - f.lo[0], 0.05, f.hi[2] - f.lo[2])) }, [0, 0, 0, 0.25]);
      }
      var g = near || curStep();
      if (g) {
        var kind = g.kind, gp = { kind: kind, x: O[0] + g.p[0], y: g.p[1], z: O[2] + g.p[2], yaw: g.yaws[0] };
        var col = near ? [0.1, 0.75, 0.3, 0.45] : [0.1, 0.55, 0.95, 0.28];
        DEFS[kind].p.forEach(function (q) { prim(partM(gp), q, col); });
      }
      gl.depthMask(true); gl.disable(gl.BLEND);
    }
    function redraw() { if (!raf) raf = requestAnimationFrame(draw); }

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
      if (!cur) say('<strong>Châssis monté !</strong> Toutes les pièces sont à leur place. En vrai, vérifie maintenant chaque vis à la main : rien ne doit bouger, les roues doivent tourner librement. La suite (câblage, essais) se fait dans les phases 4 à 7.', 'ok-msg');
    }

    /* ---- Glisser-déposer ---- */
    var drag = null, lastTap = { k: null, t: 0 };
    function nearestSlot(k) {
      var p = P[k], best = null, bd = 3.2;
      SLOTS.forEach(function (s) {
        if (s.kind !== p.kind || !slotOpen(s)) return;
        var d = Math.hypot(p.x - (O[0] + s.p[0]), p.z - (O[2] + s.p[2]));
        if (d < bd) { bd = d; best = s; }
      });
      return best;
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
      var R = ray(e), k = pick(R);
      drag = { x: e.clientX, y: e.clientY, k: null, moved: false, th: cam.th, ph: cam.ph };
      if (k) {
        var deps = P[k].slot ? dependents(k) : [];
        if (deps.length) { say('Impossible de retirer « ' + RA.esc(DEFS[P[k].kind].nom) + ' » : « ' + RA.esc(DEFS[P[deps[0]].kind].nom) + ' » est fixé dessus. Retire d\'abord ce qui est au-dessus.', 'bad-msg'); drag.k = null; drag.blocked = true; return; }
        drag.k = k;
      }
    });
    cv.addEventListener('pointermove', function (e) {
      var R = ray(e);
      if (!drag) { var h = pick(R); if (h !== hover) { hover = h; redraw(); } tip.hidden = !h; if (h) { tip.textContent = DEFS[P[h].kind].nom; tip.style.left = (e.offsetX + 14) + 'px'; tip.style.top = (e.offsetY + 10) + 'px'; } return; }
      var dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (!drag.moved && Math.abs(dx) + Math.abs(dy) < 5) return;
      if (!drag.moved && drag.k) { // on soulève la pièce
        held = drag.k;
        if (P[held].slot) { RA.log('Atelier 3D : « ' + DEFS[P[held].kind].nom + ' » démonté.'); P[held].slot = null; }
        tip.hidden = true;
      }
      drag.moved = true;
      if (held) {
        var pt = onDesk(R);
        if (pt) { var p = P[held]; p.x = pt[0]; p.z = pt[1]; p.y = stackTop(held, p.x, p.z) + 2.5; near = nearestSlot(held); }
      } else if (!drag.blocked) {
        cam.th = drag.th - dx * 0.4; cam.ph = Math.max(5, Math.min(88, drag.ph + dy * 0.3));
      }
      redraw();
    });
    function release(e) {
      if (!drag) return;
      var d = drag; drag = null;
      if (held) {
        var p = P[held], s = nearestSlot(held), nom = DEFS[p.kind].nom;
        if (s && s.yaws.indexOf(p.yaw) >= 0) {
          p.x = O[0] + s.p[0]; p.y = s.p[1]; p.z = O[2] + s.p[2]; p.slot = s.id;
          RA.log('Atelier 3D : « ' + nom + ' » fixé (' + s.id + ').', 'ok');
          say('« ' + RA.esc(nom) + ' » est en place.', 'ok-msg');
        } else {
          p.y = stackTop(held, p.x, p.z);
          if (s) { RA.log('Atelier 3D : « ' + nom + ' » mal orienté, refusé.', 'warn'); say(RA.txt(s.bad || 'Mauvaise orientation : tourne la pièce (R ou double-clic).'), 'bad-msg'); }
        }
        held = null; near = null; steps(); RA.save();
      } else if (!d.moved && d.k) { // simple tap : double tap = rotation
        var now = Date.now();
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
      if ((e.key === 'r' || e.key === 'R') && held) { e.preventDefault(); rotate(held); near = nearestSlot(held); }
    }
    window.addEventListener('keydown', onKey);
    window.addEventListener('resize', redraw);
    app.querySelectorAll('[data-v]').forEach(function (b) { b.onclick = function () { var v = VIEWS[b.getAttribute('data-v')]; cam = { th: v.th, ph: v.ph, d: v.d, t: v.t.slice() }; save(); redraw(); }; });
    app.querySelectorAll('[data-z]').forEach(function (b) { b.onclick = function () { cam.d = Math.max(20, Math.min(160, cam.d * (b.getAttribute('data-z') === '1' ? 1.2 : 0.83))); save(); redraw(); }; });
    document.getElementById('a3dReset').onclick = function () {
      if (!window.confirm('Remettre toutes les pièces en vrac sur le bureau ?')) return;
      st.parts = P = freshParts(); RA.log('Atelier 3D : toutes les pièces remises sur le bureau.'); RA.save();
      msgEl.innerHTML = ''; steps(); redraw();
    };
    steps();
    redraw();
    // accès pour les tests automatiques : position à l'écran d'un point du monde
    RA.atelier3dView = { parts: P, O: O, project: function (x, y, z) { camera(); var v = xf(VP, [x, y, z], 1), r = cv.getBoundingClientRect(); return [r.left + (v[0] + 1) / 2 * r.width, r.top + (1 - v[1]) / 2 * r.height]; } };
  }

  RA.atelier3d = open;
  RA.atelier3dData = { DEFS: DEFS, SLOTS: SLOTS, START: START }; // pour les tests
})();

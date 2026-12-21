/* Robot Academy — vérifications de la logique, sans navigateur : node test.js */
'use strict';
var assert = require('assert');
var fs = require('fs');
var RA = require('./core.js');

/* ---------- Tirage des pannes ---------- */
var types = RA.FAULT_TYPES.map(function (t) { return t.type; });
for (var i = 0; i < 1000; i++) {
  var f = RA.drawFaults(), seen = {};
  assert.strictEqual(f.length, 3, '3 pannes par partie');
  f.forEach(function (x) {
    assert.ok(types.indexOf(x.type) >= 0, 'type connu : ' + x.type);
    assert.ok(!seen[x.type], 'pas deux pannes du même type');
    seen[x.type] = true;
    if (x.type === 'fil_coupe') assert.ok(x.dupont >= 1 && x.dupont <= RA.WIRES.length, 'fil existant');
    if (x.type === 'pile_faible') { assert.ok(x.pile >= 1 && x.pile <= 6); assert.ok(x.tension >= 0.75 && x.tension <= 1.1); }
    if (x.type === 'soudure_froide' || x.type === 'moteur_inverse') assert.ok(x.moteur === 'G' || x.moteur === 'D');
    if (x.type === 'mauvais_port') assert.ok(x.variante === 'port' || x.variante === 'cable');
  });
}
console.log('OK : tirage des pannes (1000 parties).');

/* ---------- Câblage : structure ---------- */
RA.WIRES.forEach(function (w) { assert.ok(RA.TERMS[w.a] && RA.TERMS[w.b], 'borne connue : ' + w.id); });
function wires(list) { return list.map(function (w, k) { return { a: w.a, b: w.b, n: k + 1 }; }); }
function without(id) { return RA.WIRES.filter(function (w) { return w.id !== id; }); }
function world(list, faults, opts) {
  var c = RA.freshCircuit();
  c.wires = wires(list); c.jumpers.ENA = false; c.jumpers.ENB = false; c.sw = true;
  c.rm = { G: 6.5, D: 6.5 }; c.cellV = [1.6, 1.6, 1.6, 1.6, 1.6, 1.6]; c.vstart = { G: 2, D: 2 }; c.gain = { G: 1, D: 1 }; // valeurs moyennes : test reproductible
  Object.keys(opts || {}).forEach(function (k) { c[k] = opts[k]; });
  return { c: c, faults: faults || [], found: {}, broken: {} };
}

assert.deepStrictEqual(RA.check(wires(RA.WIRES)), [], 'schéma exact accepté');
assert.deepStrictEqual(RA.check(wires(RA.WIRES.filter(function (w) { return w.bloc === 'puissance'; })), ['puissance']), [], 'bloc puissance seul accepté');
var miss = RA.check(wires(without('IN1')));
assert.ok(miss.length === 1 && miss[0].k === 'manque' && miss[0].w.id === 'IN1', 'fil manquant détecté');
var turned = RA.WIRES.map(function (w) {
  var m = { 'R1:1': 'R1:2', 'R1:2': 'R1:1', 'MG:1': 'MG:2', 'MG:2': 'MG:1' };
  return { a: m[w.a] || w.a, b: m[w.b] || w.b };
});
assert.deepStrictEqual(RA.check(wires(turned)), [], 'résistance et moteur retournés acceptés');
var ledOtherGnd = without('LED-').concat([{ a: 'D:K', b: 'L:GND' }]);
assert.deepStrictEqual(RA.check(wires(ledOtherGnd)), [], 'n\'importe quel GND convient');
var wrongPin = without('IN1').concat([{ a: 'L:IN1', b: 'E:D13' }]);
assert.ok(RA.check(wires(wrongPin)).some(function (e) { return e.k === 'faux'; }), 'mauvaise broche détectée');
console.log('OK : contrôle de structure du câblage.');

/* ---------- Câblage : erreurs dangereuses ---------- */
function parts(W) { return RA.dangers(W).map(function (d) { return d.part; }); }
assert.deepStrictEqual(parts(world(RA.WIRES)), [], 'schéma exact sans danger');
var echoDirect = RA.WIRES.filter(function (w) { return ['ECHO', 'DIV', 'R2K', 'R2G'].indexOf(w.id) < 0; }).concat([{ a: 'H:ECHO', b: 'E:D18' }]);
assert.deepStrictEqual(parts(world(echoDirect)), ['esp32'], 'ECHO sans pont diviseur');
var reversed = RA.WIRES.map(function (w) { var m = { P6: 'P0', P0: 'P6' }; return { a: m[w.a] || w.a, b: m[w.b] || w.b }; });
assert.ok(parts(world(reversed)).indexOf('l298n') >= 0, 'piles inversées');
assert.ok(parts(world(RA.WIRES.concat([{ a: 'L:5V', b: 'L:GND' }]))).indexOf('l298n') >= 0, '5V relié à GND');
var esp9v = without('5V-VIN').concat([{ a: 'L:12V', b: 'E:VIN' }]);
assert.deepStrictEqual(parts(world(esp9v)), ['esp32'], 'ESP32 sur les piles');
var jumpers = world(RA.WIRES); jumpers.c.jumpers.ENA = true;
assert.deepStrictEqual(parts(jumpers), ['esp32'], 'cavalier ENA laissé avec GPIO32 câblée');
assert.deepStrictEqual(parts(world(RA.WIRES.concat([{ a: 'P6', b: 'P0' }]))), ['coupleur'], 'court-circuit des piles');
var off = world(echoDirect); off.c.sw = false;
assert.deepStrictEqual(parts(off), [], 'aucun danger interrupteur coupé');
console.log('OK : erreurs dangereuses (ECHO direct, piles inversées, 5V-GND, ESP32 en 9 V, cavalier, court-circuit).');

/* ---------- Tensions ---------- */
function near(x, want, tol, msg) { assert.ok(Math.abs(x - want) <= tol, msg + ' : ' + x.toFixed(3) + ' au lieu de ' + want); }
var W = world(RA.WIRES), s = RA.solve(W, {});
near(s.Vl298, 9.6, 0.3, 'tension à la borne 12V');
near(s.v('L:5V') - s.v('L:GND'), 5, 0.05, 'sortie 5 V');
near(s.v('E:3V3') - s.v('E:GND'), 3.3, 0.05, '3,3 V de l\'ESP32');
assert.ok(s.esp && s.hc, 'ESP32 et capteur alimentés');
var fwd = { D26: 1, D27: 0, D32: 0.8, D14: 1, D25: 0, D33: 0.8, D5: 0, D4: 1, D23: 1 };
s = RA.solve(W, { gpio: fwd, echo: true });
near(s.d18, 3.33, 0.1, 'écho ramené par le pont diviseur');
assert.ok(s.motor('G') > 3 && s.motor('D') > 3, 'les deux moteurs avancent');
assert.ok(s.led && s.buzz, 'LED et buzzer actifs');
var back = RA.solve(W, { gpio: { D26: 0, D27: 1, D32: 1, D14: 0, D25: 1, D33: 1 } });
assert.ok(back.motor('G') < -3, 'marche arrière');
var dividerSwapped = without('R2K').filter(function (w) { return w.id !== 'ECHO' && w.id !== 'R2G'; })
  .concat([{ a: 'H:ECHO', b: 'R2:1' }, { a: 'R2:2', b: 'R1:2' }, { a: 'R1:1', b: 'L:GND' }]);
assert.ok(RA.solve(world(dividerSwapped), { gpio: fwd, echo: true }).d18 < 2.47, 'pont inversé : écho trop faible pour être lu');
var weak = world(RA.WIRES, [{ id: 'F1', type: 'pile_faible', pile: 3, tension: 0.9 }]);
assert.ok(!RA.solve(weak, { gpio: fwd, load: 'stall' }).esp, 'pile faible : l\'ESP32 redémarre au démarrage des deux moteurs');
assert.ok(RA.solve(weak, { gpio: { D26: 1, D27: 0, D32: 1, D14: 0, D25: 0, D33: 0 }, load: 'stall' }).esp, 'pile faible : un seul moteur passe');
var in1Index = RA.WIRES.map(function (w) { return w.id; }).indexOf('IN1') + 1;
var cut = world(RA.WIRES, [{ id: 'F1', type: 'fil_coupe', dupont: in1Index }]);
near(RA.solve(cut, { gpio: fwd }).motor('G'), 0, 0.2, 'fil IN1 coupé : le moteur gauche n\'avance pas');
var usbOnly = world([], [], { sw: false, usb: true });
assert.ok(RA.solve(usbOnly, {}).esp, 'ESP32 alimentée par l\'USB seul');
console.log('OK : tensions, moteurs, pont diviseur, pile faible, fil coupé, USB.');

/* ---------- Résistances (hors tension) ---------- */
var Woff = world(RA.WIRES); Woff.c.sw = false;
near(RA.ohms(Woff, 'H:ECHO', 'E:D18'), 1000, 20, 'résistance 1 kΩ dans le circuit');
near(RA.ohms(world([]), 'R2:1', 'R2:2'), 2000, 40, 'résistance 2 kΩ seule');
assert.ok(RA.ohms(Woff, 'L:IN1', 'E:D26') < 1, 'continuité d\'un fil');
var cutOff = world(RA.WIRES, [{ id: 'F1', type: 'fil_coupe', dupont: in1Index }]); cutOff.c.sw = false;
assert.strictEqual(RA.ohms(cutOff, 'L:IN1', 'E:D26'), Infinity, 'fil coupé : pas de continuité');
assert.ok(RA.measure(W, 'cont', 'L:IN1', 'E:D26').live, 'continuité sous tension signalée');
console.log('OK : ohmmètre et continuité.');

/* ---------- robot.ino identique au code expliqué en phase 6 ---------- */
var def6 = null;
global.RA = { definePhase: function (n, d) { def6 = d; }, TERMS: RA.TERMS };
require('./phases/p6.js');
var code = def6.code.map(function (b) { return b.code; }).join('');
assert.strictEqual(code, fs.readFileSync(__dirname + '/robot.ino', 'utf8'), 'robot.ino = code affiché en phase 6');
['IN1 = 26', 'IN2 = 27', 'IN3 = 14', 'IN4 = 25', 'ENA = 32', 'ENB = 33', 'TRIG = 5', 'ECHO = 18', 'LED = 4', 'BUZZER = 23', 'non testé sur le matériel'].forEach(function (t) {
  assert.ok(code.indexOf(t) >= 0, 'robot.ino contient « ' + t + ' »');
});
console.log('OK : robot.ino conforme au câblage et identique au code de la phase 6.');

/* ---------- Phase 7 : sens des roues, panne « moteur inversé » et sa réparation ---------- */
RA.definePhase = function () {};
global.RA = RA;
require('./phases/p7.js');
function bench(faults) { var w = world(RA.WIRES, faults); w.c.fw = { seuil: 20, vitesse: 200, trimG: 0, trimD: 0 }; w.c.usb = true; return w; }
var b0 = bench([]), r0 = RA.bench.drive(b0, 'F', 1, 1);
assert.ok(r0.G.dir === 1 && r0.D.dir === 1, 'F sans panne : les deux roues avancent');
var b1 = bench([{ id: 'F1', type: 'moteur_inverse', moteur: 'G' }]), r1 = RA.bench.drive(b1, 'F', 1, 1);
assert.ok(r1.G.dir === -1 && r1.D.dir === 1, 'moteur gauche inversé : la roue gauche recule');
b1.found.F1 = true;
assert.strictEqual(RA.bench.drive(b1, 'F', 1, 1).G.dir, 1, 'fils inversés au bornier : la roue gauche avance');
b0.c.swapM = { D: true };
assert.strictEqual(RA.bench.drive(b0, 'F', 1, 1).D.dir, -1, 'inverser les fils d\'un moteur sain le fait reculer');
assert.ok(!RA.bench.drive(b0, 'F', 0.1, 0.1).G.turn, 'PWM trop faible : la roue ne démarre pas');
assert.ok(RA.bench.sensorOK(bench([])), 'capteur lu à travers le pont diviseur');
console.log('OK : phase 7, sens des moteurs, PWM minimale, capteur.');

/* ---------- Atelier 3D : chaque borne du schéma existe sur une pièce, chaque pièce a un emplacement ---------- */
require('./atelier3d.js');
var A3 = RA.atelier3dData;
RA.WIRES.forEach(function (w) { [w.a, w.b].forEach(function (t) { assert.ok(A3.TPOS[t], 'borne 3D pour ' + t); }); });
Object.keys(A3.TPOS).forEach(function (t) {
  assert.ok(RA.TERMS[t], 'borne 3D connue de core.js : ' + t);
  assert.ok(A3.SLOTS.some(function (s) { return s.id === A3.TPOS[t][0]; }), 'emplacement de la borne ' + t);
});
A3.START.forEach(function (s) { assert.ok(A3.SLOTS.some(function (x) { return x.kind === s[1]; }), 'emplacement pour ' + s[0]); });
console.log('OK : atelier 3D, bornes et emplacements cohérents avec le schéma.');

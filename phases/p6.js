/* Robot Academy — Phase 6 : Comprendre le code (robot.ino bloc par bloc), quiz, réglage du seuil et de la vitesse.
   Partie 1 : DONNÉES (le code exact de robot.ino découpé en blocs + explications). Partie 2 : LOGIQUE.
   test.js vérifie que la concaténation des blocs est identique au fichier robot.ino. */
(function () {
  'use strict';

  /* ============================ DONNÉES ============================ */

  var CODE = [
    { t: 'En-tête', code: `/*
  Robot Academy - firmware du robot 2 roues (ESP32 DevKit)
  ATTENTION : non testé sur le matériel. A vérifier pas à pas, roues en l'air.

  Reçoit en Bluetooth Low Energy (service UART Nordic) des commandes d'une lettre :
    F avancer, B reculer, L tourner à gauche, R tourner à droite, S stop,
    W allumer / éteindre la lumière, H klaxon.
  Coupe l'avance si un obstacle est à moins de SEUIL_CM centimètres.

  Écrit pour le paquet « esp32 by Espressif Systems » version 3.x (Arduino IDE).
  Avec la version 2.x : remplacer ledcAttach(broche, freq, bits) par
  ledcSetup(canal, freq, bits) + ledcAttachPin(broche, canal), et écrire
  ledcWrite(canal, valeur) au lieu de ledcWrite(broche, valeur).
*/

`, expl: 'Un <strong>commentaire</strong> : tout ce qui est entre <code>/*</code> et <code>*/</code> (ou après <code>//</code> sur une ligne) est ignoré par l\'ordinateur. Il sert aux humains. Ici : ce que fait le programme, les commandes acceptées, et un avertissement important : ce code n\'a pas été essayé sur un vrai robot. La note sur les versions 2.x / 3.x existe parce que la façon de faire de la {{PWM}} a changé entre ces deux versions du paquet ESP32.' },
    { t: 'Bibliothèques', code: `#include <BLEDevice.h>
#include <BLEServer.h>
#include <BLEUtils.h>
#include <BLE2902.h>

`, expl: '<code>#include</code> ajoute des <strong>bibliothèques</strong> : du code déjà écrit par d\'autres. Ces quatre-là font partie du paquet ESP32 et gèrent le {{BLE}}. C\'est pour ça que la compilation échoue si on choisit une carte Arduino Uno : elle n\'a pas ces fichiers.' },
    { t: 'Réglages', code: `// ---------- Réglages (modifiés en phase 6 et 7) ----------
const int SEUIL_CM = 20;   // distance d'arrêt devant un obstacle, en cm
const int VITESSE = 200;   // vitesse de croisière, de 0 (arrêt) à 255 (maximum)
const int TRIM_G = 0;      // correction du moteur gauche (équilibrage), de -40 à 40
const int TRIM_D = 0;      // correction du moteur droit
const char* NOM_BLE = "RobotAcademy";   // nom visible dans la liste Bluetooth

`, expl: 'Les <strong>constantes</strong> (<code>const</code>) sont des valeurs fixées une fois pour toutes. On les regroupe en haut pour les régler sans fouiller le programme. <code>int</code> veut dire « nombre entier ». <code>SEUIL_CM</code> : à quelle distance on s\'arrête. <code>VITESSE</code> : la force donnée aux moteurs (255 = plein régime). <code>TRIM_G</code>/<code>TRIM_D</code> : petites corrections pour que le robot roule droit (phase 7). <code>NOM_BLE</code> : le nom que tu verras sur l\'iPhone.' },
    { t: 'Câblage', code: `// ---------- Câblage (ne pas modifier) ----------
const int IN1 = 26, IN2 = 27, IN3 = 14, IN4 = 25, ENA = 32, ENB = 33;
const int TRIG = 5, ECHO = 18, LED = 4, BUZZER = 23;

`, expl: 'Le numéro de chaque {{GPIO}} utilisée, exactement comme au câblage : IN1 sur GPIO26, etc. Si un fil est sur une autre broche que celle écrite ici, la fonction correspondante ne marchera pas. Ce sont des numéros de GPIO, pas des numéros de broche physique.' },
    { t: 'Bluetooth et PWM', code: `// ---------- Service UART Nordic (BLE) ----------
#define UART_SERVICE "6E400001-B5A3-F393-E0A9-E50E24DCCA9E"
#define UART_RX      "6E400002-B5A3-F393-E0A9-E50E24DCCA9E"  // le téléphone écrit ici
#define UART_TX      "6E400003-B5A3-F393-E0A9-E50E24DCCA9E"  // le robot répond ici

const int PWM_FREQ = 1000;  // fréquence de la PWM des moteurs, en hertz
const int PWM_BITS = 8;     // résolution : valeurs de 0 à 255

`, expl: 'En BLE, un appareil propose des <strong>services</strong> identifiés par de longs codes (UUID). Le « service UART Nordic » est un standard très répandu qui imite une liaison série : une caractéristique <strong>RX</strong> où le téléphone écrit les commandes, et une <strong>TX</strong> par laquelle le robot répond. Ta page Bluefy utilisera ces mêmes codes. La PWM à 1 000 Hz avec 8 bits donne une vitesse réglable de 0 à 255.' },
    { t: 'Variables d\'état', code: `// ---------- État du robot ----------
char commande = 'S';             // dernière commande de mouvement reçue
bool lumiere = false;            // LED allumée ou non
unsigned long finKlaxon = 0;     // moment (en ms) où le klaxon doit se taire
unsigned long derniereMesure = 0;
long distanceCm = -1;            // -1 = pas de mesure valide
int compteurAffichage = 0;
BLECharacteristic* txChar = nullptr;
volatile char recue = 0;         // commande arrivée par Bluetooth, traitée dans loop()

`, expl: 'Les <strong>variables</strong> changent pendant que le robot fonctionne. <code>char</code> = un caractère, <code>bool</code> = vrai/faux, <code>unsigned long</code> = grand nombre positif (pour le temps en millisecondes). <code>volatile</code> prévient le compilateur que <code>recue</code> est modifiée « par surprise » par le Bluetooth, qui tourne en parallèle du programme principal.' },
    { t: 'Commande des moteurs', code: `int borne(int v) { return v < 0 ? 0 : (v > 255 ? 255 : v); }

// g et d vont de -255 à 255 : positif = en avant, négatif = en arrière, 0 = arrêt
void moteurs(int g, int d) {
  digitalWrite(IN1, g > 0 ? HIGH : LOW);
  digitalWrite(IN2, g < 0 ? HIGH : LOW);
  digitalWrite(IN3, d > 0 ? HIGH : LOW);
  digitalWrite(IN4, d < 0 ? HIGH : LOW);
  ledcWrite(ENA, borne(abs(g)));
  ledcWrite(ENB, borne(abs(d)));
}

`, expl: 'Une <strong>fonction</strong> est un morceau de programme qu\'on peut appeler par son nom. <code>borne</code> garde un nombre entre 0 et 255. <code>moteurs</code> traduit une vitesse signée en ordres pour le {{L298N}} : IN1/IN2 choisissent le sens du moteur gauche (un seul des deux à HIGH), ENA règle sa vitesse en PWM. Même chose à droite avec IN3/IN4/ENB. Si un moteur tourne à l\'envers, on inverse ses deux fils sur le bornier (phase 7).' },
    { t: 'Appliquer une commande', code: `void appliquer() {
  int vg = borne(VITESSE + TRIM_G), vd = borne(VITESSE + TRIM_D);
  switch (commande) {
    case 'F': moteurs(vg, vd); break;     // avancer
    case 'B': moteurs(-vg, -vd); break;   // reculer
    case 'L': moteurs(-vg, vd); break;    // pivoter vers la gauche
    case 'R': moteurs(vg, -vd); break;    // pivoter vers la droite
    default:  moteurs(0, 0);              // S ou inconnu : arrêt
  }
}

`, expl: '<code>switch</code> choisit selon la commande. Pour tourner, le robot <strong>pivote sur place</strong> : une roue avance, l\'autre recule. Les corrections TRIM sont ajoutées à la vitesse de chaque côté. L\'arrêt met ENA/ENB à 0 : les roues sont en <strong>roue libre</strong> (le robot glisse encore un peu avant de s\'arrêter).' },
    { t: 'Mesurer la distance', code: `long mesurerDistance() {
  digitalWrite(TRIG, LOW);
  delayMicroseconds(2);
  digitalWrite(TRIG, HIGH);         // impulsion de 10 microsecondes : « crie ! »
  delayMicroseconds(10);
  digitalWrite(TRIG, LOW);
  unsigned long duree = pulseIn(ECHO, HIGH, 30000UL);  // attend l'écho 30 ms au plus
  if (duree == 0) return -1;        // pas d'écho : rien à portée (ou capteur en panne)
  return duree / 58;                // aller-retour du son : 58 µs par centimètre
}

`, expl: 'On applique la fiche technique du HC-SR04 : impulsion de 10 µs sur TRIG, puis <code>pulseIn</code> chronomètre combien de temps ECHO reste à HIGH. Distance = durée ÷ 58. Si aucun écho n\'arrive en 30 ms (environ 5 m aller-retour), la fonction renvoie -1. Attention : un capteur débranché donne aussi -1, et le robot croit alors que la voie est libre !' },
    { t: 'Répondre au téléphone', code: `void notifier(const char* msg) {
  if (txChar == nullptr) return;
  txChar->setValue((uint8_t*)msg, strlen(msg));
  txChar->notify();
}

`, expl: 'Envoie un petit message au téléphone par la caractéristique TX (par exemple « OBSTACLE »). Si personne n\'est connecté, le message est simplement perdu.' },
    { t: 'Réception Bluetooth', code: `class RxCallbacks : public BLECharacteristicCallbacks {
  void onWrite(BLECharacteristic* c) {
    String v = c->getValue().c_str();   // fonctionne avec les paquets 2.x et 3.x
    if (v.length() > 0) recue = v.charAt(0);
  }
};

class ServeurCallbacks : public BLEServerCallbacks {
  void onConnect(BLEServer* s) { Serial.println("Telephone connecte"); }
  void onDisconnect(BLEServer* s) {
    Serial.println("Telephone deconnecte : arret");
    recue = 'S';                        // sécurité : on s'arrête si la liaison est perdue
    BLEDevice::startAdvertising();      // et on redevient visible
  }
};

`, expl: 'Ces « callbacks » sont des fonctions appelées <strong>automatiquement</strong> par la bibliothèque BLE : quand le téléphone écrit une commande (<code>onWrite</code>), on garde sa première lettre ; quand il se déconnecte, on demande l\'arrêt et on se rend à nouveau visible. C\'est une sécurité importante : sans elle, un robot qui perd la liaison continuerait tout droit.' },
    { t: 'Traiter une commande', code: `void traiter(char c) {
  switch (c) {
    case 'F':
      if (distanceCm > 0 && distanceCm < SEUIL_CM) { notifier("OBSTACLE"); return; }
      commande = c; break;
    case 'B': case 'L': case 'R': case 'S':
      commande = c; break;
    case 'W':
      lumiere = !lumiere;
      digitalWrite(LED, lumiere ? HIGH : LOW);
      return;
    case 'H':
      digitalWrite(BUZZER, HIGH);
      finKlaxon = millis() + 300;       // le klaxon sonne 300 ms sans bloquer le robot
      return;
    default:
      return;                           // lettre inconnue : ignorée
  }
  appliquer();
  Serial.print("Commande : ");
  Serial.println(c);
}

`, expl: 'Une commande d\'avance <strong>F</strong> est refusée s\'il y a déjà un obstacle trop proche. <strong>W</strong> inverse l\'état de la LED. <strong>H</strong> allume le buzzer et note quand l\'éteindre : on n\'utilise pas <code>delay(300)</code>, qui bloquerait tout le robot pendant 300 ms. <code>millis()</code> donne le temps écoulé depuis le démarrage, en millisecondes.' },
    { t: 'setup() : au démarrage', code: `void setup() {
  Serial.begin(115200);                 // moniteur série à 115200 bauds
  pinMode(IN1, OUTPUT); pinMode(IN2, OUTPUT);
  pinMode(IN3, OUTPUT); pinMode(IN4, OUTPUT);
  pinMode(TRIG, OUTPUT); pinMode(ECHO, INPUT);
  pinMode(LED, OUTPUT); pinMode(BUZZER, OUTPUT);
  ledcAttach(ENA, PWM_FREQ, PWM_BITS);
  ledcAttach(ENB, PWM_FREQ, PWM_BITS);
  moteurs(0, 0);

  BLEDevice::init(NOM_BLE);
  BLEServer* serveur = BLEDevice::createServer();
  serveur->setCallbacks(new ServeurCallbacks());
  BLEService* service = serveur->createService(UART_SERVICE);
  txChar = service->createCharacteristic(UART_TX, BLECharacteristic::PROPERTY_NOTIFY);
  txChar->addDescriptor(new BLE2902());
  BLECharacteristic* rx = service->createCharacteristic(UART_RX,
      BLECharacteristic::PROPERTY_WRITE | BLECharacteristic::PROPERTY_WRITE_NR);
  rx->setCallbacks(new RxCallbacks());
  service->start();
  BLEAdvertising* pub = BLEDevice::getAdvertising();
  pub->addServiceUUID(UART_SERVICE);
  pub->setScanResponse(true);
  BLEDevice::startAdvertising();
  Serial.println("Robot pret, en attente d'une connexion BLE");
}

`, expl: '<code>setup()</code> s\'exécute <strong>une seule fois</strong> à chaque démarrage. On ouvre le moniteur série (115200 bauds : il faudra choisir la même vitesse dans l\'IDE), on déclare chaque broche en sortie ou en entrée, on branche la PWM sur ENA et ENB, on arrête les moteurs par sécurité. Puis on crée le serveur BLE, le service UART et ses deux caractéristiques, et on commence à « faire de la publicité » (advertising) : le robot devient visible sous le nom NOM_BLE.' },
    { t: 'loop() : en boucle', code: `void loop() {
  if (recue) {                          // une commande est arrivée
    char c = toupper(recue);
    recue = 0;
    traiter(c);
  }
  unsigned long maintenant = millis();
  if (maintenant - derniereMesure >= 60) {   // le HC-SR04 demande au moins 60 ms entre deux mesures
    derniereMesure = maintenant;
    distanceCm = mesurerDistance();
    if (++compteurAffichage >= 8) {      // affichage environ 2 fois par seconde
      compteurAffichage = 0;
      Serial.print("Distance : ");
      if (distanceCm < 0) Serial.println("hors de portee");
      else { Serial.print(distanceCm); Serial.println(" cm"); }
    }
    if (commande == 'F' && distanceCm > 0 && distanceCm < SEUIL_CM) {
      commande = 'S';
      appliquer();
      Serial.println("Obstacle : arret");
      notifier("OBSTACLE");
    }
  }
  if (finKlaxon != 0 && maintenant >= finKlaxon) {
    digitalWrite(BUZZER, LOW);
    finKlaxon = 0;
  }
}
`, expl: '<code>loop()</code> se répète <strong>sans fin</strong>, des milliers de fois par seconde. À chaque tour : traiter une commande reçue, mesurer la distance toutes les 60 ms, afficher la distance de temps en temps, couper l\'avance si un obstacle est sous le seuil, et éteindre le klaxon à l\'heure prévue. Comme la mesure n\'a lieu que toutes les 60 ms et que le robot roule en roue libre après l\'arrêt, il s\'arrête un peu <strong>plus près</strong> que le seuil : c\'est ce que tu vas observer à l\'étape des réglages.' }
  ];

  var LESSON = `
<p>Tu n'as pas à écrire ce programme : tu dois le <strong>comprendre</strong>, pour savoir quoi vérifier quand le robot ne fait pas ce qu'on attend. Un programme Arduino a toujours deux parties obligatoires :</p>
<ul>
<li><code>setup()</code> : s'exécute une fois au démarrage (préparer les broches, le Bluetooth) ;</li>
<li><code>loop()</code> : se répète sans fin (lire les commandes, mesurer, agir).</li>
</ul>
<h3>Quelques mots de vocabulaire</h3>
<ul>
<li><strong>Instruction</strong> : un ordre, terminé par un point-virgule <code>;</code>.</li>
<li><strong>Commentaire</strong> : texte pour les humains, après <code>//</code> ou entre <code>/*</code> et <code>*/</code>.</li>
<li><strong>Variable</strong> : une case mémoire qui porte un nom et dont la valeur change. <strong>Constante</strong> (<code>const</code>) : sa valeur ne change pas.</li>
<li><strong>Fonction</strong> : un bloc d'instructions avec un nom, appelé quand on en a besoin.</li>
<li><code>HIGH</code> / <code>LOW</code> : broche à 3,3 V / à 0 V.</li>
</ul>
<p>Le fichier complet est <code>robot.ino</code>, dans le dossier de l'application. Ouvre-le dans l'Arduino IDE pour le téléverser.</p>`;

  var QUIZ = [
    { q: 'Combien de fois s\'exécute setup() ?', c: ['Une fois, au démarrage', 'En boucle', 'À chaque commande Bluetooth', 'Jamais'], a: 0 },
    { q: 'Que se passe-t-il si on reçoit F alors qu\'un obstacle est à 12 cm (SEUIL_CM = 20) ?', c: ['Le robot avance', 'La commande est refusée et le téléphone reçoit OBSTACLE', 'Le robot recule', 'Le klaxon sonne'], a: 1 },
    { q: 'Quelles broches choisissent le sens du moteur gauche ?', c: ['ENA et ENB', 'IN1 et IN2', 'IN3 et IN4', 'TRIG et ECHO'], a: 1 },
    { q: 'À quoi sert ENA ?', c: ['Au sens du moteur gauche', 'À la vitesse du moteur gauche, en PWM', 'Au capteur', 'Au Bluetooth'], a: 1 },
    { q: 'L\'impulsion ECHO dure 580 µs. Que renvoie mesurerDistance() ?', c: ['5 cm', '10 cm', '58 cm', '580 cm'], a: 1, why: '580 ÷ 58 = 10.' },
    { q: 'Le capteur est débranché. Que mesure le programme et quel est le risque ?', c: ['0 cm : le robot ne bouge plus', '-1 (pas d\'écho) : le robot croit la voie libre et ne s\'arrête jamais devant un obstacle', 'Une erreur qui arrête le programme', '20 cm'], a: 1, why: 'C\'est une vraie faiblesse de ce programme : à tester en phase 7.' },
    { q: 'Que fait la commande W ?', c: ['Avance', 'Allume ou éteint la LED', 'Klaxonne', 'Arrête'], a: 1 },
    { q: 'Pourquoi le klaxon n\'utilise-t-il pas delay(300) ?', c: ['delay n\'existe pas sur ESP32', 'delay bloquerait tout le robot (mesures, Bluetooth) pendant 300 ms', 'Pour économiser les piles', 'Pour faire plus de bruit'], a: 1 },
    { q: 'Le téléphone se déconnecte pendant que le robot avance. Que se passe-t-il ?', c: ['Il continue tout droit', 'Il s\'arrête (commande S) et redevient visible', 'Il recule', 'Il redémarre'], a: 1 },
    { q: 'Pour que le robot tourne à gauche (L), que font les moteurs ?', c: ['Les deux avancent', 'Le gauche recule et le droit avance : il pivote sur place', 'Seul le droit tourne', 'Les deux reculent'], a: 1 },
    { q: 'À quelle vitesse régler le moniteur série pour lire les messages ?', c: ['9600 bauds', '115200 bauds', '1000 bauds', 'N\'importe laquelle'], a: 1 },
    { q: 'Tu changes VITESSE de 200 à 150 dans le fichier. Le robot ralentit-il tout de suite ?', c: ['Oui', 'Non, il faut retéléverser le programme', 'Oui, après une minute', 'Seulement en marche arrière'], a: 1 },
    { q: 'Pourquoi le robot s\'arrête-t-il un peu plus près que SEUIL_CM ?', c: ['Le capteur se trompe toujours', 'Il ne mesure que toutes les 60 ms et finit sa course en roue libre', 'Le Bluetooth est lent', 'La LED consomme'], a: 1 }
  ];

  /* ============================ LOGIQUE ============================ */

  function codeWithParams(src, p) {
    return src.replace(/SEUIL_CM = \d+/, 'SEUIL_CM = ' + p.seuil).replace(/VITESSE = \d+/, 'VITESSE = ' + p.vitesse)
      .replace(/TRIM_G = -?\d+/, 'TRIM_G = ' + p.trimG).replace(/TRIM_D = -?\d+/, 'TRIM_D = ' + p.trimD);
  }

  function renderCode(el, ctx) {
    var i = ctx.data.block || 0;
    function draw() {
      var b = CODE[i], help = ctx.help;
      var html = '<p class="small">Bloc ' + (i + 1) + ' / ' + CODE.length + ' : <strong>' + RA.esc(b.t) + '</strong></p><pre class="code">' + RA.esc(b.code) + '</pre>';
      if (help === 0) html += '<div class="key">' + ctx.txt(b.expl) + '</div>';
      else if (help === 1) html += '<details class="guide"><summary>Explication de ce bloc</summary><p>' + ctx.txt(b.expl) + '</p></details>';
      else html += '<p class="small">Mode sans aide : lis le code et ses commentaires.</p>';
      html += '<p>' + (i > 0 ? '<button type="button" class="btn ghost" id="prev">← Bloc précédent</button> ' : '') +
        (i + 1 < CODE.length ? '<button type="button" class="btn" id="next">Bloc suivant →</button>' : '<button type="button" class="btn" id="done">J\'ai lu tout le programme</button>') + '</p>';
      el.innerHTML = html;
      var p = el.querySelector('#prev'), n = el.querySelector('#next'), d = el.querySelector('#done');
      if (p) p.onclick = function () { i--; ctx.data.block = i; ctx.save(); draw(); };
      if (n) n.onclick = function () { i++; ctx.data.block = i; ctx.save(); draw(); };
      if (d) d.onclick = function () { ctx.log('Phase 6 : les ' + CODE.length + ' blocs de robot.ino ont été lus.'); ctx.complete(); };
    }
    draw();
  }

  /* Simulation : approche d'un mur. Vitesse réelle et course en roue libre selon les réglages et l'état des piles. */
  function wallRun(p) {
    var c = RA.state().circuit, W = RA.world(), weak = RA.activeFault(W, 'pile_faible');
    var vs = c.cellV.reduce(function (s, x) { return s + x; }, 0) - (weak ? 1.6 - weak.tension : 0) - 1.2; // tension sous charge
    var vmot = vs - 2, vstart = (c.vstart.G + c.vstart.D) / 2;
    var pwmMin = Math.ceil(255 * vstart / vmot);
    var ratio = (p.vitesse / 255 * vmot - vstart) / (vmot - vstart);
    var speed = ratio > 0 ? 55 * ratio : 0; // cm/s [ordre de grandeur, à vérifier sur ton robot]
    var lag = 0.075 * speed;                 // jusqu'à 60 ms entre deux mesures + durée de la mesure
    var coast = speed * speed / (2 * 160);   // roue libre, décélération ≈ 1,6 m/s²
    var stopAt = p.seuil - lag - coast;
    return { speed: speed, pwmMin: pwmMin, stopAt: stopAt, crash: speed > 0 && (stopAt < 1 || p.seuil < 3) };
  }

  function renderParams(el, ctx) {
    var p = JSON.parse(JSON.stringify(RA.state().params)), anim = null;
    function draw(res) {
      var src = CODE[2].code;
      el.innerHTML = '<p>Modifie les deux réglages, puis lance l\'essai « approche d\'un mur » (le robot part de 100 cm).</p>' +
        '<p>SEUIL_CM : <button type="button" class="btn small ghost" data-d="seuil:-5">−5</button> <strong>' + p.seuil + ' cm</strong> <button type="button" class="btn small ghost" data-d="seuil:5">+5</button>' +
        ' &nbsp; VITESSE : <button type="button" class="btn small ghost" data-d="vitesse:-10">−10</button> <strong>' + p.vitesse + '</strong> <button type="button" class="btn small ghost" data-d="vitesse:10">+10</button></p>' +
        '<pre class="code">' + RA.esc(codeWithParams(src, p)) + '</pre>' +
        '<svg class="scene" viewBox="0 0 600 120" xmlns="http://www.w3.org/2000/svg"><rect x="560" y="10" width="20" height="100" fill="#7a5c3a"/>' +
        '<line x1="' + (560 - p.seuil * 5) + '" y1="10" x2="' + (560 - p.seuil * 5) + '" y2="110" stroke="#c2410c" stroke-dasharray="4 4"/><text x="' + (562 - p.seuil * 5) + '" y="22" font-size="11">seuil</text>' +
        '<g id="rob"><rect x="0" y="45" width="40" height="30" fill="#1f2b3a"/><rect x="40" y="52" width="6" height="16" fill="#1f5fd0"/></g></svg>' +
        '<p><button type="button" class="btn" id="run">Lancer l\'essai</button></p><div id="rfb">' + (res || '') + '</div>';
      el.querySelectorAll('[data-d]').forEach(function (b) {
        b.onclick = function () {
          var x = b.getAttribute('data-d').split(':'), k = x[0];
          p[k] = Math.max(k === 'seuil' ? 5 : 0, Math.min(k === 'seuil' ? 60 : 255, p[k] + (+x[1])));
          draw();
        };
      });
      el.querySelector('#run').onclick = run;
    }
    ctx.hint(el, 'Plus le robot va vite, plus il s\'arrête tard. Cherche un couple seuil / vitesse où il s\'arrête sans toucher le mur, avec une vitesse au-dessus du minimum de démarrage.');
    var box = document.createElement('div'); el.appendChild(box); el = box;
    function run() {
      var r = wallRun(p), g = el.querySelector('#rob'), x = 0, end = r.speed ? (r.crash ? 520 : 520 - r.stopAt * 5) : 0;
      if (anim) clearInterval(anim);
      anim = setInterval(function () {
        x = Math.min(end, x + Math.max(2, r.speed / 6));
        g.setAttribute('transform', 'translate(' + x + ',0)');
        if (x >= end) { clearInterval(anim); anim = null; finish(r); }
      }, 30);
    }
    function finish(r) {
      var fb = el.querySelector('#rfb'), msg;
      if (!r.speed) msg = '<p class="bad-msg">Le robot ne bouge pas : les moteurs bourdonnent sans démarrer. VITESSE ' + p.vitesse + ' est sous la vitesse minimale de démarrage (environ ' + r.pwmMin + ' avec tes moteurs et tes piles).</p>';
      else if (r.crash) msg = '<p class="bad-msg">CHOC contre le mur ! À cette vitesse (' + Math.round(r.speed) + ' cm/s), le robot parcourt trop de distance entre deux mesures et en roue libre. Augmente le seuil ou baisse la vitesse.</p>';
      else msg = '<p class="ok-msg">Arrêt à ' + Math.max(0, r.stopAt).toFixed(0) + ' cm du mur (seuil ' + p.seuil + ' cm, vitesse ' + Math.round(r.speed) + ' cm/s).</p>';
      ctx.log('Phase 6 : essai approche du mur — seuil ' + p.seuil + ', vitesse ' + p.vitesse + ' → ' + (!r.speed ? 'ne démarre pas' : (r.crash ? 'choc' : 'arrêt à ' + Math.max(0, r.stopAt).toFixed(0) + ' cm')) + '.', r.speed && !r.crash ? 'info' : 'warn');
      if (r.speed && !r.crash) {
        msg += '<p><button type="button" class="btn" id="keep">Garder ces réglages</button></p><p class="small">Ils seront à retéléverser dans le robot en phase 7 : modifier le fichier ne change rien tant qu\'on n\'a pas téléversé.</p>';
      }
      draw(msg);
      var k = el.querySelector('#keep');
      if (k) k.onclick = function () {
        var st = RA.state();
        st.params.seuil = p.seuil; st.params.vitesse = p.vitesse;
        ctx.log('Phase 6 : réglages enregistrés — SEUIL_CM = ' + p.seuil + ', VITESSE = ' + p.vitesse + '.', 'ok');
        ctx.complete();
      };
    }
    draw();
  }

  RA.definePhase(6, {
    code: CODE,
    codeWithParams: codeWithParams,
    wallRun: wallRun,
    steps: [
      { id: 'lecon', title: 'Lire un programme Arduino', html: LESSON },
      { id: 'code', title: 'robot.ino bloc par bloc', render: renderCode },
      { id: 'quiz', title: 'Quiz de compréhension', html: '<p>13 questions, au moins 11 bonnes réponses.</p>', quiz: QUIZ, pass: 0.8 },
      { id: 'params', title: 'Régler seuil et vitesse', render: renderParams }
    ]
  });
})();

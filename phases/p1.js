/* Robot Academy — Phase 1 : Matériel.
   Partie 1 : DONNÉES (fiches, brochages, code couleur, fiche technique, catalogue, quiz). Partie 2 : LOGIQUE. */
(function () {
  'use strict';

  /* ============================ DONNÉES ============================ */

  var LESSON_VUE = `
<p>Avant de regarder chaque pièce, voici comment elles travaillent ensemble. Suis l'énergie (en rouge) et les ordres (en bleu).</p>
<svg class="scene" viewBox="0 0 800 330" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Schéma de principe du robot">
<defs><marker id="ar" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto"><path d="M0 0 L8 4 L0 8 Z" fill="#333"/></marker></defs>
<g font-size="14" text-anchor="middle">
<rect x="20" y="20" width="130" height="50" fill="#fbe9e7" stroke="#b42318"/><text x="85" y="42">6 piles AA</text><text x="85" y="60">≈ 9 V</text>
<rect x="200" y="20" width="110" height="50" fill="#fff" stroke="#333"/><text x="255" y="50">Interrupteur</text>
<rect x="360" y="10" width="170" height="80" fill="#fff4d6" stroke="#333"/><text x="445" y="38">Module L298N</text><text x="445" y="56">bornes 12V / GND</text><text x="445" y="74">régulateur → 5V</text>
<rect x="600" y="10" width="180" height="36" fill="#fff" stroke="#333"/><text x="690" y="33">Moteur gauche (TT)</text>
<rect x="600" y="56" width="180" height="36" fill="#fff" stroke="#333"/><text x="690" y="79">Moteur droit (TT)</text>
<rect x="300" y="170" width="200" height="80" fill="#e6f0fa" stroke="#1f5fd0"/><text x="400" y="200">ESP32 DevKit</text><text x="400" y="220">logique 3,3 V</text><text x="400" y="238">Bluetooth BLE</text>
<rect x="20" y="170" width="160" height="50" fill="#fff" stroke="#333"/><text x="100" y="192">HC-SR04</text><text x="100" y="210">capteur 5 V</text>
<rect x="40" y="260" width="140" height="40" fill="#fff" stroke="#333"/><text x="110" y="285">Pont 1 kΩ + 2 kΩ</text>
<rect x="580" y="170" width="190" height="34" fill="#fff" stroke="#333"/><text x="675" y="192">LED + 220 Ω (GPIO4)</text>
<rect x="580" y="220" width="190" height="34" fill="#fff" stroke="#333"/><text x="675" y="242">Buzzer actif (GPIO23)</text>
<rect x="640" y="285" width="150" height="36" fill="#fff" stroke="#333"/><text x="715" y="308">iPhone (Bluefy)</text>
</g>
<g stroke-width="3" fill="none" marker-end="url(#ar)">
<path d="M150 45 H195" stroke="#b42318"/><path d="M310 45 H355" stroke="#b42318"/>
<path d="M530 30 H595" stroke="#b42318"/><path d="M530 70 H595" stroke="#b42318"/>
<path d="M420 90 V165" stroke="#b42318"/><path d="M390 90 Q250 120 110 165" stroke="#b42318"/>
<path d="M470 168 V95" stroke="#1f5fd0"/>
<path d="M180 195 Q120 240 110 255" stroke="#1f5fd0"/><path d="M180 280 H295" stroke="#1f5fd0"/>
<path d="M300 195 H185" stroke="#1f5fd0"/>
<path d="M500 187 H575" stroke="#1f5fd0"/><path d="M500 235 H575" stroke="#1f5fd0"/>
<path d="M635 300 Q560 280 505 245" stroke="#1f5fd0" stroke-dasharray="6 5"/>
</g>
<g font-size="12" fill="#333"><text x="565" y="140">ordres IN1–IN4, ENA, ENB</text><text x="200" y="135">5 V</text><text x="240" y="300">ECHO ramené à ≈ 3,3 V</text><text x="215" y="188">TRIG</text></g>
</svg>
<ol>
<li><strong>Les piles</strong> fournissent environ 9 V. L'<strong>interrupteur</strong> coupe le + des piles.</li>
<li>Le <strong>module {{L298N}}</strong> reçoit ces 9 V sur sa borne « 12V ». Il les envoie aux <strong>moteurs</strong> dans un sens ou dans l'autre, selon les ordres de l'ESP32. Son {{régulateur}} fabrique aussi du 5 V.</li>
<li>Ce 5 V alimente l'<strong>{{ESP32}}</strong> (par sa broche VIN) et le <strong>capteur HC-SR04</strong>.</li>
<li>L'ESP32 reçoit les commandes de l'iPhone en {{BLE}}, mesure la distance avec le capteur, et commande le L298N, la LED et le buzzer par ses broches {{GPIO}}.</li>
<li>Le capteur répond en 5 V : un {{pont diviseur}} (deux {{résistance|résistances}}) ramène ce signal à environ 3,3 V pour ne pas détruire l'ESP32.</li>
<li><strong>Tous les GND sont reliés ensemble</strong> : c'est la référence commune des tensions. Sans GND commun, les ordres de l'ESP32 ne veulent rien dire pour le L298N.</li>
</ol>
<details class="guide"><summary>Pourquoi l'ESP32 ne commande-t-il pas directement les moteurs ?</summary>
<p>Une broche GPIO fournit quelques milliampères en 3,3 V. Un moteur TT demande des centaines de milliampères, et bien plus au démarrage. Brancher un moteur sur une GPIO détruirait la broche. Le L298N sert d'intermédiaire : de petits ordres en entrée, de la puissance en sortie.</p></details>`;

  /* Fiches détaillées. Les valeurs incertaines sont marquées [à vérifier]. */
  var FICHES = [
    { k: 'esp32', nom: 'Carte ESP32 DevKit', role: 'Le cerveau du robot. Il reçoit les commandes Bluetooth de l\'iPhone, lit le capteur de distance, et commande le L298N, la LED et le buzzer.',
      valeurs: [
        ['Microcontrôleur', 'ESP32 (deux cœurs, jusqu\'à 240 MHz), Wi-Fi 2,4 GHz, Bluetooth classique et BLE'],
        ['Tension logique', '3,3 V. Les GPIO <strong>ne supportent pas le 5 V</strong>.'],
        ['Alimentation', 'Par USB (5 V) ou par la broche VIN (5 V). Un régulateur intégré (souvent un AMS1117 [à vérifier sur ta carte]) produit le 3,3 V.'],
        ['Consommation', 'Environ 80 à 250 mA selon l\'usage de la radio [à vérifier]'],
        ['Courant par GPIO', 'Rester sous environ 20 mA par broche [à vérifier dans la fiche Espressif]'],
        ['Connecteur', 'Micro-USB sur la plupart des DevKit V1, USB-C sur des versions récentes'],
        ['Puce USB-série', 'CP2102 ou CH340 selon le fabricant (lis l\'inscription sur la petite puce près du connecteur USB)']
      ],
      broches: [
        ['D26 (GPIO26)', '→ IN1 du L298N'], ['D27 (GPIO27)', '→ IN2'], ['D14 (GPIO14)', '→ IN3'], ['D25 (GPIO25)', '→ IN4'],
        ['D32 (GPIO32)', '→ ENA (vitesse moteur gauche)'], ['D33 (GPIO33)', '→ ENB (vitesse moteur droit)'],
        ['D5 (GPIO5)', '→ TRIG du HC-SR04'], ['D18 (GPIO18)', '← ECHO du HC-SR04, à travers le pont diviseur'],
        ['D4 (GPIO4)', '→ résistance 220 Ω → LED'], ['D23 (GPIO23)', '→ buzzer +'],
        ['VIN', '← 5 V venant du L298N'], ['GND', '← GND commun'], ['3V3', 'sortie 3,3 V : <strong>ne rien y brancher</strong> dans ce projet']
      ],
      pieges: [
        'Il existe des cartes à 30 et à 38 broches, et l\'ordre des broches varie : lis toujours la {{sérigraphie}} de TA carte.',
        '« D26 » sur la carte = « GPIO26 » dans le programme = 26 dans le code.',
        'GPIO5 est une {{broche de démarrage}}. Reliée à l\'entrée TRIG du capteur, cela ne gêne normalement pas le démarrage [à vérifier sur ton montage].',
        'Les broches GPIO 34 à 39 sont en entrée seulement : on ne les utilise pas ici.',
        'Bouton EN = redémarrer. Bouton BOOT = GPIO0, sert à forcer le mode téléversement (phase 5).',
        'Jamais de 5 V ni de 9 V sur une GPIO ou sur la broche 3V3.'
      ] },
    { k: 'l298n', nom: 'Module driver L298N', role: 'L\'amplificateur de puissance. Il transforme les petits ordres de l\'ESP32 (3,3 V, quelques mA) en courant pour les moteurs, dans les deux sens, grâce à deux {{pont en H|ponts en H}}.',
      valeurs: [
        ['Tension moteurs (borne « 12V »)', 'Environ 5 à 35 V selon le module [à vérifier sur la fiche du vendeur]. Ici : 9 V des piles.'],
        ['Courant', '2 A par canal au maximum d\'après la fiche du circuit L298 ; moins en pratique sans bon refroidissement.'],
        ['Chute de tension interne', 'Environ 2 V ou plus selon le courant [à vérifier] : avec 9 V de piles, les moteurs reçoivent plutôt 6 à 7 V.'],
        ['Régulateur 5 V', '78M05 intégré (500 mA maximum). Actif quand le {{cavalier}} « 5V-EN » est en place : la borne 5V devient alors une <strong>sortie</strong> 5 V.'],
        ['Entrées logiques', 'Niveau haut reconnu à partir d\'environ 2,3 V : les 3,3 V de l\'ESP32 suffisent.']
      ],
      broches: [
        ['Borne 12V', '← + des piles (après l\'interrupteur)'], ['Borne GND', '← − des piles, et GND commun vers ESP32 et capteur'],
        ['Borne 5V', '→ sortie 5 V vers VIN de l\'ESP32 et VCC du HC-SR04'],
        ['OUT1 / OUT2', '→ moteur gauche'], ['OUT3 / OUT4', '→ moteur droit'],
        ['ENA', '← GPIO32 : vitesse du moteur gauche ({{PWM}})'], ['IN1 / IN2', '← GPIO26 / GPIO27 : sens du moteur gauche'],
        ['IN3 / IN4', '← GPIO14 / GPIO25 : sens du moteur droit'], ['ENB', '← GPIO33 : vitesse du moteur droit (PWM)'],
        ['Cavaliers ENA et ENB', 'À <strong>retirer</strong> pour pouvoir régler la vitesse par l\'ESP32'],
        ['Cavalier 5V-EN', 'À <strong>laisser en place</strong> (alimentation de 12 V maximum)']
      ],
      pieges: [
        'Avec le cavalier 5V-EN en place, la borne 5V est une sortie : n\'y branche aucune autre source de 5 V.',
        'Au-dessus de 12 V, il faut retirer le cavalier 5V-EN (le régulateur ne le supporte pas) [à vérifier sur ton module]. Ici on reste à 9 V.',
        'Beaucoup de modules n\'ont pas de protection contre l\'inversion des piles [à vérifier] : + et − inversés peuvent détruire le module.',
        'Le radiateur peut devenir chaud quand les moteurs forcent : c\'est normal, mais il ne doit pas brûler.',
        'Dans les bornes à vis, on serre le cuivre du fil, pas son isolant.'
      ] },
    { k: 'hcsr04', nom: 'Capteur à ultrasons HC-SR04', role: 'Les « yeux » du robot. Il envoie un cri à ultrasons et chronomètre l\'écho, comme une chauve-souris.',
      valeurs: [
        ['Alimentation', '5 V, environ 15 mA'], ['Portée', '2 à 400 cm'], ['Angle de détection', 'Environ 15°'],
        ['Fréquence', '40 kHz (inaudible)'], ['Déclenchement', 'Impulsion d\'au moins 10 µs sur TRIG'],
        ['Réponse', 'ECHO passe à 5 V pendant une durée égale au trajet aller-retour du son'],
        ['Calcul', 'distance (cm) ≈ durée (µs) ÷ 58']
      ],
      broches: [['VCC', '← 5 V du L298N'], ['Trig', '← GPIO5'], ['Echo', '→ pont diviseur → GPIO18'], ['Gnd', '← GND commun']],
      pieges: [
        'ECHO sort en 5 V : sans pont diviseur, l\'ESP32 risque d\'être détruit.',
        'Tissus, mousses et rideaux absorbent le son : obstacle mal ou pas vu.',
        'Une surface inclinée renvoie l\'écho ailleurs : obstacle pas vu.',
        'En dessous de 2 cm, la mesure est impossible.',
        'Il existe une version 3,3 V (HC-SR04P) : ce n\'est pas celle du projet.'
      ] },
    { k: 'chassis', nom: 'Kit châssis 2 roues + moteurs TT', role: 'La structure et la propulsion : une plaque, deux moteurs « TT » avec réducteur, deux roues et une roue folle à l\'avant ou à l\'arrière.',
      valeurs: [
        ['Moteurs TT', 'Courant continu, prévus pour environ 3 à 6 V [à vérifier sur la fiche du vendeur]'],
        ['Réducteur', 'Souvent 1:48 [à vérifier] : le moteur tourne 48 fois pour 1 tour de roue'],
        ['Courant d\'un moteur', 'Environ 100 à 250 mA à vide, beaucoup plus bloqué (jusqu\'à 1 A environ) [à vérifier]'],
        ['Plaque', 'Acrylique, souvent livrée avec un film protecteur à retirer'],
        ['Visserie', 'Vis et écrous M3, entretoises']
      ],
      broches: [['2 cosses par moteur', 'Pas de + ou − imposé : inverser les deux fils inverse le sens de rotation.']],
      pieges: [
        'Les cosses des moteurs sont fragiles : on ne tire pas sur les fils.',
        'Les moteurs sont montés en miroir : pour avancer, l\'un tourne dans le sens horaire et l\'autre dans le sens inverse. Le sens se corrige au câblage ou dans le programme.',
        'Deux moteurs « identiques » ne tournent jamais exactement à la même vitesse : le robot dérive. On compense en phase 7.',
        'Si les fils ne sont pas soudés aux cosses, il faudra les souder (voir les gestes sûrs de la phase 0).'
      ] },
    { k: 'led', nom: 'LED 5 mm + résistance 220 Ω', role: 'Le phare du robot (commande W). La résistance limite le courant pour protéger la LED et la broche de l\'ESP32.',
      valeurs: [
        ['Tension de la LED allumée', 'Environ 1,8 à 2,2 V pour une LED rouge [à vérifier selon la couleur]'],
        ['Courant maximal de la LED', 'Environ 20 mA'],
        ['Calcul', '(3,3 V − 2 V) ÷ 220 Ω ≈ 6 mA : la LED éclaire bien et la broche ne force pas'],
        ['Résistance', '220 Ω, 1/4 W, code rouge-rouge-marron']
      ],
      broches: [['{{anode|Anode}} (patte longue, +)', '← résistance ← GPIO4'], ['{{cathode|Cathode}} (patte courte, −, côté méplat)', '→ GND']],
      pieges: ['LED à l\'envers : elle ne s\'allume pas (sans dégât à ces tensions).', 'LED sans résistance : courant trop fort, la LED et la broche souffrent.'] },
    { k: 'buzzer', nom: 'Buzzer actif', role: 'Le klaxon (commande H). « Actif » signifie qu\'il contient son propre oscillateur : une simple tension continue le fait sonner.',
      valeurs: [
        ['Tension', 'Souvent 3 à 5 V selon le modèle [à vérifier sur la fiche du vendeur] ; il peut sonner moins fort en 3,3 V'],
        ['Courant', 'Environ 20 à 30 mA [à vérifier], proche de la limite conseillée d\'une GPIO'],
        ['Son', 'Fréquence fixe, souvent autour de 2,3 kHz [à vérifier]']
      ],
      broches: [['+ (patte longue, ou marquage « + »)', '← GPIO23'], ['−', '→ GND']],
      pieges: [
        'Un buzzer <strong>passif</strong> ressemble beaucoup à un actif mais ne fait qu\'un petit clic avec une tension continue. Souvent, l\'actif a le dessous fermé par de la résine noire et le passif laisse voir un circuit vert [à vérifier sur ton modèle].',
        'Retire l\'autocollant de protection après le montage.',
        'Un transistor serait plus sûr pour la broche ; on garde ici le montage prévu, avec le buzzer directement sur GPIO23.'
      ] },
    { k: 'pont', nom: 'Pont diviseur 1 kΩ + 2 kΩ', role: 'Abaisse le signal ECHO du capteur (5 V) à environ 3,3 V, acceptable par l\'ESP32.',
      valeurs: [
        ['Formule', 'Vsortie = Ventrée × R2 ÷ (R1 + R2)'], ['Ici', '5 V × 2 kΩ ÷ (1 kΩ + 2 kΩ) ≈ 3,33 V'],
        ['R1 = 1 kΩ', 'marron-noir-rouge, entre ECHO et le point milieu'], ['R2 = 2 kΩ', 'rouge-noir-rouge, entre le point milieu et GND']
      ],
      broches: [['ECHO', '→ R1 1 kΩ → point milieu'], ['Point milieu', '→ GPIO18, et → R2 2 kΩ → GND']],
      pieges: [
        'Résistances inversées (2 kΩ en haut, 1 kΩ en bas) : 5 × 1 ÷ 3 ≈ 1,67 V, trop faible pour être lu comme un « 1 » : le capteur semble ne jamais répondre.',
        'Une 200 Ω (rouge-noir-<strong>marron</strong>) au lieu d\'une 2 kΩ (rouge-noir-<strong>rouge</strong>) : signal beaucoup trop faible. La 3e bande compte !',
        'Une résistance n\'a pas de sens : on peut la retourner.'
      ] },
    { k: 'alim', nom: 'Coupleur 6 piles AA + interrupteur', role: 'La réserve d\'énergie du robot et son interrupteur général.',
      valeurs: [
        ['Coupleur', '6 piles en série : environ 9 V avec des alcalines (≈ 9,6 V neuves), 7,2 V avec des NiMH'],
        ['Capacité d\'une AA alcaline', 'Environ 2 000 à 2 800 mAh à faible courant, nettement moins quand les moteurs tirent fort'],
        ['Fils', 'Rouge = +, noir = −'],
        ['Interrupteur', 'Placé sur le fil + ; calibre d\'au moins 2 A conseillé [à vérifier sur ton modèle]']
      ],
      broches: [['Fil rouge du coupleur', '→ interrupteur → borne 12V du L298N'], ['Fil noir du coupleur', '→ borne GND du L298N']],
      pieges: [
        'Une pile 9 V rectangulaire ne convient pas : elle a beaucoup moins d\'énergie et s\'effondre quand les moteurs démarrent.',
        'Un interrupteur à 3 pattes est un inverseur : on utilise la patte centrale et une patte d\'extrémité [à vérifier au multimètre en mode continuité].',
        'Coupleur branché à l\'envers sur le L298N : risque de destruction du module.'
      ] },
    { k: 'cables', nom: 'Fils Dupont et câble USB', role: 'Les liaisons : fils Dupont entre les cartes, câble USB entre le Mac et l\'ESP32 pour téléverser le programme.',
      valeurs: [
        ['Fils Dupont', 'Mâle-mâle, mâle-femelle, femelle-femelle, environ 20 cm, au pas de 2,54 mm'],
        ['Câble USB', '<strong>Données</strong> (4 fils intérieurs), pas « charge seulement » (2 fils)'],
        ['Connecteur côté carte', 'Micro-USB ou USB-C selon ta carte'],
        ['Connecteur côté Mac', 'USB-A sur les MacBook Air et MacBook Pro de 2015 ; USB-C uniquement sur le MacBook 12 pouces de 2015 : vérifie ton modèle']
      ],
      broches: [['Broches de l\'ESP32, du HC-SR04 et du L298N', 'mâles : il faut une extrémité femelle'], ['Bornes à vis du L298N', 'extrémité mâle ou fil dénudé']],
      pieges: [
        'Un câble « charge seulement » allume la carte mais le Mac ne la voit pas : rien ne se téléverse. Panne très fréquente (phase 5).',
        'Les fils Dupont bon marché font parfois de faux contacts : un fil qui « marche quand on le bouge » se remplace.'
      ] }
  ];

  /* Exercices de brochage : on clique la bonne broche sur le dessin de la carte. */
  var PIN_TASKS = {
    esp32: [
      { q: 'IN1 du L298N', pin: 'D26', h: 'GPIO26 : marqué D26 sur la carte, côté gauche.' },
      { q: 'IN2 du L298N', pin: 'D27', h: 'GPIO27 : marqué D27.' },
      { q: 'IN3 du L298N', pin: 'D14', h: 'GPIO14 : marqué D14.' },
      { q: 'IN4 du L298N', pin: 'D25', h: 'GPIO25 : marqué D25.' },
      { q: 'ENA du L298N (vitesse moteur gauche)', pin: 'D32', h: 'GPIO32 : marqué D32.' },
      { q: 'ENB du L298N (vitesse moteur droit)', pin: 'D33', h: 'GPIO33 : marqué D33.' },
      { q: 'TRIG du capteur', pin: 'D5', h: 'GPIO5 : marqué D5, côté droit.' },
      { q: 'point milieu du pont diviseur (signal ECHO réduit)', pin: 'D18', h: 'GPIO18 : marqué D18.' },
      { q: 'résistance 220 Ω de la LED', pin: 'D4', h: 'GPIO4 : marqué D4.' },
      { q: '+ du buzzer', pin: 'D23', h: 'GPIO23 : marqué D23, en haut à droite.' },
      { q: '5 V venant du L298N', pin: 'VIN', h: 'L\'entrée 5 V de la carte s\'appelle VIN, en bas à gauche.' },
      { q: 'GND commun', pin: 'GND', h: 'Il y a deux broches GND ; l\'une ou l\'autre convient.' }
    ],
    l298n: [
      { q: '+ des piles (après l\'interrupteur)', pin: '12V', h: 'Bornier à vis en bas à gauche, première borne.' },
      { q: '− des piles', pin: 'GND', h: 'Bornier à vis en bas à gauche, borne du milieu.' },
      { q: 'sortie 5 V vers l\'ESP32 et le capteur', pin: '5V', h: 'Bornier à vis en bas à gauche, troisième borne.' },
      { q: 'un des fils du moteur gauche', pin: 'OUT1', alt: ['OUT2'], h: 'Bornier latéral gauche : OUT1 / OUT2.' },
      { q: 'un des fils du moteur droit', pin: 'OUT3', alt: ['OUT4'], h: 'Bornier latéral droit : OUT3 / OUT4.' },
      { q: 'fil venant de GPIO32', pin: 'ENA', h: 'Barrette en bas à droite, première broche.' },
      { q: 'fil venant de GPIO25', pin: 'IN4', h: 'Barrette en bas à droite : ENA, IN1, IN2, IN3, IN4, ENB.' },
      { q: 'cavalier à retirer pour régler la vitesse du moteur gauche', pin: 'jENA', h: 'Le capuchon posé sur ENA.' },
      { q: 'cavalier à laisser pour garder le régulateur 5 V actif', pin: 'j5V', h: 'Le capuchon près du bornier d\'alimentation.' }
    ],
    hcsr04: [
      { q: '5 V du L298N', pin: 'VCC', h: 'Première broche à gauche, vue de face.' },
      { q: 'fil venant de GPIO5', pin: 'Trig', h: 'Deuxième broche.' },
      { q: 'fil allant vers le pont diviseur', pin: 'Echo', h: 'Troisième broche.' },
      { q: 'GND commun', pin: 'Gnd', h: 'Dernière broche à droite.' }
    ]
  };

  var LESSON_BROCHES = `
<p>Le « brochage », c'est le rôle de chaque broche d'une carte. Une erreur d'une seule broche suffit à griller une pièce : on apprend à les reconnaître <strong>avant</strong> de câbler.</p>
<p>Sur l'ESP32, les broches sont marquées « D » suivi du numéro (D26 = GPIO26). Lis toujours la {{sérigraphie}} de ta propre carte : les dessins ci-dessous suivent la DevKit V1 à 30 broches et le module L298N le plus courant, <span class="verify">[à vérifier sur tes pièces]</span>.</p>
<details class="guide"><summary>Méthode pour ne pas se tromper de broche</summary>
<p>Pose la carte toujours dans le même sens (antenne vers le haut, USB vers le bas). Compte les broches à partir d'un repère sûr (EN en haut à gauche, 3V3 en bas à droite). Lis l'inscription, ne te fie pas à la position « à peu près ».</p></details>
<p>Pour chaque fil demandé, clique la broche où il se branche.</p>`;

  var COLORS = [
    { n: 'noir', c: '#111111' }, { n: 'marron', c: '#7a4a1e' }, { n: 'rouge', c: '#d0201b' }, { n: 'orange', c: '#f08a00' },
    { n: 'jaune', c: '#f2d100' }, { n: 'vert', c: '#1f9a3a' }, { n: 'bleu', c: '#1f5fd0' }, { n: 'violet', c: '#7d3ac1' },
    { n: 'gris', c: '#8a8a8a' }, { n: 'blanc', c: '#f6f6f6' }
  ];
  var IDENT_VALUES = [220, 1000, 2000, 200, 10000, 4700, 100000, 330, 470, 22000, 100, 1500];

  var LESSON_COULEURS = `
<p>Une {{résistance}} est trop petite pour qu'on y imprime sa valeur : on la code avec des anneaux de couleur. On lit à partir du côté où les anneaux sont serrés ; l'anneau or ou argent, plus écarté, est à droite.</p>
<table>
<tr><th>Couleur</th><th>Chiffre</th><th>Multiplicateur</th></tr>
<tr><td>noir</td><td>0</td><td>× 1</td></tr><tr><td>marron</td><td>1</td><td>× 10</td></tr><tr><td>rouge</td><td>2</td><td>× 100</td></tr>
<tr><td>orange</td><td>3</td><td>× 1 000</td></tr><tr><td>jaune</td><td>4</td><td>× 10 000</td></tr><tr><td>vert</td><td>5</td><td>× 100 000</td></tr>
<tr><td>bleu</td><td>6</td><td>× 1 000 000</td></tr><tr><td>violet</td><td>7</td><td>—</td></tr><tr><td>gris</td><td>8</td><td>—</td></tr><tr><td>blanc</td><td>9</td><td>—</td></tr>
</table>
<p><strong>Résistance à 4 anneaux :</strong> 1er chiffre, 2e chiffre, multiplicateur, {{tolérance}} (or = 5 %, argent = 10 %).<br>
Exemple : rouge (2), rouge (2), marron (× 10), or → 22 × 10 = <strong>220 Ω</strong>, à 5 %.</p>
<p><strong>Résistance à 5 anneaux</strong> (précision 1 %, anneau de tolérance marron) : 3 chiffres puis le multiplicateur. 220 Ω s'écrit alors rouge-rouge-noir-noir-marron.</p>
<div class="key"><strong>Les 3 résistances du projet (4 anneaux) :</strong><br>
220 Ω = rouge, rouge, marron, or<br>1 kΩ = marron, noir, rouge, or<br>2 kΩ = rouge, noir, rouge, or</div>
<details class="guide"><summary>Moyen mnémotechnique</summary>
<p>« <strong>N</strong>e <strong>M</strong>angez <strong>R</strong>ien <strong>O</strong>u <strong>J</strong>e <strong>V</strong>ous <strong>B</strong>rûle <strong>V</strong>otre <strong>G</strong>rande <strong>B</strong>arbe » : noir, marron, rouge, orange, jaune, vert, bleu, violet, gris, blanc (0 à 9).</p></details>
<details class="guide"><summary>Dans le doute : mesure !</summary>
<p>Les couleurs sont parfois difficiles à distinguer (marron et rouge, sous une lampe jaune). Le {{multimètre}} en mode ohmmètre lève tout doute : tu le pratiqueras en phase 2.</p></details>`;

  var LESSON_FICHE = `
<p>Une {{fiche technique}} donne les limites à ne jamais dépasser. Voici des extraits simplifiés. Lis-les puis réponds aux questions : toutes les réponses sont dans les tableaux (et dans un petit calcul).</p>
<h3>HC-SR04 — caractéristiques</h3>
<table>
<tr><th>Paramètre</th><th>Valeur</th></tr>
<tr><td>Tension d'alimentation</td><td>5 V continu</td></tr>
<tr><td>Courant de fonctionnement</td><td>15 mA</td></tr>
<tr><td>Fréquence ultrason</td><td>40 kHz</td></tr>
<tr><td>Portée</td><td>2 cm à 4 m</td></tr>
<tr><td>Angle de mesure</td><td>15°</td></tr>
<tr><td>Signal de déclenchement (TRIG)</td><td>impulsion TTL de 10 µs</td></tr>
<tr><td>Signal de sortie (ECHO)</td><td>niveau TTL (5 V), durée proportionnelle à la distance</td></tr>
<tr><td>Formule</td><td>distance (cm) = durée (µs) / 58</td></tr>
</table>
<h3>Module L298N — caractéristiques</h3>
<table>
<tr><th>Paramètre</th><th>Valeur</th></tr>
<tr><td>Circuit</td><td>L298N, double pont en H</td></tr>
<tr><td>Tension de puissance</td><td>jusqu'à 46 V pour le circuit (module : voir vendeur)</td></tr>
<tr><td>Courant de sortie</td><td>2 A par canal (continu)</td></tr>
<tr><td>Entrées logiques : niveau haut</td><td>2,3 V minimum</td></tr>
<tr><td>Régulateur intégré</td><td>78M05 : sortie 5 V, 500 mA maximum</td></tr>
</table>
<h3>ESP32 — à retenir</h3>
<table><tr><th>Paramètre</th><th>Valeur</th></tr><tr><td>Tension des GPIO</td><td>3,3 V (pas de 5 V)</td></tr></table>`;

  var QUIZ_FICHE = [
    { q: 'D\'après la fiche, quelle tension faut-il au HC-SR04 ?', c: ['3,3 V', '5 V', '9 V', '12 V'], a: 1, why: 'La fiche indique 5 V continu.' },
    { q: 'Le capteur renvoie une impulsion ECHO de 1 160 µs. Distance de l\'obstacle ?', c: ['11,6 cm', '20 cm', '58 cm', '116 cm'], a: 1, why: '1 160 ÷ 58 = 20 cm.', hint: 'Applique la formule : durée ÷ 58.' },
    { q: 'Quelle est la durée de l\'impulsion à envoyer sur TRIG ?', c: ['1 µs', '10 µs', '10 ms', '1 s'], a: 1, why: 'La fiche indique une impulsion de 10 µs.' },
    { q: 'Quelle tension sort sur ECHO, et pourquoi est-ce un problème ?', c: ['3,3 V, aucun problème', '5 V, trop pour une GPIO de l\'ESP32 : il faut le pont diviseur', '9 V, il faut un régulateur', '0 V, le capteur ne marche pas'], a: 1, why: 'Niveau TTL = 5 V, alors que l\'ESP32 accepte 3,3 V au maximum.' },
    { q: 'Le pont diviseur 1 kΩ (en haut) + 2 kΩ (en bas) reçoit 5 V. Tension au point milieu ?', c: ['1,67 V', '2,5 V', 'Environ 3,33 V', '5 V'], a: 2, why: '5 × 2 ÷ (1 + 2) ≈ 3,33 V.', hint: 'Vsortie = Ventrée × R du bas ÷ (somme des deux).' },
    { q: 'L\'ESP32 envoie 3,3 V sur IN1. Le L298N le comprend-il comme un niveau haut ?', c: ['Oui, car 3,3 V dépasse le minimum de 2,3 V', 'Non, il faut 5 V', 'Non, il faut 12 V', 'Seulement avec le cavalier retiré'], a: 0, why: 'Niveau haut reconnu à partir de 2,3 V : 3,3 V suffit.' },
    { q: 'Le régulateur du L298N alimente l\'ESP32 (jusqu\'à 250 mA environ) et le HC-SR04 (15 mA). Est-ce dans ses limites ?', c: ['Oui, il fournit jusqu\'à 500 mA', 'Non, il fournit 15 mA', 'Non, il fournit 100 mA', 'On ne peut pas savoir'], a: 0, why: '250 + 15 = 265 mA environ, sous les 500 mA du 78M05.' },
    { q: 'LED rouge (2 V) sur une GPIO à 3,3 V avec 220 Ω. Courant environ ?', c: ['0,6 mA', 'Environ 6 mA', '15 mA', '60 mA'], a: 1, why: '(3,3 − 2) ÷ 220 ≈ 0,0059 A ≈ 6 mA.', hint: 'Courant = tension aux bornes de la résistance ÷ sa valeur.' }
  ];

  /* Catalogue d'achat. g = groupe de besoin (au moins un article de chaque groupe requis est nécessaire).
     piege = achat inutile ou inadapté, payé quand même. Prix indicatifs. */
  var CATALOGUE = [
    { id: 'esp32', nom: 'Carte ESP32 DevKit V1, 30 broches, micro-USB', prix: 9.00, g: 'esp32' },
    { id: 'esp8266', nom: 'Carte NodeMCU ESP8266', prix: 5.00, piege: 'L\'ESP8266 a le Wi-Fi mais pas de Bluetooth : impossible de piloter le robot en BLE.' },
    { id: 'uno', nom: 'Carte Arduino Uno R3 (compatible)', prix: 12.00, piege: 'L\'Uno n\'a pas de Bluetooth et le projet est prévu pour l\'ESP32.' },
    { id: 'l298n', nom: 'Module driver moteurs L298N', prix: 4.50, g: 'l298n' },
    { id: 'l293d', nom: 'Shield moteurs L293D pour Arduino Uno', prix: 4.00, piege: 'Ce « shield » s\'enfiche sur une carte Uno : il ne se branche pas sur l\'ESP32 tel quel.' },
    { id: 'chassis', nom: 'Kit châssis 2WD (2 moteurs TT, 2 roues, roue folle, plaque, visserie)', prix: 13.00, g: 'chassis' },
    { id: 'hcsr04', nom: 'Capteur à ultrasons HC-SR04', prix: 2.50, g: 'hcsr04' },
    { id: 'leds', nom: 'Lot de 10 LED rouges 5 mm', prix: 1.50, g: 'led' },
    { id: 'resist', nom: 'Assortiment de résistances 1/4 W (30 valeurs dont 220 Ω, 1 kΩ et 2 kΩ) [à vérifier dans la liste du lot]', prix: 7.00, g: 'resist' },
    { id: 'buzA', nom: 'Buzzer actif 5 V', prix: 1.00, g: 'buzzer' },
    { id: 'buzP', nom: 'Buzzer passif 5 V', prix: 0.80, piege: 'Un buzzer passif a besoin d\'un signal qui oscille : avec la commande prévue (tension continue), il ne fait qu\'un clic.' },
    { id: 'coupleur', nom: 'Coupleur 6 piles AA avec fils', prix: 2.50, g: 'coupleur' },
    { id: 'piles', nom: 'Lot de 8 piles AA alcalines', prix: 5.00, g: 'piles' },
    { id: 'pile9v', nom: 'Pile 9 V rectangulaire + clip', prix: 3.50, piege: 'Une pile 9 V rectangulaire stocke beaucoup moins d\'énergie que 6 AA et s\'effondre quand les moteurs démarrent.' },
    { id: 'inter', nom: 'Interrupteur à bascule 2 positions', prix: 1.00, g: 'inter' },
    { id: 'dupont', nom: 'Fils Dupont 3 × 40 (M-M, M-F, F-F), 20 cm', prix: 5.00, g: 'dupont' },
    { id: 'usbA', nom: 'Câble USB de données, USB-A vers micro-USB', prix: 4.00, g: 'usb' },
    { id: 'usbC', nom: 'Câble USB de données, USB-C vers micro-USB', prix: 6.00, g: 'usb' },
    { id: 'usbCharge', nom: 'Câble USB « charge seulement », USB-A vers micro-USB', prix: 1.50, piege: 'Un câble « charge seulement » n\'a pas les fils de données : le Mac ne verra jamais la carte.' },
    { id: 'multi', nom: 'Multimètre numérique d\'entrée de gamme', prix: 15.00, g: 'multi' },
    { id: 'lunettes', nom: 'Lunettes de protection', prix: 5.00, conseil: true },
    { id: 'bracelet', nom: 'Bracelet antistatique', prix: 6.00, conseil: true },
    { id: 'tournevis', nom: 'Jeu de tournevis de précision', prix: 8.00, conseil: true }
  ];
  var GROUPES = { esp32: 'une carte ESP32', l298n: 'un driver L298N', chassis: 'le châssis avec moteurs', hcsr04: 'le capteur HC-SR04', led: 'une LED', resist: 'les résistances', buzzer: 'un buzzer actif', coupleur: 'le coupleur 6 AA', piles: 'les piles AA', inter: 'un interrupteur', dupont: 'les fils Dupont', usb: 'un câble USB de données', multi: 'un multimètre' };

  var LESSON_ACHAT = `
<p>Tu passes commande. Les prix sont <strong>indicatifs</strong> (boutiques en ligne grand public, variables selon le vendeur et la période). Attention : certains articles ressemblent aux bons mais ne conviennent pas. Un article commandé est payé, même s'il ne sert à rien.</p>
<p>Une seule commande est possible : relis bien ton panier. Si une pièce indispensable manque, la commande est refusée et rien n'est payé.</p>
<details class="guide"><summary>Comment vérifier un article avant de l'acheter</summary>
<p>Compare chaque article avec les fiches de l'étape 2 : la bonne carte (Bluetooth ?), le bon type de buzzer (actif ?), le bon câble (données ?), la bonne alimentation (6 piles AA ?). Vérifie aussi le connecteur USB de ton Mac.</p></details>`;

  var QUIZ = [
    { q: 'Quel est le rôle du module L298N ?', c: ['Mesurer la distance', 'Fournir la puissance aux moteurs, dans les deux sens, sur ordre de l\'ESP32', 'Recevoir le Bluetooth', 'Recharger les piles'], a: 1, why: 'C\'est un double pont en H : petits ordres en entrée, puissance moteur en sortie.' },
    { q: 'Pourquoi le signal ECHO passe-t-il par un pont diviseur ?', c: ['Pour amplifier le signal', 'Parce qu\'il sort en 5 V et que les GPIO de l\'ESP32 acceptent 3,3 V au maximum', 'Pour économiser les piles', 'Pour filtrer le bruit des moteurs'], a: 1 },
    { q: 'Code couleur de la résistance de 1 kΩ (4 anneaux) ?', c: ['marron, noir, rouge, or', 'marron, noir, marron, or', 'rouge, noir, rouge, or', 'rouge, rouge, marron, or'], a: 0, why: '1, 0, × 100 = 1 000 Ω.' },
    { q: 'Code couleur de la résistance de 2 kΩ (4 anneaux) ?', c: ['rouge, noir, marron, or', 'rouge, noir, rouge, or', 'rouge, rouge, rouge, or', 'marron, noir, rouge, or'], a: 1, why: '2, 0, × 100 = 2 000 Ω. Rouge-noir-marron serait 200 Ω.' },
    { q: 'Une résistance porte rouge, rouge, marron, or. Sa valeur ?', c: ['22 Ω', '220 Ω', '2,2 kΩ', '22 kΩ'], a: 1 },
    { q: 'Que faut-il faire des cavaliers ENA et ENB du L298N ?', c: ['Les laisser', 'Les retirer pour que l\'ESP32 règle la vitesse en PWM', 'Les déplacer sur IN1 et IN3', 'Les souder'], a: 1, why: 'Avec le cavalier, ENA est forcé à « toujours actif » : pleine vitesse, pas de réglage.' },
    { q: 'Avec le cavalier 5V-EN en place et 9 V sur la borne 12V, la borne 5V du L298N est :', c: ['une entrée où il faut amener 5 V', 'une sortie 5 V fournie par le régulateur', 'inutilisable', 'reliée aux 9 V'], a: 1 },
    { q: 'La broche marquée D26 sur l\'ESP32 correspond à :', c: ['la broche physique n° 26', 'GPIO26 dans le programme', 'une broche 5 V', 'l\'entrée analogique 26'], a: 1 },
    { q: 'Quelle broche de l\'ESP32 reçoit le 5 V du L298N ?', c: ['3V3', 'VIN', 'EN', 'D5'], a: 1, why: 'VIN est l\'entrée 5 V ; 3V3 n\'accepte que 3,3 V.' },
    { q: 'Quelle patte de la LED va vers le GND ?', c: ['La plus longue', 'La plus courte, côté méplat (cathode)', 'N\'importe laquelle', 'Aucune'], a: 1 },
    { q: 'Quelle différence entre un buzzer actif et un buzzer passif ?', c: ['Aucune', 'L\'actif sonne avec une simple tension continue ; le passif a besoin d\'un signal qui oscille', 'Le passif est plus fort', 'L\'actif a besoin du Bluetooth'], a: 1 },
    { q: 'Le Mac ne voit pas la carte, alors qu\'elle s\'allume. Cause matérielle classique ?', c: ['Piles faibles', 'Câble USB « charge seulement »', 'LED à l\'envers', 'Cavalier ENA'], a: 1 },
    { q: 'Pourquoi le robot risque-t-il de dériver même bien monté ?', c: ['À cause du Bluetooth', 'Deux moteurs TT ne tournent jamais exactement à la même vitesse', 'À cause du pont diviseur', 'À cause de la LED'], a: 1, why: 'On compense ces écarts par l\'équilibrage en phase 7.' },
    { q: 'Pourquoi ne pas utiliser une pile 9 V rectangulaire ?', c: ['Elle est trop puissante', 'Elle stocke peu d\'énergie et sa tension s\'effondre quand les moteurs démarrent', 'Elle n\'existe plus', 'Elle est en 12 V'], a: 1 },
    { q: 'L\'ESP8266 coûte moins cher. Pourquoi ne convient-il pas ?', c: ['Il est trop gros', 'Il n\'a pas de Bluetooth', 'Il fonctionne en 12 V', 'Il n\'a pas de GPIO'], a: 1 }
  ];

  /* ============================ LOGIQUE ============================ */

  function fmtOhm(v) {
    if (v >= 1000) return String(v / 1000).replace('.', ',') + ' kΩ';
    return v + ' Ω';
  }

  /* Anneaux d'une résistance à 4 anneaux (valeurs ≥ 10 Ω). */
  function bands(v) {
    var exp = Math.floor(Math.log10(v)) - 1;
    var d = Math.round(v / Math.pow(10, exp));
    return [Math.floor(d / 10), d % 10, exp];
  }

  function resistorSVG(b) {
    var x = [70, 92, 114, 150];
    var cols = [COLORS[b[0]].c, COLORS[b[1]].c, COLORS[b[2]].c, '#c9a227'];
    var s = '<svg viewBox="0 0 240 60" width="240" height="60" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Résistance">' +
      '<path d="M0 30 H50 M190 30 H240" stroke="#999" stroke-width="4"/><rect x="50" y="12" width="140" height="36" rx="14" fill="#e8d3a6" stroke="#8a7350"/>';
    for (var i = 0; i < 4; i++) s += '<rect x="' + x[i] + '" y="12" width="10" height="36" fill="' + cols[i] + '"' + (cols[i] === '#f6f6f6' ? ' stroke="#999"' : '') + '/>';
    return s + '</svg>';
  }

  function bandNames(b) { return COLORS[b[0]].n + ', ' + COLORS[b[1]].n + ', ' + COLORS[b[2]].n + ', or'; }

  function renderFiches(el, ctx) {
    var seen = ctx.data.seen || {};
    el.innerHTML = '<p>Ouvre chaque fiche (les ' + FICHES.length + ' sont obligatoires). Prends le temps de lire les pièges : ce sont les erreurs réelles des débutants.</p>' +
      '<div class="pick" id="fTabs"></div><div id="fBody"></div><div id="fEnd"></div>';
    var tabs = el.querySelector('#fTabs');
    function drawTabs(cur) {
      tabs.innerHTML = FICHES.map(function (f, i) {
        return '<button type="button" data-i="' + i + '" class="' + (i === cur ? 'sel' : (seen[f.k] ? 'good' : '')) + '">' + (seen[f.k] ? '✓ ' : '') + RA.esc(f.nom) + '</button>';
      }).join('');
      tabs.querySelectorAll('button').forEach(function (b) { b.onclick = function () { show(+b.getAttribute('data-i')); }; });
    }
    function show(i) {
      var f = FICHES[i];
      seen[f.k] = true; ctx.data.seen = seen; ctx.save();
      var h = '<h3>' + RA.esc(f.nom) + '</h3><p><strong>Rôle :</strong> ' + ctx.txt(f.role) + '</p>' +
        '<table><tr><th colspan="2">Valeurs</th></tr>' + f.valeurs.map(function (v) { return '<tr><td>' + v[0] + '</td><td>' + ctx.txt(v[1]) + '</td></tr>'; }).join('') + '</table>' +
        '<table><tr><th colspan="2">Brochage / branchements</th></tr>' + f.broches.map(function (v) { return '<tr><td>' + ctx.txt(v[0]) + '</td><td>' + ctx.txt(v[1]) + '</td></tr>'; }).join('') + '</table>' +
        '<div class="danger-box"><strong>Pièges :</strong><ul>' + f.pieges.map(function (p) { return '<li>' + ctx.txt(p) + '</li>'; }).join('') + '</ul></div>';
      el.querySelector('#fBody').innerHTML = h.replace(/\[à vérifier[^\]]*\]/g, function (m) { return '<span class="verify">' + m + '</span>'; });
      drawTabs(i);
      var n = FICHES.filter(function (x) { return seen[x.k]; }).length;
      var end = el.querySelector('#fEnd');
      if (n === FICHES.length) {
        end.innerHTML = '<p class="ok-msg">Toutes les fiches ont été ouvertes.</p><button type="button" class="btn" id="fNext">Étape suivante</button>';
        el.querySelector('#fNext').onclick = function () { ctx.log('Phase 1 : les ' + FICHES.length + ' fiches matériel ont été lues.'); ctx.complete(); };
      } else end.innerHTML = '<p class="small">Fiches ouvertes : ' + n + ' / ' + FICHES.length + '</p>';
    }
    show(0);
  }

  /* Dessins de cartes : chaque broche est un rectangle cliquable data-pin. */
  function boardSVG(kind) {
    var s, pins = [];
    function pin(id, x, y, w, h, label, lx, ly, anchor) {
      // zone de clic élargie à l'étiquette, pour ne pas exiger un clic pile sur le petit carré
      var hx = anchor === 'start' ? x : (anchor === 'end' ? lx - 40 : x), hw = anchor ? w + 46 : w;
      pins.push('<g class="hot" data-pin="' + id + '" role="button" tabindex="0" aria-label="' + RA.esc(label || id) + '">' +
        '<rect x="' + hx + '" y="' + (y - 2) + '" width="' + hw + '" height="' + (h + 4) + '" fill="#fff" fill-opacity="0"/>' +
        '<rect class="mark" x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" fill="#d4af37" stroke="#555"/>' +
        '<text x="' + lx + '" y="' + ly + '" font-size="12" text-anchor="' + (anchor || 'middle') + '" fill="#fff">' + RA.esc(label) + '</text></g>');
    }
    if (kind === 'esp32') {
      s = '<svg class="scene" viewBox="0 0 320 470" xmlns="http://www.w3.org/2000/svg" style="max-width:340px">' +
        '<rect x="60" y="10" width="200" height="450" rx="6" fill="#1f2b3a"/><rect x="110" y="20" width="100" height="70" fill="#9aa5ad"/><text x="160" y="60" font-size="12" text-anchor="middle">ESP32</text>' +
        '<rect x="135" y="440" width="50" height="22" fill="#bbb"/><text x="160" y="455" font-size="10" text-anchor="middle">USB</text>';
      RA.ESP32_PINS.gauche.forEach(function (p, i) { pin(p + (p === 'GND' ? '' : ''), 66, 100 + i * 22, 18, 16, p, 90, 113 + i * 22, 'start'); });
      RA.ESP32_PINS.droite.forEach(function (p, i) { pin(p, 236, 100 + i * 22, 18, 16, p, 230, 113 + i * 22, 'end'); });
    } else if (kind === 'l298n') {
      s = '<svg class="scene" viewBox="0 0 420 330" xmlns="http://www.w3.org/2000/svg" style="max-width:460px">' +
        '<rect x="40" y="20" width="340" height="290" fill="#b3241c"/><rect x="150" y="30" width="120" height="90" fill="#222"/><text x="210" y="80" font-size="12" text-anchor="middle" fill="#fff">radiateur</text>' +
        '<text x="210" y="150" font-size="14" text-anchor="middle" fill="#fff">L298N</text>';
      pin('OUT1', 44, 110, 44, 26, 'OUT1', 66, 128); pin('OUT2', 44, 140, 44, 26, 'OUT2', 66, 158);
      pin('OUT3', 332, 110, 44, 26, 'OUT3', 354, 128); pin('OUT4', 332, 140, 44, 26, 'OUT4', 354, 158);
      pin('12V', 60, 270, 40, 30, '12V', 80, 290); pin('GND', 104, 270, 40, 30, 'GND', 124, 290); pin('5V', 148, 270, 40, 30, '5V', 168, 290);
      pin('j5V', 100, 225, 40, 16, '5V-EN', 120, 237);
      ['ENA', 'IN1', 'IN2', 'IN3', 'IN4', 'ENB'].forEach(function (p, i) { pin(p, 215 + i * 26, 282, 22, 22, p, 226 + i * 26, 276); });
      pin('jENA', 215, 250, 22, 14, '', 226, 260); pin('jENB', 345, 250, 22, 14, '', 356, 260);
      pins.push('<text x="226" y="246" font-size="10" text-anchor="middle" fill="#fff">cav.</text><text x="356" y="246" font-size="10" text-anchor="middle" fill="#fff">cav.</text>');
    } else {
      s = '<svg class="scene" viewBox="0 0 360 200" xmlns="http://www.w3.org/2000/svg" style="max-width:400px">' +
        '<rect x="20" y="20" width="320" height="110" fill="#1f5fd0"/><circle cx="95" cy="75" r="42" fill="#bbb" stroke="#555"/><circle cx="265" cy="75" r="42" fill="#bbb" stroke="#555"/>' +
        '<text x="180" y="40" font-size="12" text-anchor="middle" fill="#fff">HC-SR04</text>';
      ['VCC', 'Trig', 'Echo', 'Gnd'].forEach(function (p, i) { pin(p, 110 + i * 38, 132, 26, 46, p, 123 + i * 38, 195); });
    }
    return s + pins.join('') + '</svg>';
  }

  function renderPins(el, ctx) {
    var order = ['esp32', 'l298n', 'hcsr04'], names = { esp32: 'ESP32 DevKit', l298n: 'module L298N', hcsr04: 'capteur HC-SR04' };
    var bi = 0, ti = 0, errors = 0;
    function show() {
      if (bi >= order.length) {
        ctx.log('Phase 1 : brochages reconnus (' + errors + ' erreur' + (errors > 1 ? 's' : '') + ').', errors ? 'warn' : 'ok');
        el.innerHTML = '<p class="ok-msg">Les trois brochages sont reconnus. Tu les retrouveras au câblage (phase 4).</p><button type="button" class="btn" id="pNext">Étape suivante</button>';
        el.querySelector('#pNext').onclick = ctx.complete;
        return;
      }
      var kind = order[bi], tasks = PIN_TASKS[kind], t = tasks[ti];
      el.innerHTML = '<h3>' + names[kind] + ' — ' + (ti + 1) + ' / ' + tasks.length + '</h3><p class="key">Où se branche : <strong>' + RA.esc(t.q) + '</strong> ?</p><div id="pHint"></div>' + boardSVG(kind) + '<div id="pFb"></div>';
      ctx.hint(el.querySelector('#pHint'), t.h);
      el.querySelectorAll('[data-pin]').forEach(function (g) {
        function act() {
          var p = g.getAttribute('data-pin');
          var ok = p === t.pin || (t.alt && t.alt.indexOf(p) >= 0);
          var fb = el.querySelector('#pFb');
          if (ok) { ti++; if (ti >= tasks.length) { bi++; ti = 0; } show(); return; }
          errors++;
          ctx.log('Phase 1 : brochage ' + names[kind] + ' — « ' + t.q + ' » cherché sur ' + p + '.', 'warn');
          fb.innerHTML = '<p class="bad-msg">Non : ' + (p.charAt(0) === 'j' ? 'ce cavalier' : 'la broche ' + RA.esc(p)) + ' n\'est pas le bon endroit.' + (ctx.help === 0 ? ' ' + RA.esc(t.h) : '') + '</p>';
        }
        g.addEventListener('click', act);
        g.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); act(); } });
      });
    }
    show();
  }

  function renderCouleurs(el, ctx) {
    var round = 0, good = 0, N = 6, vals = ctx.shuffle(IDENT_VALUES).slice(0, N);
    function ident() {
      if (round >= N) {
        if (good < 5) {
          ctx.log('Phase 1 : lecture de résistances ' + good + '/' + N + ' — à refaire.', 'warn');
          el.innerHTML = '<p class="bad-msg">' + good + ' / ' + N + ' : il faut au moins 5 bonnes lectures.</p><button type="button" class="btn" id="cAgain">Recommencer avec d\'autres résistances</button>';
          el.querySelector('#cAgain').onclick = function () { round = 0; good = 0; vals = ctx.shuffle(IDENT_VALUES).slice(0, N); ident(); };
          return;
        }
        ctx.log('Phase 1 : lecture de résistances ' + good + '/' + N + '.', 'ok');
        return compose(0);
      }
      var v = vals[round], b = bands(v);
      var opts = [v, v * 10, v / 10, b[1] ? (b[1] * 10 + b[0]) * Math.pow(10, b[2]) : v * 100].filter(function (x, i, a) { return x >= 1 && a.indexOf(x) === i; });
      while (opts.length < 4) opts.push(v * Math.pow(10, opts.length));
      opts = ctx.shuffle(opts);
      el.innerHTML = '<h3>Lecture ' + (round + 1) + ' / ' + N + '</h3>' + resistorSVG(b) +
        (ctx.help === 0 ? '<p class="small">Anneaux : ' + bandNames(b) + '.</p>' : '') +
        '<div class="choices">' + opts.map(function (o) { return '<button type="button" data-v="' + o + '">' + fmtOhm(o) + '</button>'; }).join('') + '</div><div id="cFb"></div>';
      ctx.hint(el, 'Les deux premiers anneaux donnent deux chiffres, le troisième le nombre de zéros à ajouter.');
      el.querySelectorAll('[data-v]').forEach(function (bt) {
        bt.onclick = function () {
          var ok = +bt.getAttribute('data-v') === v;
          if (ok) good++;
          el.querySelectorAll('[data-v]').forEach(function (x) { x.disabled = true; });
          var fb = el.querySelector('#cFb');
          if (ctx.help === 2) { round++; return ident(); }
          bt.className = ok ? 'good' : 'bad';
          fb.innerHTML = '<p class="' + (ok ? 'ok-msg' : 'bad-msg') + '">' + (ok ? 'Exact' : 'Non') + ' : ' + bandNames(b) + ' = ' + fmtOhm(v) + '.</p><button type="button" class="btn" id="cNext">Suivante</button>';
          el.querySelector('#cNext').onclick = function () { round++; ident(); };
        };
      });
    }
    var TARGETS = [220, 1000, 2000];
    function compose(i) {
      if (i >= TARGETS.length) {
        ctx.log('Phase 1 : codes couleur des 3 résistances du projet composés correctement.', 'ok');
        el.innerHTML = '<p class="ok-msg">Tu sais lire et reconnaître les résistances du projet.</p><button type="button" class="btn" id="cDone">Étape suivante</button>';
        el.querySelector('#cDone').onclick = ctx.complete;
        return;
      }
      var target = TARGETS[i], sel = [2, 2, 1];
      var opt = COLORS.map(function (c, k) { return '<option value="' + k + '">' + c.n + '</option>'; }).join('');
      el.innerHTML = '<h3>Composer le code : ' + fmtOhm(target) + ' (' + (i + 1) + ' / 3)</h3><p>Choisis les trois premiers anneaux (le 4e est or, 5 %).</p>' +
        '<p><label>1er anneau <select id="b0">' + opt + '</select></label> <label>2e anneau <select id="b1">' + opt + '</select></label> <label>multiplicateur <select id="b2">' + opt + '</select></label></p>' +
        '<div id="cPrev"></div><p><button type="button" class="btn" id="cCheck">Vérifier</button></p><div id="cFb"></div>';
      function prev() { el.querySelector('#cPrev').innerHTML = resistorSVG(sel); }
      [0, 1, 2].forEach(function (k) {
        var s = el.querySelector('#b' + k); s.value = String(sel[k]);
        s.onchange = function () { sel[k] = +s.value; prev(); };
      });
      prev();
      el.querySelector('#cCheck').onclick = function () {
        var val = (sel[0] * 10 + sel[1]) * Math.pow(10, sel[2]);
        if (val === target && sel[0] !== 0) { compose(i + 1); return; }
        ctx.log('Phase 1 : code couleur pour ' + fmtOhm(target) + ' faux (' + bandNames(sel) + ').', 'warn');
        el.querySelector('#cFb').innerHTML = '<p class="bad-msg">' + (ctx.help === 2 ? 'Ce n\'est pas le bon code.' : 'Ton code donne ' + (sel[0] === 0 ? 'une valeur invalide (le 1er anneau n\'est jamais noir)' : fmtOhm(val)) + ', pas ' + fmtOhm(target) + '.') + '</p>';
      };
    }
    ident();
  }

  function renderAchat(el, ctx) {
    var st = RA.state();
    if (ctx.data.order) return receipt();
    var cart = {};
    el.innerHTML = '<div class="pick" id="shop"></div><p id="total"></p><p><button type="button" class="btn" id="buy">Passer la commande</button></p><div id="shopFb"></div>';
    ctx.hint(el.querySelector('#shopFb'), 'Il faut 13 types d\'articles indispensables. Méfie-toi des articles moins chers que les autres : buzzer, câble, carte, pile.');
    var shop = el.querySelector('#shop');
    shop.innerHTML = CATALOGUE.map(function (it, i) {
      return '<button type="button" data-i="' + i + '"><strong>' + RA.esc(it.nom) + '</strong><br>' + RA.eur(it.prix) + (it.conseil ? ' <span class="small">(outillage conseillé)</span>' : '') + '</button>';
    }).join('');
    function total() { return CATALOGUE.reduce(function (s, it) { return s + (cart[it.id] ? it.prix : 0); }, 0); }
    function upd() { el.querySelector('#total').textContent = 'Panier : ' + Object.keys(cart).filter(function (k) { return cart[k]; }).length + ' article(s), ' + RA.eur(total()); }
    shop.querySelectorAll('button').forEach(function (b) {
      b.onclick = function () { var it = CATALOGUE[+b.getAttribute('data-i')]; cart[it.id] = !cart[it.id]; b.className = cart[it.id] ? 'sel' : ''; upd(); };
    });
    upd();
    el.querySelector('#buy').onclick = function () {
      var have = {};
      CATALOGUE.forEach(function (it) { if (cart[it.id] && it.g) have[it.g] = true; });
      var missing = Object.keys(GROUPES).filter(function (g) { return !have[g]; });
      var fb = el.querySelector('#shopFb');
      if (missing.length) {
        ctx.log('Phase 1 : commande refusée, il manque ' + missing.length + ' pièce(s) indispensable(s).', 'warn');
        fb.innerHTML = '<p class="bad-msg">Commande non passée : il manque ' + (ctx.help === 2 ? missing.length + ' pièce(s) indispensable(s).' : missing.map(function (g) { return GROUPES[g]; }).join(', ') + '.') + ' Rien n\'a été payé.</p>';
        return;
      }
      var items = CATALOGUE.filter(function (it) { return cart[it.id]; });
      var sum = Math.round(total() * 100) / 100;
      ctx.data.order = items.map(function (it) { return it.id; });
      st.owned = true;
      st.budget.kit = sum;
      ctx.log('Phase 1 : commande passée — ' + items.length + ' articles, ' + RA.eur(sum) + '.', 'ok');
      items.forEach(function (it) { if (it.piege) ctx.log('Phase 1 : achat inutile — ' + it.nom + ' (' + RA.eur(it.prix) + ').', 'warn'); });
      ctx.save(); RA.renderHeader();
      receipt();
    };
    function receipt() {
      var items = CATALOGUE.filter(function (it) { return ctx.data.order.indexOf(it.id) >= 0; });
      var traps = items.filter(function (it) { return it.piege; });
      var h = '<h3>Bon de livraison</h3><table><tr><th>Article</th><th>Prix</th></tr>' +
        items.map(function (it) { return '<tr' + (it.piege ? ' class="hs"' : '') + '><td>' + RA.esc(it.nom) + '</td><td class="num">' + RA.eur(it.prix) + '</td></tr>'; }).join('') +
        '<tr><th>Total payé</th><th class="num">' + RA.eur(st.budget.kit) + '</th></tr></table>';
      if (traps.length) h += '<div class="bad-msg"><strong>À la réception, ' + traps.length + ' article(s) ne servent à rien pour ce robot :</strong><ul>' + traps.map(function (it) { return '<li>' + RA.esc(it.nom) + ' : ' + RA.esc(it.piege) + '</li>'; }).join('') + '</ul>Cet argent est dépensé.</div>';
      else h += '<p class="ok-msg">Commande sans erreur : aucun article inutile.</p>';
      h += '<p>Le kit est arrivé. Son état est visible sur l\'accueil, rubrique « État des pièces ».</p><button type="button" class="btn" id="shopNext">Étape suivante</button>';
      el.innerHTML = h;
      el.querySelector('#shopNext').onclick = ctx.complete;
    }
  }

  RA.definePhase(1, {
    steps: [
      { id: 'vue', title: 'Vue d\'ensemble du robot', html: LESSON_VUE },
      { id: 'fiches', title: 'Fiches des pièces', render: renderFiches },
      { id: 'broches', title: 'Reconnaître les brochages', html: LESSON_BROCHES, render: renderPins },
      { id: 'couleurs', title: 'Code couleur des résistances', html: LESSON_COULEURS, render: renderCouleurs },
      { id: 'fiche', title: 'Lire une fiche technique', html: LESSON_FICHE, quiz: QUIZ_FICHE, pass: 0.75 },
      { id: 'achat', title: 'Liste d\'achat et commande', html: LESSON_ACHAT, render: renderAchat },
      { id: 'quiz', title: 'Quiz de validation', html: '<p>15 questions. Il faut au moins 12 bonnes réponses (80 %).</p>', quiz: QUIZ, pass: 0.8 }
    ]
  });
})();

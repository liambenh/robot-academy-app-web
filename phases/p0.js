/* Robot Academy — Phase 0 : Sécurité et atelier.
   Partie 1 : DONNÉES (textes, exercices, quiz). Partie 2 : LOGIQUE des exercices. */
(function () {
  'use strict';

  /* ============================ DONNÉES ============================ */

  var LESSON_INTRO = `
<p>Avant de toucher une seule pièce, on apprend à travailler sans se blesser et sans détruire le matériel. Sur un vrai chantier, la majorité des pannes et des accidents viennent de gestes faits trop vite, pas de connaissances manquantes.</p>
<h3>Quelles énergies y a-t-il dans ce robot ?</h3>
<ul>
<li><strong>Les piles</strong> : 6 piles AA de 1,5 V montées en {{série}}, soit environ 9 V. C'est la seule vraie réserve d'énergie du robot.</li>
<li><strong>Le 5 V</strong> : fabriqué à partir des 9 V par le {{régulateur}} du module {{L298N}}. Il alimente l'{{ESP32}} et le capteur à ultrasons.</li>
<li><strong>Le 3,3 V</strong> : la tension de travail de l'ESP32. Ses broches {{GPIO}} ne supportent pas plus de 3,3 V.</li>
<li><strong>Le câble USB</strong> du Mac : 5 V, qui alimente l'ESP32 pendant le téléversement du programme.</li>
<li><strong>Le fer à souder</strong>, s'il est utilisé : une pointe à 300–400 °C.</li>
</ul>
<h3>Ce qui est dangereux… et ce qui ne l'est pas</h3>
<p>La {{tension}} de 9 V n'est <strong>pas dangereuse pour le cœur</strong> : elle est bien en dessous du seuil de {{TBTS}} (50 V alternatif, 120 V continu). Tu peux toucher les bornes d'une pile de 9 V sans risque d'électrocution.</p>
<p>Le vrai danger est ailleurs : <strong>la chaleur</strong>. Une pile AA alcaline neuve peut fournir plusieurs ampères de {{courant}} si on relie directement son + et son − : c'est un {{court-circuit}}. Le fil chauffe, la pile chauffe, l'isolant fond, et dans le pire des cas cela peut enflammer ce qui est autour.</p>
<div class="key"><strong>À retenir :</strong> dans ce projet, on ne risque pas l'électrocution. On risque la <strong>brûlure</strong>, le <strong>départ de feu</strong> par court-circuit, les <strong>yeux</strong> (bouts de fil coupés, projections) et la <strong>destruction des composants</strong>.</div>
<details class="guide"><summary>Pourquoi tant de précautions pour du 9 V ?</summary>
<p>Parce que les composants, eux, sont fragiles. L'ESP32 est détruit par 5 V sur une broche prévue pour 3,3 V. Le module L298N peut être détruit si on inverse les piles. Une seule erreur de câblage coûte une pièce, du temps et de l'argent. Les bons réflexes protègent autant ton porte-monnaie que tes doigts.</p></details>
<h3>Comment se passe la suite</h3>
<p>Cette phase contient des leçons et trois exercices pratiques : repérer les dangers d'un établi, trier des piles, réagir face à de la fumée. Un quiz final valide la phase.</p>`;

  var LESSON_ESPACE = `
<p>Un bon poste de travail évite la moitié des erreurs. Voici ce qu'il faut :</p>
<ul>
<li><strong>Une table dégagée, dure et sèche</strong> (bois ou plastique). Pas de nappe, pas de surface métallique nue qui pourrait relier des broches entre elles par-dessous la carte.</li>
<li><strong>Un bon éclairage</strong> : une lampe orientable. Les broches de l'ESP32 sont espacées de 2,54 mm et leurs inscriptions sont minuscules : on se trompe de broche dans la pénombre.</li>
<li><strong>Aucun liquide</strong> sur la table. Un verre renversé sur une carte sous tension provoque des courts-circuits ; même hors tension, il faut ensuite tout sécher plusieurs heures.</li>
<li><strong>Une boîte à compartiments</strong> pour les petites pièces : vis, résistances, LED. Une résistance perdue dans la moquette, c'est un montage bloqué.</li>
<li><strong>Les piles à part</strong>, dans leur emballage ou une boîte en plastique, jamais en vrac avec des objets métalliques.</li>
<li><strong>Une pièce aérée</strong>, surtout si tu soudes.</li>
<li><strong>Le schéma imprimé</strong> ou affiché à côté de toi, pour vérifier chaque fil.</li>
<li><strong>Des lunettes de protection</strong> pour couper les fils et souder.</li>
</ul>
<details class="guide"><summary>Conseil de pro : la « zone propre »</summary>
<p>Délimite une zone (un grand carton, un tapis de découpe) où ne se trouvent que le robot et les outils en cours d'usage. Tout ce qui ne sert pas à l'étape en cours est rangé. C'est ce que font les ateliers de réparation.</p></details>
<h3>Exercice : l'établi piégé</h3>
<p>Voici l'établi d'un débutant. Clique sur chaque élément qui te paraît <strong>dangereux</strong> pour toi ou pour le matériel. Certains éléments sont au contraire de bonnes pratiques : cliquer dessus compte comme une erreur de jugement.</p>`;

  /* Éléments de la scène : danger = true si c'est un risque à repérer. */
  var SCENE = [
    { id: 'eau', danger: true, nom: 'Verre d\'eau à côté de la carte', why: 'Un liquide près de l\'électronique : un geste maladroit et l\'eau coule sur la carte. Sous tension, c\'est un court-circuit immédiat. On boit loin de l\'établi.' },
    { id: 'fer', danger: true, nom: 'Fer à souder posé sur la table', why: 'Un fer chaud (300–400 °C) posé hors de son support peut rouler, brûler la table, faire fondre l\'isolant des fils, ou te brûler la main. Il retourne toujours dans son support, même pour 5 secondes.' },
    { id: 'piles', danger: true, nom: 'Piles en vrac avec des clés et des trombones', why: 'Un trombone ou une clé qui touche le + et le − d\'une pile fait un court-circuit : la pile et le métal chauffent fortement. Les piles se rangent dans une boîte, à part.' },
    { id: 'cutter', danger: true, nom: 'Cutter ouvert, lame sortie', why: 'Une lame sortie au milieu des fils, c\'est une coupure assurée en cherchant une pièce. On rentre la lame après chaque usage.' },
    { id: 'robot', danger: true, nom: 'Robot en cours de câblage, interrupteur sur ON', why: 'On ne câble jamais sous tension : un fil Dupont qui glisse sur la mauvaise broche peut griller l\'ESP32 ou le L298N en une fraction de seconde. Interrupteur coupé et USB débranché avant toute modification.' },
    { id: 'sol', danger: true, nom: 'Moquette synthétique et pull en laine', why: 'Frotter une moquette synthétique avec un pull en laine charge le corps en électricité statique (plusieurs milliers de volts). La décharge (ESD) peut détruire l\'ESP32 sans que tu la sentes.' },
    { id: 'lampe', danger: false, nom: 'Lampe de bureau orientable', why: 'Bonne pratique : un éclairage direct évite les erreurs de broche.' },
    { id: 'fenetre', danger: false, nom: 'Fenêtre entrouverte', why: 'Bonne pratique : la pièce est aérée, indispensable si l\'on soude.' },
    { id: 'boite', danger: false, nom: 'Boîte de rangement à compartiments', why: 'Bonne pratique : les petites pièces sont triées et ne se perdent pas.' },
    { id: 'multi', danger: false, nom: 'Multimètre éteint, rangé', why: 'Bonne pratique : l\'outil de contrôle est à portée de main.' }
  ];

  var LESSON_TENSION = `
<p>La règle la plus importante de toute l'électronique de loisir :</p>
<div class="danger-box"><strong>On ne branche, ne débranche et ne déplace jamais un fil quand le circuit est sous tension.</strong></div>
<p>« Sous tension » veut dire : une source d'énergie est reliée. Dans ce robot il y en a <strong>deux</strong> :</p>
<ol>
<li>les <strong>piles</strong>, coupées par l'interrupteur ;</li>
<li>le <strong>câble USB</strong> du Mac, qui alimente l'ESP32 même quand l'interrupteur des piles est coupé.</li>
</ol>
<p>Il faut donc couper <strong>les deux</strong>. Une LED allumée sur l'ESP32 ou sur le module L298N signifie qu'il reste une alimentation.</p>
<h3>Que se passe-t-il si on câble sous tension ?</h3>
<p>Un fil Dupont qu'on approche d'une broche touche souvent la broche voisine au passage. Sur l'ESP32 DevKit à 30 broches, la broche VIN (5 V) est voisine d'une broche GND [à vérifier selon ta carte : sur la version à 38 broches, la disposition change] : les relier une fraction de seconde fait un {{court-circuit}} sur l'alimentation 5 V. Sur le L298N, toucher la borne 12V avec un fil relié à un GPIO envoie 9 V dans l'ESP32 : destruction immédiate.</p>
<details class="guide"><summary>Et la mise sous tension, comment la faire ?</summary>
<p>Une fois le câblage vérifié (visuellement puis au {{multimètre}} en mode {{continuité}}), on met sous tension en observant pendant les premières secondes : odeur, fumée, composant qui chauffe (on approche le dos de la main sans toucher), LED qui ne s'allume pas. Au moindre doute, on coupe. C'est la « mise sous tension progressive » que tu pratiqueras en phase 4.</p></details>
<h3>Exercice : modifier un fil, dans le bon ordre</h3>
<p>Le robot est allumé et branché au Mac. Tu dois déplacer un fil. Clique sur les actions <strong>dans l'ordre où tu les ferais</strong>.</p>`;

  /* rang : les actions de même rang peuvent être faites dans n'importe quel ordre. */
  var SEQ = [
    { id: 'inter', r: 1, t: 'Couper l\'interrupteur des piles', tot: '' },
    { id: 'usb', r: 1, t: 'Débrancher le câble USB du Mac', tot: '' },
    { id: 'led', r: 2, t: 'Vérifier que toutes les LED de l\'ESP32 et du L298N sont éteintes', tot: 'Tu vérifies les LED alors qu\'une alimentation est encore branchée : elles sont allumées, la vérification ne sert à rien. Coupe d\'abord toutes les sources.' },
    { id: 'terre', r: 3, t: 'Toucher un objet métallique relié à la terre pour décharger l\'électricité statique', tot: 'Tu te décharges, très bien, mais le circuit est encore alimenté ou non vérifié. L\'ordre compte : sources coupées, puis vérification, puis décharge, puis manipulation.' },
    { id: 'modif', r: 4, t: 'Déplacer le fil en suivant le schéma', tot: 'Tu déplaces le fil trop tôt. Si le circuit est encore sous tension, le fil frotte la broche voisine en passant : étincelle, court-circuit, pièce grillée possible.' },
    { id: 'verif', r: 5, t: 'Revérifier le câblage (à l\'œil puis au multimètre)', tot: 'Tu veux vérifier un câblage que tu n\'as pas encore modifié.' },
    { id: 'power', r: 6, t: 'Remettre sous tension en observant 5 secondes (odeur, chaleur, LED)', tot: 'Tu remets sous tension avant d\'avoir fini et vérifié le câblage. C\'est exactement comme ça qu\'on grille des cartes.' }
  ];

  var LESSON_PILES = `
<p>Le robot est alimenté par 6 piles AA dans un coupleur (un boîtier qui les relie en {{série}}).</p>
<table>
<tr><th>Type de pile AA</th><th>Tension nominale</th><th>6 en série</th></tr>
<tr><td>Alcaline (jetable)</td><td>1,5 V (neuve au repos : environ 1,55 à 1,65 V)</td><td>environ 9 V</td></tr>
<tr><td>{{NiMH}} (rechargeable)</td><td>1,2 V</td><td>environ 7,2 V</td></tr>
</table>
<p>Une pile alcaline est considérée comme très usée vers 1,0 à 1,1 V sous charge. Au repos, une pile qui affiche moins de 1,3 V est déjà bien entamée.</p>
<h3>Les risques</h3>
<ul>
<li><strong>Court-circuit</strong> : + et − reliés par un objet métallique (clé, trombone, papier aluminium, fil dénudé). Chaleur forte, possible fuite ou rupture.</li>
<li><strong>Inversion de {{polarité}}</strong> : une pile mise à l'envers dans le coupleur diminue la tension totale et peut chauffer. Inverser tout le coupleur sur le module L298N peut détruire le module.</li>
<li><strong>Fuite</strong> : une pile vieille, déchargée à fond ou abîmée peut fuir. L'{{électrolyte}} d'une alcaline est de l'hydroxyde de potassium, <strong>corrosif</strong>. On le reconnaît à un dépôt blanc cristallisé.</li>
<li><strong>Recharger une pile alcaline</strong> : interdit. Elle peut chauffer, fuir ou éclater.</li>
</ul>
<h3>Les bonnes pratiques</h3>
<ul>
<li>Toujours <strong>6 piles identiques</strong> : même type, même marque, même âge. Ne jamais mélanger neuves et usées, ni alcalines et rechargeables : la plus faible se vide en premier et finit « poussée à l'envers » par les autres, ce qui favorise les fuites.</li>
<li>Vérifier le sens de chaque pile : le + (téton) contre le repère + du coupleur.</li>
<li>Retirer les piles si le robot ne sert pas pendant plusieurs semaines.</li>
<li>Pile qui fuit : ne pas la toucher à mains nues (gants ou papier), la mettre dans un sachet. Sur la peau : rincer longuement à l'eau. Dans l'œil : rincer abondamment au moins 15 minutes et consulter un médecin.</li>
<li>Piles usagées : jamais à la poubelle. En France, tout magasin qui vend des piles reprend gratuitement les piles usagées (bacs de collecte).</li>
</ul>
<details class="guide"><summary>Pourquoi la tension baisse quand les moteurs démarrent ?</summary>
<p>Une pile a une petite « résistance interne ». Plus on lui demande de courant, plus sa tension s'effondre. Au démarrage, les moteurs demandent beaucoup de courant : la tension des piles chute brièvement. Avec des piles faibles, elle peut chuter assez pour faire redémarrer l'ESP32. Tu le verras en phase 7.</p></details>
<h3>Exercice : choisir les 6 piles du coupleur</h3>
<p>Tu as mesuré 9 piles trouvées à l'atelier (tension au repos). Sélectionne les <strong>6</strong> piles que tu mets dans le coupleur, puis valide.</p>`;

  /* ok : la pile doit être choisie. */
  var PILES = [
    { lot: 'Lot A — alcalines neuves, même marque, péremption 2033', v: 1.61, aspect: 'propre', ok: true },
    { lot: 'Lot A — alcalines neuves, même marque, péremption 2033', v: 1.60, aspect: 'propre', ok: true },
    { lot: 'Lot A — alcalines neuves, même marque, péremption 2033', v: 1.62, aspect: 'propre', ok: true },
    { lot: 'Lot A — alcalines neuves, même marque, péremption 2033', v: 1.59, aspect: 'propre', ok: true },
    { lot: 'Lot A — alcalines neuves, même marque, péremption 2033', v: 1.61, aspect: 'propre', ok: true },
    { lot: 'Lot A — alcalines neuves, même marque, péremption 2033', v: 1.60, aspect: 'propre', ok: true },
    { lot: 'Lot A — alcalines, même marque, péremption 2033', v: 1.58, aspect: 'dépôt blanc cristallisé près du pôle −', ok: false, why: 'Le dépôt blanc est de l\'électrolyte qui a fui : pile à jeter (point de collecte), à manipuler avec des gants.' },
    { lot: 'Pile retrouvée au fond d\'un tiroir', v: 1.24, aspect: 'propre', ok: false, why: 'Pile usée (1,24 V au repos) : elle se viderait en premier et serait poussée à l\'envers par les autres.' },
    { lot: 'Rechargeable NiMH', v: 1.35, aspect: 'propre', ok: false, why: 'Chimie différente (NiMH, 1,2 V nominal) : on ne mélange jamais rechargeables et alcalines.' }
  ];

  var LESSON_ESD = `
<p>Quand tu marches sur une moquette synthétique ou retires un pull, ton corps se charge en électricité statique. Tu ne sens la décharge (la petite étincelle sur une poignée de porte) qu'à partir d'environ 3 000 V. Or certains composants peuvent être abîmés par des décharges de quelques centaines de volts, voire moins : tu peux détruire une puce sans rien sentir.</p>
<p>On appelle ça une {{ESD}}. L'ESP32 et le capteur HC-SR04 y sont sensibles. Les dégâts ne sont pas toujours immédiats : une broche peut être affaiblie et tomber en panne des semaines plus tard.</p>
<h3>Les gestes de protection</h3>
<ul>
<li>Avant de manipuler une carte, <strong>touche un objet métallique relié à la {{terre}}</strong> : par exemple un radiateur de chauffage central en métal nu [à vérifier chez toi : tous ne sont pas reliés à la terre]. Ne touche jamais une prise de courant pour cela.</li>
<li>Laisse les cartes dans leur <strong>sachet antistatique</strong> (gris métallisé ou rose) jusqu'au montage.</li>
<li>Tiens les cartes <strong>par les bords</strong>, sans toucher les broches ni les puces.</li>
<li>Évite la moquette synthétique, les pulls en laine ou en polaire. Pieds nus ou chaussures en cuir sur un carrelage, c'est mieux.</li>
<li>L'idéal : un {{bracelet antistatique}} relié à la terre (environ 5 à 10 €).</li>
</ul>
<details class="guide"><summary>Un air très sec aggrave le problème</summary>
<p>En hiver, avec le chauffage, l'air est sec et l'électricité statique s'accumule beaucoup plus facilement. C'est la saison où l'on grille le plus de cartes par ESD.</p></details>
<div class="key"><strong>À retenir :</strong> se décharger <strong>avant</strong> de toucher la carte, la tenir par les bords, éviter moquette et laine.</div>`;

  var LESSON_FUMEE = `
<p>Même avec de bons réflexes, cela arrive un jour : une odeur de plastique chaud, un petit filet de fumée, un composant brûlant. Il faut réagir <strong>vite et dans le bon ordre</strong>.</p>
<ol>
<li><strong>Couper l'alimentation</strong> : interrupteur des piles <em>et</em> câble USB. Si l'interrupteur ne suffit pas, retirer le coupleur en le tenant par son boîtier en plastique.</li>
<li><strong>Ne pas toucher</strong> le composant : un régulateur ou un circuit en court-circuit peut dépasser largement la température qui brûle la peau.</li>
<li><strong>Ne pas souffler dessus, ne pas verser d'eau.</strong></li>
<li><strong>Aérer</strong> et ne pas respirer la fumée : les plastiques brûlés dégagent des fumées irritantes.</li>
<li><strong>Attendre</strong> que tout refroidisse (10 à 15 minutes), puis inspecter à l'œil et à la loupe : composant noirci, fondu, gonflé, odeur.</li>
<li><strong>Trouver la cause</strong> hors tension (schéma, mesures au multimètre) <strong>avant</strong> de remettre sous tension. Rebrancher « pour voir » refait exactement la même chose.</li>
<li><strong>Noter l'incident</strong> au journal d'atelier : heure, symptôme, cause trouvée, pièce changée.</li>
</ol>
<div class="danger-box"><strong>Si une flamme apparaît et ne s'éteint pas d'elle-même :</strong> ne prends pas de risque. Coupe l'alimentation seulement si c'est sans danger, éloigne-toi et appelle les pompiers (18) ou le numéro d'urgence européen (112).</div>
<details class="guide"><summary>Comment sentir si un composant chauffe sans se brûler ?</summary>
<p>Approche le <strong>dos de la main</strong> à un centimètre, sans toucher : la chaleur rayonnée suffit à repérer le composant fautif. Le dos de la main est plus sensible à la chaleur et, en cas de réflexe, on retire la main au lieu de saisir l'objet.</p></details>
<h3>Exercice : l'incident</h3>
<p>Mise en situation. Lis chaque situation et choisis ce que tu fais.</p>`;

  var SMOKE = [
    { s: 'Tu viens de mettre le robot sous tension. Une odeur de plastique chaud apparaît et un filet de fumée sort du module L298N. L\'USB est aussi branché au Mac.',
      c: [
        { t: 'Couper l\'interrupteur des piles et débrancher l\'USB', ok: true },
        { t: 'Toucher le module du doigt pour trouver le composant qui chauffe', why: 'Brûlure au doigt : le régulateur en court-circuit était à une température qui marque la peau. Et pendant ce temps, le courant continue de passer.' },
        { t: 'Souffler sur la fumée pour mieux voir', why: 'La fumée s\'écarte, mais le court-circuit continue : le module chauffe encore plus. Tu as perdu de précieuses secondes.' },
        { t: 'Prendre une photo pour demander de l\'aide sur un forum', why: 'Pendant la photo, le courant continue de passer. Le composant finit par éclater. On coupe d\'abord, on documente ensuite.' }
      ] },
    { s: 'L\'interrupteur est coupé, l\'USB débranché. Une légère fumée continue de monter pendant quelques secondes, puis s\'arrête.',
      c: [
        { t: 'Aérer la pièce et s\'éloigner de la fumée', ok: true },
        { t: 'Verser un peu d\'eau sur le module pour le refroidir', why: 'L\'eau s\'infiltre sous les composants et dans le coupleur encore branché : nouveaux courts-circuits possibles et corrosion. Jamais d\'eau sur de l\'électronique.' },
        { t: 'Rebrancher tout de suite pour voir si ça marche encore', why: 'La cause est toujours là : la fumée repart de plus belle et cette fois le module est complètement détruit.' },
        { t: 'Respirer de près pour identifier l\'odeur', why: 'Les fumées de plastique brûlé sont irritantes. Tu tousses et tes yeux piquent. On aère et on s\'éloigne.' }
      ] },
    { s: 'La pièce est aérée. Le module est encore très chaud.',
      c: [
        { t: 'Attendre 10 à 15 minutes que tout refroidisse', ok: true },
        { t: 'Le retirer à la main pour l\'examiner tout de suite', why: 'Brûlure : le dissipateur et le régulateur gardent la chaleur longtemps.' },
        { t: 'Le mettre au congélateur pour le refroidir vite', why: 'La condensation qui se forme en sortant du congélateur dépose de l\'eau sur la carte. Mauvaise idée.' }
      ] },
    { s: 'Tout est froid. Tu inspectes à la loupe : le petit régulateur noir près des bornes à vis est noirci.',
      c: [
        { t: 'Chercher la cause hors tension : relire le schéma et mesurer au multimètre', ok: true },
        { t: 'Changer le module et rebrancher exactement pareil', why: 'Même câblage, même cause : le module neuf grille à son tour. Une pièce changée sans cause trouvée est une pièce perdue.' },
        { t: 'Remettre sous tension quelques secondes pour voir si ça refume', why: 'Tu refais l\'incident exprès. La cause n\'est toujours pas connue.' }
      ] },
    { s: 'Tu as trouvé la cause : le fil + des piles était vissé sur la borne 5V au lieu de 12V. Que fais-tu ensuite ?',
      c: [
        { t: 'Noter l\'incident au journal (heure, symptôme, cause, pièce changée), corriger, faire vérifier le câblage, puis remettre sous tension en observant', ok: true },
        { t: 'Corriger le fil et ne rien noter, puisque c\'est réglé', why: 'Sans trace écrite, tu refais la même erreur au prochain montage, et tu ne sais plus quelle pièce a déjà souffert.' }
      ] },
    { s: 'Autre jour, autre situation : une petite flamme apparaît sur un fil et ne s\'éteint pas d\'elle-même.',
      c: [
        { t: 'Couper l\'alimentation si c\'est sans danger, s\'éloigner et appeler le 18 ou le 112', ok: true },
        { t: 'Étouffer la flamme à mains nues', why: 'Brûlure grave assurée. On ne touche pas une flamme.' },
        { t: 'Jeter un verre d\'eau sur le robot et le coupleur', why: 'L\'eau sur un circuit alimenté peut aggraver les courts-circuits et projeter du liquide. On s\'éloigne et on appelle les secours.' }
      ] }
  ];

  var LESSON_OUTILS = `
<p>Quelques outils de base suffisent pour ce robot. Chacun a ses gestes de sécurité.</p>
<h3>Tournevis</h3>
<p>Un petit tournevis plat (2 à 3 mm) pour les bornes à vis du module L298N, et un cruciforme pour le châssis. Serrer fermement mais sans forcer : on peut arracher la borne du circuit imprimé.</p>
<h3>Pince coupante et pince à dénuder</h3>
<p>Les petits bouts de fil coupés <strong>sautent</strong> à grande vitesse, souvent vers le visage. Porte des <strong>lunettes</strong>, tiens la chute avec un doigt, et oriente la pince vers le bas.</p>
<h3>Fer à souder (si les moteurs n'ont pas de fils déjà soudés)</h3>
<ul>
<li>La pointe est entre 300 et 400 °C. Le fer se repose <strong>toujours</strong> dans son support.</li>
<li>Le fil à souder contient du {{flux}} : sa fumée irrite. Aère, ne te penche pas au-dessus.</li>
<li>Si ton fil à souder contient du plomb (étain-plomb), lave-toi les mains après et ne mange pas à l'établi.</li>
<li>Débranche le fer dès que tu as fini, et laisse-le refroidir dans son support.</li>
<li>Une soudure réussie est brillante et en forme de petit cône. Une soudure terne et granuleuse est une {{soudure froide}} : elle fait des faux contacts. C'est une des pannes que tu devras diagnostiquer.</li>
</ul>
<h3>Cutter</h3>
<p>Lame rentrée après chaque usage, on coupe en éloignant la lame de soi.</p>
<h3>Multimètre</h3>
<p>Le {{multimètre}} est l'outil de diagnostic principal. Tu apprendras à t'en servir en phase 2. Règle de base : on choisit le mode <strong>avant</strong> de poser les pointes, et on ne mesure <strong>jamais</strong> une résistance ou une continuité sur un circuit sous tension.</p>
<details class="guide"><summary>Liste minimale d'outils pour ce projet</summary>
<p>Tournevis plat 2–3 mm, tournevis cruciforme, pince coupante, multimètre, lunettes de protection. En option : pince à dénuder, fer à souder et support, bracelet antistatique, ruban adhésif d'électricien, colliers de serrage.</p></details>`;

  var QUIZ = [
    { q: 'Pourquoi ne faut-il jamais déplacer un fil quand le robot est sous tension ?', c: ['Le fil peut toucher une broche voisine et provoquer un court-circuit ou griller une carte', 'Les fils Dupont s\'usent plus vite sous tension', 'Le programme de l\'ESP32 s\'efface', 'Ce n\'est pas grave tant que la tension est faible'], a: 0, why: 'Un fil qui glisse touche la broche voisine : court-circuit ou mauvaise tension sur une broche, et la pièce grille.', hint: 'Pense à ce qui se passe quand l\'extrémité du fil passe à côté de la bonne broche.' },
    { q: 'Quelle tension donnent 6 piles AA alcalines en série ?', c: ['1,5 V', '6 V', 'Environ 9 V', '12 V'], a: 2, why: 'En série, les tensions s\'additionnent : 6 × 1,5 V = 9 V.', hint: 'En série, les tensions s\'additionnent.' },
    { q: 'Quelle tension maximale supportent les broches GPIO de l\'ESP32 ?', c: ['3,3 V', '5 V', '9 V', '12 V'], a: 0, why: 'L\'ESP32 fonctionne en 3,3 V et ses broches ne supportent pas le 5 V. C\'est pour cela que le signal ECHO du capteur passe par un pont diviseur.', hint: 'C\'est la tension de travail de l\'ESP32.' },
    { q: 'Une odeur de brûlé apparaît à la mise sous tension. Première action ?', c: ['Chercher le composant chaud avec le doigt', 'Couper l\'interrupteur des piles et débrancher l\'USB', 'Ouvrir le programme pour voir s\'il y a un bug', 'Attendre pour voir si ça passe'], a: 1, why: 'On coupe toutes les sources d\'énergie d\'abord. Tant que le courant passe, la pièce continue de chauffer.' },
    { q: 'Comment repérer un composant qui chauffe sans se brûler ?', c: ['Le pincer entre deux doigts', 'Approcher le dos de la main sans toucher', 'Le lécher', 'Verser une goutte d\'eau dessus'], a: 1, why: 'Le dos de la main approché à un centimètre sent la chaleur rayonnée, sans contact.' },
    { q: 'Une pile présente un dépôt blanc cristallisé. Que fais-tu ?', c: ['Je l\'essuie et je l\'utilise', 'Je la manipule avec des gants ou du papier et je la dépose dans un bac de collecte', 'Je la mets à la poubelle', 'Je la recharge pour la réparer'], a: 1, why: 'C\'est de l\'électrolyte (hydroxyde de potassium), corrosif. Pile hors d\'usage, à recycler, sans contact avec la peau.' },
    { q: 'Quel geste protège l\'ESP32 de l\'électricité statique ?', c: ['Souffler sur la carte avant de la toucher', 'Toucher un objet métallique relié à la terre puis tenir la carte par les bords', 'Porter un pull en laine', 'Poser la carte sur la moquette'], a: 1, why: 'On se décharge sur un objet relié à la terre, puis on évite de toucher broches et puces.' },
    { q: 'Pourquoi ne pas mélanger une pile usée avec des piles neuves ?', c: ['Ce n\'est pas un problème', 'La pile usée se vide en premier, peut être « poussée à l\'envers » par les autres et fuir', 'Les piles neuves se rechargent sur l\'usée', 'Le robot irait trop vite'], a: 1, why: 'La pile la plus faible limite tout le pack et peut subir une inversion, ce qui favorise les fuites.' },
    { q: 'Tu mets les piles dans ta poche avec tes clés. Quel est le risque ?', c: ['Aucun', 'Les clés se magnétisent', 'Un court-circuit entre + et − par les clés : la pile chauffe fortement', 'Les piles se déchargent dans le téléphone'], a: 2, why: 'Le métal relie le + et le − : court-circuit, chaleur, risque de brûlure et de fuite.' },
    { q: 'Les 9 V des piles sont-ils dangereux pour le cœur ?', c: ['Oui, c\'est mortel', 'Non : c\'est de la très basse tension ; le danger vient surtout de la chaleur en cas de court-circuit', 'Seulement si on a les mains mouillées', 'Seulement avec des piles neuves'], a: 1, why: 'On est sous le seuil de TBTS (120 V en continu). Le vrai risque est thermique : court-circuit, échauffement, départ de feu.' },
    { q: 'Où pose-t-on le fer à souder chaud entre deux soudures ?', c: ['Sur la table', 'Toujours dans son support', 'Sur le châssis du robot', 'Debout contre le mur'], a: 1, why: 'Sa pointe est à 300–400 °C : hors support, il roule, brûle et fait fondre les fils.' },
    { q: 'Que faire de la fumée de soudure ?', c: ['La respirer, elle est sans danger', 'Aérer et ne pas se pencher au-dessus : la fumée du flux est irritante', 'Souder fenêtre fermée pour garder la chaleur', 'Utiliser un ventilateur soufflé directement sur le fer'], a: 1, why: 'La fumée de flux irrite les voies respiratoires : pièce aérée, visage pas au-dessus du panache.' },
    { q: 'Une flamme apparaît et ne s\'éteint pas d\'elle-même. Que fais-tu ?', c: ['Je l\'étouffe avec la main', 'Je verse de l\'eau sur le circuit', 'Je coupe l\'alimentation si c\'est sans danger, je m\'éloigne et j\'appelle le 18 ou le 112', 'Je filme pour le journal'], a: 2, why: 'On ne prend pas de risque : on s\'éloigne et on appelle les secours.' },
    { q: 'Après un incident (composant grillé), avant de remettre sous tension, il faut :', c: ['Changer la pièce et rebrancher pareil', 'Trouver la cause hors tension (schéma, multimètre) et noter l\'incident au journal', 'Attendre une journée', 'Rebrancher pour vérifier que c\'est bien cassé'], a: 1, why: 'Sans cause trouvée, la pièce neuve grillera de la même façon.' },
    { q: 'Quand tu coupes un fil à la pince coupante :', c: ['Je regarde de près sans protection', 'Je porte des lunettes et je tiens la chute du fil', 'Je coupe vers mon visage pour mieux voir', 'Je coupe sous tension'], a: 1, why: 'Les chutes de fil partent à grande vitesse : lunettes, chute tenue, pince orientée vers le bas.' },
    { q: 'Que faire des piles usagées ?', c: ['Poubelle ordinaire', 'Bac de collecte (tout magasin qui vend des piles les reprend gratuitement)', 'Les brûler', 'Les recharger'], a: 1, why: 'Les piles contiennent des métaux et produits chimiques : elles se recyclent via les bacs de collecte.' }
  ];

  /* ============================ LOGIQUE ============================ */

  function sceneSVG() {
    /* Dessin simple : chaque élément est un groupe cliquable avec un cadre « mark » invisible. */
    function hot(id, x, y, w, h, inner, label, lx, ly) {
      return '<g class="hot" data-id="' + id + '" role="button" tabindex="0" aria-label="' + RA.esc(label) + '">' + inner +
        '<rect class="mark" x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="6" fill="#fff" fill-opacity="0"/>' +
        '<text x="' + lx + '" y="' + ly + '" font-size="14" text-anchor="middle" fill="#1f2328">' + RA.esc(label) + '</text></g>';
    }
    var s = '<svg class="scene" viewBox="0 0 800 460" xmlns="http://www.w3.org/2000/svg">';
    s += '<rect x="0" y="0" width="800" height="300" fill="#e9eef2"/>';
    // sol
    s += hot('sol', 0, 330, 800, 130,
      '<rect x="0" y="330" width="800" height="130" fill="#b9a6c9"/>' +
      '<path d="M0 350 H800 M0 370 H800 M0 390 H800 M0 410 H800 M0 430 H800" stroke="#a592b6" stroke-width="2"/>' +
      '<path d="M330 360 q40 -20 80 0 l10 50 h-100 z" fill="#c0392b"/>',
      'Moquette synthétique + pull en laine', 560, 405);
    // table
    s += '<rect x="20" y="270" width="760" height="18" fill="#8a6440"/><rect x="40" y="288" width="16" height="60" fill="#6e4f31"/><rect x="744" y="288" width="16" height="60" fill="#6e4f31"/>';
    // fenêtre
    s += hot('fenetre', 600, 18, 170, 120,
      '<rect x="610" y="25" width="150" height="100" fill="#cfe6f7" stroke="#555" stroke-width="3"/><path d="M685 25 V125" stroke="#555" stroke-width="3"/><path d="M685 25 L720 35 V115 L685 125" fill="#e3f1fb" stroke="#555" stroke-width="2"/>',
      'Fenêtre entrouverte', 685, 16);
    // lampe
    s += hot('lampe', 30, 40, 150, 230,
      '<rect x="50" y="258" width="60" height="12" fill="#333"/><path d="M80 258 L60 140 L140 80" stroke="#333" stroke-width="6" fill="none"/><path d="M125 65 L170 85 L150 115 Z" fill="#333"/>',
      'Lampe orientable', 105, 58);
    // multimètre
    s += hot('multi', 185, 190, 70, 80,
      '<rect x="195" y="200" width="50" height="70" rx="5" fill="#f1c40f" stroke="#333"/><rect x="203" y="208" width="34" height="16" fill="#cfd8c4"/><circle cx="220" cy="246" r="10" fill="#333"/>',
      'Multimètre', 220, 186);
    // verre d'eau + carte
    s += hot('eau', 270, 180, 110, 90,
      '<rect x="280" y="205" width="30" height="62" fill="#d6eaf8" stroke="#5d6d7e"/><rect x="282" y="225" width="26" height="40" fill="#85c1e9"/>' +
      '<rect x="318" y="246" width="55" height="20" fill="#1f4e79"/><rect x="325" y="250" width="14" height="10" fill="#bbb"/>',
      'Verre d\'eau près de la carte', 330, 170);
    // fer à souder
    s += hot('fer', 390, 215, 130, 55,
      '<path d="M400 262 L480 246" stroke="#2c3e50" stroke-width="12" stroke-linecap="round"/><path d="M480 246 L510 240" stroke="#c0392b" stroke-width="4"/><path d="M398 262 q-20 10 -30 4" stroke="#111" stroke-width="3" fill="none"/>',
      'Fer à souder chaud posé', 455, 232);
    // piles + clés
    s += hot('piles', 530, 228, 110, 42,
      '<rect x="540" y="252" width="34" height="12" rx="3" fill="#27ae60"/><rect x="560" y="240" width="34" height="12" rx="3" fill="#27ae60" transform="rotate(-20 577 246)"/>' +
      '<rect x="586" y="254" width="34" height="12" rx="3" fill="#27ae60"/><circle cx="618" cy="244" r="7" fill="none" stroke="#95a5a6" stroke-width="3"/><path d="M624 248 l14 10" stroke="#95a5a6" stroke-width="3"/>',
      'Piles en vrac + clés', 585, 224);
    // cutter
    s += hot('cutter', 630, 240, 80, 72,
      '<rect x="648" y="254" width="40" height="10" rx="2" fill="#e67e22"/><path d="M688 255 L705 259 L688 263 Z" fill="#bdc3c7"/>',
      'Cutter ouvert', 668, 306);
    // robot sous tension
    s += '<g transform="translate(0,-16)">' + hot('robot', 560, 150, 170, 72,
      '<rect x="575" y="178" width="140" height="34" rx="4" fill="#7f8c8d"/><circle cx="595" cy="214" r="10" fill="#333"/><circle cx="695" cy="214" r="10" fill="#333"/>' +
      '<circle cx="630" cy="186" r="5" fill="#ff3b30"/><rect x="660" y="182" width="16" height="10" fill="#333"/><text x="668" y="176" font-size="10" text-anchor="middle">ON</text>' +
      '<path d="M700 184 q20 -20 10 -30" stroke="#e74c3c" stroke-width="2" fill="none"/>',
      'Robot en câblage, interrupteur ON', 645, 166) + '</g>';
    // boîte de rangement
    s += hot('boite', 715, 225, 70, 45,
      '<rect x="722" y="238" width="56" height="30" fill="#ecf0f1" stroke="#555"/><path d="M740 238 V268 M760 238 V268 M722 253 H778" stroke="#555"/>',
      'Boîte de tri', 750, 230);
    s += '</svg>';
    return s;
  }

  function renderScene(el, ctx) {
    var found = ctx.data.sceneFound || {}, errors = 0;
    var total = SCENE.filter(function (x) { return x.danger; }).length;
    el.innerHTML = sceneSVG() + '<p id="sceneCount"></p><div id="sceneFb"></div>';
    ctx.hint(el, 'Il y a ' + total + ' dangers. Pense aux liquides, à la chaleur, au métal près des piles, aux lames, à l\'alimentation et au sol.');
    var fb = el.querySelector('#sceneFb');
    function count() {
      var n = SCENE.filter(function (x) { return x.danger && found[x.id]; }).length;
      el.querySelector('#sceneCount').textContent = ctx.help === 2 ? 'Dangers repérés : ' + n : 'Dangers repérés : ' + n + ' / ' + total;
      return n;
    }
    function mark(g, cls) { g.setAttribute('class', 'hot ' + cls); }
    SCENE.forEach(function (it) {
      var g = el.querySelector('[data-id="' + it.id + '"]');
      if (found[it.id]) mark(g, 'found');
      function act() {
        if (found[it.id]) return;
        if (it.danger) {
          found[it.id] = true; mark(g, 'found');
          fb.innerHTML = '<p class="ok-msg"><strong>Danger repéré : ' + RA.esc(it.nom) + '.</strong> ' + (ctx.help === 2 ? '' : RA.esc(it.why)) + '</p>';
          ctx.data.sceneFound = found; ctx.save();
        } else {
          errors++; mark(g, 'safe');
          fb.innerHTML = '<p class="bad-msg"><strong>Ce n\'est pas un danger : ' + RA.esc(it.nom) + '.</strong> ' + (ctx.help === 2 ? '' : RA.esc(it.why)) + '</p>';
          ctx.log('Phase 0 : établi — « ' + it.nom + ' » pris à tort pour un danger.', 'warn');
        }
        if (count() === total) {
          ctx.log('Phase 0 : établi piégé — les ' + total + ' dangers repérés (' + errors + ' erreur' + (errors > 1 ? 's' : '') + ' de jugement).', 'ok');
          var recap = '<h3>Les ' + total + ' dangers</h3><ul>' + SCENE.filter(function (x) { return x.danger; }).map(function (x) { return '<li><strong>' + RA.esc(x.nom) + '</strong> : ' + RA.esc(x.why) + '</li>'; }).join('') + '</ul>';
          fb.innerHTML += recap + '<button type="button" class="btn" id="sceneNext">Étape suivante</button>';
          el.querySelector('#sceneNext').onclick = ctx.complete;
        }
      }
      g.addEventListener('click', act);
      g.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); act(); } });
    });
    if (count() === total) {
      fb.innerHTML = '<p class="ok-msg">Exercice déjà réussi.</p><button type="button" class="btn" id="sceneNext">Étape suivante</button>';
      el.querySelector('#sceneNext').onclick = ctx.complete;
    }
  }

  function renderSeq(el, ctx) {
    var items = ctx.shuffle(SEQ), level = 1, doneIds = {}, errors = 0;
    el.innerHTML = '<ol class="seq" id="seqDone"></ol><div class="pick" id="seqPick"></div><div id="seqFb"></div>';
    ctx.hint(el, 'Commence par supprimer toutes les sources d\'énergie (il y en a deux), et termine par la remise sous tension.');
    var pick = el.querySelector('#seqPick'), fb = el.querySelector('#seqFb'), list = el.querySelector('#seqDone');
    function draw() {
      pick.innerHTML = items.filter(function (x) { return !doneIds[x.id]; })
        .map(function (x) { return '<button type="button" data-s="' + x.id + '">' + RA.esc(x.t) + '</button>'; }).join('');
      pick.querySelectorAll('button').forEach(function (b) {
        b.onclick = function () { choose(b.getAttribute('data-s')); };
      });
    }
    function remainingAt(r) { return SEQ.filter(function (x) { return x.r === r && !doneIds[x.id]; }).length; }
    function choose(id) {
      var it = SEQ.filter(function (x) { return x.id === id; })[0];
      if (it.r === level) {
        doneIds[id] = true;
        list.innerHTML += '<li>' + RA.esc(it.t) + '</li>';
        fb.innerHTML = '';
        if (!remainingAt(level)) level++;
        if (level > 6) {
          ctx.log('Phase 0 : procédure « modifier un fil » réussie (' + errors + ' erreur' + (errors > 1 ? 's' : '') + ').', 'ok');
          pick.innerHTML = '';
          fb.innerHTML = '<p class="ok-msg"><strong>Procédure correcte.</strong> Sources coupées, absence de tension vérifiée, décharge statique, modification, vérification, remise sous tension surveillée.</p><button type="button" class="btn" id="seqNext">Étape suivante</button>';
          el.querySelector('#seqNext').onclick = ctx.complete;
          return;
        }
        draw();
      } else {
        errors++;
        ctx.log('Phase 0 : procédure « modifier un fil » — action trop tôt : ' + it.t + '.', 'warn');
        var msg = it.r < level ? 'Déjà fait.' : (it.tot || 'Pas encore : une autre action doit venir avant.');
        if (ctx.help === 2) {
          fb.innerHTML = '<p class="bad-msg"><strong>Mauvais ordre.</strong> ' + RA.esc(msg) + ' La procédure recommence depuis le début.</p>';
          level = 1; doneIds = {}; list.innerHTML = ''; items = ctx.shuffle(SEQ);
        } else {
          fb.innerHTML = '<p class="bad-msg"><strong>Conséquence :</strong> ' + RA.esc(msg) + '</p>';
        }
        draw();
      }
    }
    draw();
  }

  function renderPiles(el, ctx) {
    var piles = ctx.shuffle(PILES), sel = {};
    el.innerHTML = '<div class="pick" id="pilePick"></div><p><button type="button" class="btn" id="pileOk">Mettre ces piles dans le coupleur</button> <span id="pileN"></span></p><div id="pileFb"></div>';
    ctx.hint(el, 'Regarde trois choses pour chaque pile : la tension, l\'aspect, et si elle appartient au même lot que les autres.');
    var pick = el.querySelector('#pilePick'), fb = el.querySelector('#pileFb');
    pick.innerHTML = piles.map(function (p, i) {
      return '<button type="button" data-i="' + i + '"><strong>Pile ' + (i + 1) + ' : ' + p.v.toFixed(2).replace('.', ',') + ' V</strong><br><span class="small">' + RA.esc(p.lot) + '<br>Aspect : ' + RA.esc(p.aspect) + '</span></button>';
    }).join('');
    function nsel() { return Object.keys(sel).filter(function (k) { return sel[k]; }).length; }
    pick.querySelectorAll('button').forEach(function (b) {
      b.onclick = function () {
        var i = b.getAttribute('data-i');
        sel[i] = !sel[i];
        b.className = sel[i] ? 'sel' : '';
        el.querySelector('#pileN').textContent = nsel() + ' pile(s) choisie(s) sur 6';
      };
    });
    el.querySelector('#pileOk').onclick = function () {
      if (nsel() !== 6) { fb.innerHTML = '<p class="bad-msg">Le coupleur contient exactement 6 piles.</p>'; return; }
      var wrong = piles.filter(function (p, i) { return !!sel[i] !== p.ok; });
      if (!wrong.length) {
        ctx.log('Phase 0 : tri des piles réussi (6 alcalines neuves du même lot).', 'ok');
        fb.innerHTML = '<p class="ok-msg"><strong>Bon choix.</strong> 6 alcalines neuves, du même lot, sans fuite. Tension totale mesurée aux bornes du coupleur : environ ' +
          piles.filter(function (p) { return p.ok; }).reduce(function (s, p) { return s + p.v; }, 0).toFixed(2).replace('.', ',') + ' V.</p>' +
          '<button type="button" class="btn" id="pileNext">Étape suivante</button>';
        el.querySelector('#pileNext').onclick = ctx.complete;
        pick.querySelectorAll('button').forEach(function (b) { b.disabled = true; });
        return;
      }
      ctx.log('Phase 0 : tri des piles — mauvais choix (' + wrong.length + ' pile(s) mal triée(s)).', 'warn');
      var bad = piles.filter(function (p, i) { return sel[i] && !p.ok; });
      var html = '<p class="bad-msg"><strong>Problème dans le coupleur.</strong> ';
      if (ctx.help === 2) html += bad.length + ' pile(s) ne devraient pas y être. Recommence.';
      else html += bad.map(function (p) { return RA.esc(p.why); }).join(' ');
      fb.innerHTML = html + '</p>';
    };
  }

  function renderSmoke(el, ctx) {
    var round = 0, errors = 0;
    function show() {
      if (round >= SMOKE.length) {
        ctx.log('Phase 0 : exercice incident terminé (' + errors + ' mauvais réflexe' + (errors > 1 ? 's' : '') + ').', errors ? 'warn' : 'ok');
        el.innerHTML = '<p class="ok-msg"><strong>Incident géré correctement.</strong> Couper, ne pas toucher, aérer, attendre, trouver la cause, noter. En cas de flamme persistante : s\'éloigner et appeler le 18 ou le 112.</p><button type="button" class="btn" id="smNext">Étape suivante</button>';
        el.querySelector('#smNext').onclick = ctx.complete;
        return;
      }
      var r = SMOKE[round], opts = ctx.shuffle(r.c);
      el.innerHTML = '<p class="small">Situation ' + (round + 1) + ' / ' + SMOKE.length + '</p><p class="danger-box">' + RA.esc(r.s) + '</p><div class="choices" id="smC"></div><div id="smFb"></div>';
      var box = el.querySelector('#smC');
      box.innerHTML = opts.map(function (o, i) { return '<button type="button" data-i="' + i + '">' + RA.esc(o.t) + '</button>'; }).join('');
      if (round === 0) ctx.hint(el, 'Tant que le courant passe, la situation empire. Que faut-il supprimer en premier ?');
      box.querySelectorAll('button').forEach(function (b) {
        b.onclick = function () {
          var o = opts[+b.getAttribute('data-i')];
          if (o.ok) { round++; show(); return; }
          errors++;
          ctx.log('Phase 0 : incident simulé — mauvais réflexe : ' + o.t + '.', 'warn');
          var fb = el.querySelector('#smFb');
          if (ctx.help === 2) {
            fb.innerHTML = '<p class="bad-msg"><strong>Conséquence :</strong> ' + RA.esc(o.why) + '</p><button type="button" class="btn" id="smRe">Reprendre la situation depuis le début</button>';
            box.querySelectorAll('button').forEach(function (x) { x.disabled = true; });
            el.querySelector('#smRe').onclick = function () { round = 0; show(); };
          } else {
            b.className = 'bad'; b.disabled = true;
            fb.innerHTML = '<p class="bad-msg"><strong>Conséquence :</strong> ' + RA.esc(o.why) + ' Choisis une autre action.</p>';
          }
        };
      });
    }
    show();
  }

  RA.definePhase(0, {
    steps: [
      { id: 'intro', title: 'Pourquoi la sécurité d\'abord', html: LESSON_INTRO },
      { id: 'espace', title: 'L\'espace de travail', html: LESSON_ESPACE, render: renderScene },
      { id: 'tension', title: 'Ne jamais câbler sous tension', html: LESSON_TENSION, render: renderSeq },
      { id: 'piles', title: 'Les piles et leurs risques', html: LESSON_PILES, render: renderPiles },
      { id: 'esd', title: 'L\'électricité statique', html: LESSON_ESD },
      { id: 'fumee', title: 'Fumée, chaleur : la procédure', html: LESSON_FUMEE, render: renderSmoke },
      { id: 'outils', title: 'Outils et gestes sûrs', html: LESSON_OUTILS },
      { id: 'quiz', title: 'Quiz de validation', html: '<p>16 questions. Il faut au moins 13 bonnes réponses (80 %) pour valider la phase. Les questions et les réponses sont mélangées à chaque essai.</p>', quiz: QUIZ, pass: 0.8 }
    ]
  });
})();

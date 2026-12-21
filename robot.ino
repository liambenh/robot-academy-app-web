/*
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

#include <BLEDevice.h>
#include <BLEServer.h>
#include <BLEUtils.h>
#include <BLE2902.h>

// ---------- Réglages (modifiés en phase 6 et 7) ----------
const int SEUIL_CM = 20;   // distance d'arrêt devant un obstacle, en cm
const int VITESSE = 200;   // vitesse de croisière, de 0 (arrêt) à 255 (maximum)
const int TRIM_G = 0;      // correction du moteur gauche (équilibrage), de -40 à 40
const int TRIM_D = 0;      // correction du moteur droit
const char* NOM_BLE = "RobotAcademy";   // nom visible dans la liste Bluetooth

// ---------- Câblage (ne pas modifier) ----------
const int IN1 = 26, IN2 = 27, IN3 = 14, IN4 = 25, ENA = 32, ENB = 33;
const int TRIG = 5, ECHO = 18, LED = 4, BUZZER = 23;

// ---------- Service UART Nordic (BLE) ----------
#define UART_SERVICE "6E400001-B5A3-F393-E0A9-E50E24DCCA9E"
#define UART_RX      "6E400002-B5A3-F393-E0A9-E50E24DCCA9E"  // le téléphone écrit ici
#define UART_TX      "6E400003-B5A3-F393-E0A9-E50E24DCCA9E"  // le robot répond ici

const int PWM_FREQ = 1000;  // fréquence de la PWM des moteurs, en hertz
const int PWM_BITS = 8;     // résolution : valeurs de 0 à 255

// ---------- État du robot ----------
char commande = 'S';             // dernière commande de mouvement reçue
bool lumiere = false;            // LED allumée ou non
unsigned long finKlaxon = 0;     // moment (en ms) où le klaxon doit se taire
unsigned long derniereMesure = 0;
long distanceCm = -1;            // -1 = pas de mesure valide
int compteurAffichage = 0;
BLECharacteristic* txChar = nullptr;
volatile char recue = 0;         // commande arrivée par Bluetooth, traitée dans loop()

int borne(int v) { return v < 0 ? 0 : (v > 255 ? 255 : v); }

// g et d vont de -255 à 255 : positif = en avant, négatif = en arrière, 0 = arrêt
void moteurs(int g, int d) {
  digitalWrite(IN1, g > 0 ? HIGH : LOW);
  digitalWrite(IN2, g < 0 ? HIGH : LOW);
  digitalWrite(IN3, d > 0 ? HIGH : LOW);
  digitalWrite(IN4, d < 0 ? HIGH : LOW);
  ledcWrite(ENA, borne(abs(g)));
  ledcWrite(ENB, borne(abs(d)));
}

void appliquer() {
  int vg = borne(VITESSE + TRIM_G), vd = borne(VITESSE + TRIM_D);
  switch (commande) {
    case 'F': moteurs(vg, vd); break;     // avancer
    case 'B': moteurs(-vg, -vd); break;   // reculer
    case 'L': moteurs(-vg, vd); break;    // pivoter vers la gauche
    case 'R': moteurs(vg, -vd); break;    // pivoter vers la droite
    default:  moteurs(0, 0);              // S ou inconnu : arrêt
  }
}

long mesurerDistance() {
  digitalWrite(TRIG, LOW);
  delayMicroseconds(2);
  digitalWrite(TRIG, HIGH);         // impulsion de 10 microsecondes : « crie ! »
  delayMicroseconds(10);
  digitalWrite(TRIG, LOW);
  unsigned long duree = pulseIn(ECHO, HIGH, 30000UL);  // attend l'écho 30 ms au plus
  if (duree == 0) return -1;        // pas d'écho : rien à portée (ou capteur en panne)
  return duree / 58;                // aller-retour du son : 58 µs par centimètre
}

void notifier(const char* msg) {
  if (txChar == nullptr) return;
  txChar->setValue((uint8_t*)msg, strlen(msg));
  txChar->notify();
}

class RxCallbacks : public BLECharacteristicCallbacks {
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

void traiter(char c) {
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

void setup() {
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

void loop() {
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

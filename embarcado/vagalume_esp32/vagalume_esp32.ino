#include <WiFi.h>

static const int ESP_ID     = 1;
static const int N_SENSORES = 5;

static const int PINOS[N_SENSORES] = { 36, 39, 35, 34, 32 };

static const uint32_t INTERVALO_MS   = 500;
static const int      AMOSTRAS_ADC   = 24;
static const int      AMOSTRAS_CALIB = 40;

static const int LIMIAR_OCUPA  = 400;
static const int LIMIAR_LIBERA = 250;
static const int CONFIRMACOES  = 2;

static int repouso[N_SENSORES];
static int ocupada[N_SENSORES];
static int contagem[N_SENSORES];

static int lerMv(int pino) {
  analogReadMilliVolts(pino);
  uint32_t soma = 0;
  for (int i = 0; i < AMOSTRAS_ADC; i++) {
    soma += analogReadMilliVolts(pino);
    delayMicroseconds(200);
  }
  return (int)(soma / (uint32_t)AMOSTRAS_ADC);
}

static void calibrar() {
  Serial.println("# calibrando o repouso - as vagas devem estar vazias");
  uint32_t soma[N_SENSORES] = { 0 };
  for (int n = 0; n < AMOSTRAS_CALIB; n++) {
    for (int i = 0; i < N_SENSORES; i++) soma[i] += (uint32_t)lerMv(PINOS[i]);
    delay(20);
  }
  Serial.print("# repouso (mV):");
  for (int i = 0; i < N_SENSORES; i++) {
    repouso[i]  = (int)(soma[i] / (uint32_t)AMOSTRAS_CALIB);
    ocupada[i]  = 0;
    contagem[i] = 0;
    Serial.print(' ');
    Serial.print(repouso[i]);
  }
  Serial.println();
}

static void classificar(int i, int mv) {
  int d    = abs(mv - repouso[i]);
  int quer = ocupada[i];
  if (d > LIMIAR_OCUPA)       quer = 1;
  else if (d < LIMIAR_LIBERA) quer = 0;

  if (quer != ocupada[i]) {
    if (++contagem[i] >= CONFIRMACOES) {
      ocupada[i]  = quer;
      contagem[i] = 0;
    }
  } else {
    contagem[i] = 0;
  }
}

void setup() {
  setCpuFrequencyMhz(80);

  Serial.begin(115200);
  delay(200);

  WiFi.mode(WIFI_OFF);
  btStop();

  analogReadResolution(12);
  for (int i = 0; i < N_SENSORES; i++) {
    analogSetPinAttenuation(PINOS[i], ADC_11db);
  }

  Serial.print("# vagalume no esp=");
  Serial.print(ESP_ID);
  Serial.print(" pinos 36,39,35,34,32 ocupa>");
  Serial.print(LIMIAR_OCUPA);
  Serial.print("mV libera<");
  Serial.print(LIMIAR_LIBERA);
  Serial.println("mV");

  delay(300);
  calibrar();
}

void loop() {
  static uint32_t proximo = 0;

  while (Serial.available()) {
    int c = Serial.read();
    if (c == 'c' || c == 'C') calibrar();
  }

  uint32_t agora = millis();
  if ((int32_t)(agora - proximo) < 0) return;
  proximo = agora + INTERVALO_MS;

  int mv[N_SENSORES];
  for (int i = 0; i < N_SENSORES; i++) {
    mv[i] = lerMv(PINOS[i]);
    classificar(i, mv[i]);
  }

  Serial.print("{\"esp\":");
  Serial.print(ESP_ID);
  Serial.print(",\"vagas\":[");
  for (int i = 0; i < N_SENSORES; i++) {
    if (i) Serial.print(',');
    Serial.print(ocupada[i]);
  }
  Serial.print("],\"mv\":[");
  for (int i = 0; i < N_SENSORES; i++) {
    if (i) Serial.print(',');
    Serial.print(mv[i]);
  }
  Serial.println("]}");
}

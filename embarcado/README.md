# VagaLume — programação embarcada

Código do lado físico do sistema: o firmware dos nós sensores e a ponte que
roda no Raspberry Pi. O app Expo está na raiz deste repositório.

```
20 sensores Hall SS49E
      │  (5 por placa, saída analógica)
      ▼
4 × ESP32 DevKit V1          vagalume_esp32/vagalume_esp32.ino
      │  USB serial, 115200, uma linha JSON a cada ~500 ms
      ▼
hub USB alimentado (12 V) → Raspberry Pi 3 "pivagalume"
      │
      ▼
ponte serial → MQTT          raspberry/vagalume_ponte.py
      │
      ▼
Mosquitto local (1883 MQTT / 9001 WebSocket)
      │  bridge só de saída
      ▼
broker.hivemq.com  →  app (prefixo vagalume-imt-4k7q9/)
```

## Conteúdo

| Caminho | O que é |
|---|---|
| `vagalume_esp32/vagalume_esp32.ino` | Firmware de um nó (5 vagas). As 4 placas rodam o mesmo código. |
| `raspberry/vagalume_ponte.py` | Ponte serial → MQTT. É a v2: a ocupação é decidida aqui, não no ESP. |
| `raspberry/vagalume-ponte.service` | Unit systemd (**modelo** — conferir com `systemctl cat vagalume-ponte`). |
| `raspberry/mosquitto/vagalume.conf` | Listeners MQTT + WebSocket do broker local. |
| `raspberry/mosquitto/ponte-internet.conf` | Bridge de saída para o broker público. |

## Contrato ESP → ponte

O que não pode mudar de um lado sem mudar o outro:

- A ponte lê **somente** o campo `mv` do JSON. `esp` e `vagas` são ignorados.
- `mv` tem sempre **5 valores** em milivolts. A ponte compara com o repouso que
  ela mediu e descarta o pacote se o tamanho mudar.
- Cadência de ~**500 ms**. A calibração da ponte usa 6 amostras (~3 s) e o
  watchdog dela reinicia a placa (pulso RTS) após 10 s sem JSON válido.
- Cada linha termina em `\n` e começa com `{`. Linhas que não começam com `{`
  são descartadas pela ponte — por isso o firmware pode logar com `#`.

Formato: `{"esp":1,"vagas":[0,1,0,0,0],"mv":[1650,1652,1648,1651,1649]}`

## Por que os limiares são diferentes nos dois lados

Não é inconsistência, é divisão de responsabilidade:

| | Limiar ocupa / libera | Para que serve |
|---|---|---|
| ESP32 | 400 / 250 mV | só o campo `vagas` e o log da própria placa |
| Ponte (Pi) | 200 / 120 mV | **a ocupação que vai pro MQTT e pro app** |

A sensibilidade de operação mora no Pi justamente para poder ser ajustada sem
regravar as 4 placas. Mudar os limiares do `.ino` não muda nada no app.

## Gravar uma placa

Placa "ESP32 Dev Module", Arduino-ESP32 core 2.0+ (o firmware usa
`analogReadMilliVolts`). As **vagas precisam estar vazias** quando a placa
liga: o repouso de cada sensor é medido no boot. Para remedir sem reiniciar,
mandar `c` pela serial.

Ligação por placa: S1 → VP (GPIO36), S2 → VN (GPIO39), S3 → D35, S4 → D34,
S5 → D32 — todos no ADC1. Em repouso o SS49E fica em ~VCC/2 (≈1650 mV); é o
que o monitor serial a 115200 deve mostrar na linha `# repouso (mV):`.

Todas as 4 placas vão gravadas com `ESP_ID = 1` de propósito: quem identifica
o nó é a porta USB física do Pi.

| Porta (`/dev/serial/by-path/...usb-usb-0:X`) | Vagas |
|---|---|
| 1.2 | V1–V5 |
| 1.3 | V6–V10 |
| 1.4 | V11–V15 |
| 1.5 | V16–V20 |

Não trocar os cabos de porta. Com o hub USB no meio, os caminhos `by-path`
passam a incluir a porta do hub — conferir com `ls -l /dev/serial/by-path/`.

## Subir a ponte no Pi

```bash
scp raspberry/vagalume_ponte.py pivagalume@pivagalume.maua.br:~/
sudo systemctl restart vagalume-ponte
journalctl -u vagalume-ponte -f
```

As vagas devem estar vazias no restart (a ponte mede o repouso nos primeiros
~3 s). Recalibrar depois, sem reiniciar:

```bash
sudo systemctl kill -s USR1 vagalume-ponte
```

## Tópicos MQTT (todos retidos)

- `vagalume/vagas/V1` … `vagalume/vagas/V20` → `livre` / `ocupada`
- `vagalume/estado` → `{"ts":…, "vagas":[20 itens], "livres":N}` (só publicado
  quando as 20 vagas são conhecidas)
- `vagalume/status` → `online` / `offline` (LWT)
- Na internet: os mesmos tópicos com prefixo `vagalume-imt-4k7q9/`.

Conferir: `mosquitto_sub -h pivagalume.maua.br -t 'vagalume/#' -v`

## Pendências conhecidas

- O broker público não tem autenticação. Trocar por HiveMQ Cloud com
  usuário/senha + TLS, e ligar autenticação no Mosquitto local (Lab 08).
- O sketch em `vagalume_esp32/` foi reconstruído a partir do comportamento
  documentado do firmware em operação — o sketch original não foi versionado.
  Ver a nota de procedência no topo do arquivo.

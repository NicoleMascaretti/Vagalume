#!/usr/bin/env python3
import glob, json, signal, threading, time
import serial
import paho.mqtt.client as mqtt

BROKER = "localhost"
MAPA = {}
TIMEOUT_SEM_DADOS = 10

LIMIAR_OCUPA = 200
LIMIAR_LIBERA = 120
CONFIRMACOES = 2
AMOSTRAS_CALIB = 6

estado = [None] * 20
lock = threading.Lock()
ultimo_dado = {}
conexoes = {}
reabrir = {}

repouso = {}
amostras = {}
situacao = {}
contagem = {}


def log(msg):
    print(msg, flush=True)


def abrir(caminho):
    s = serial.Serial()
    s.port, s.baudrate, s.timeout = caminho, 115200, 1
    s.dtr = s.rts = False
    s.open()
    return s


def recalibrar(*_):
    repouso.clear()
    amostras.clear()
    log("[calibração] pedida - medindo o repouso de novo (deixe as vagas vazias)")


def classificar(caminho, mv, primeira):
    rep = repouso.get(caminho)
    if rep is None:
        lista = amostras.setdefault(caminho, [])
        lista.append(mv)
        if len(lista) < AMOSTRAS_CALIB:
            return None
        rep = [sum(col) / len(col) for col in zip(*lista)]
        repouso[caminho] = rep
        amostras.pop(caminho, None)
        situacao[caminho] = [0] * len(rep)
        contagem[caminho] = [0] * len(rep)
        log(f"[calibração] V{primeira}-V{primeira + len(rep) - 1} repouso (mV): "
            + ", ".join(f"{r:.0f}" for r in rep))
        return situacao[caminho][:]

    if len(mv) != len(rep):
        return None
    sit, cont = situacao[caminho], contagem[caminho]
    for i, (v, r) in enumerate(zip(mv, rep)):
        d = abs(v - r)
        if d > LIMIAR_OCUPA:
            quer = 1
        elif d < LIMIAR_LIBERA:
            quer = 0
        else:
            quer = sit[i]
        if quer != sit[i]:
            cont[i] += 1
            if cont[i] >= CONFIRMACOES:
                sit[i], cont[i] = quer, 0
                log(f"V{primeira + i} {'ocupada' if quer else 'livre'} (diferença {d:.0f} mV)")
        else:
            cont[i] = 0
    return sit[:]


def publicar(vagas, primeira, cliente):
    mudou = False
    with lock:
        for i, v in enumerate(vagas):
            n = primeira + i
            if estado[n - 1] != v:
                estado[n - 1] = v
                mudou = True
                cliente.publish(f"vagalume/vagas/V{n}",
                                "ocupada" if v else "livre", qos=1, retain=True)
        if mudou and None not in estado:
            resumo = {"ts": int(time.time()), "vagas": estado,
                      "livres": estado.count(0)}
            cliente.publish("vagalume/estado", json.dumps(resumo), qos=1, retain=True)
            log(resumo)


def ler_porta(caminho, primeira, cliente):
    while True:
        s = None
        try:
            s = abrir(caminho)
            reabrir[caminho] = False
            ultimo_dado[caminho] = time.time()
            conexoes[caminho] = s
            log(f"[ok] {caminho} -> V{primeira}-V{primeira + 4}")
            while not reabrir.get(caminho):
                linha = s.readline().decode(errors="ignore").strip()
                if not linha.startswith("{"):
                    continue
                try:
                    dado = json.loads(linha)
                    mv = [float(x) for x in dado["mv"]]
                    ultimo_dado[caminho] = time.time()
                    vagas = classificar(caminho, mv, primeira)
                    if vagas is not None:
                        publicar(vagas, primeira, cliente)
                except (ValueError, KeyError, TypeError, IndexError):
                    pass
            log(f"[reabrindo] {caminho}")
        except Exception as e:
            log(f"[erro] {caminho}: {e} - tentando de novo em 3 s")
            time.sleep(3)
        finally:
            conexoes.pop(caminho, None)
            if s is not None:
                try:
                    s.close()
                except Exception:
                    pass
        time.sleep(1)


def vigia():
    while True:
        time.sleep(2)
        agora = time.time()
        for caminho, s in list(conexoes.items()):
            if agora - ultimo_dado.get(caminho, agora) <= TIMEOUT_SEM_DADOS:
                continue
            log(f"[reset] {caminho} sem dados - reiniciando ESP")
            try:
                s.rts = True
                time.sleep(0.2)
                s.rts = False
            except Exception as e:
                log(f"[vigia] falha ao resetar {caminho}: {e}")
            ultimo_dado[caminho] = time.time()
            reabrir[caminho] = True
            try:
                s.cancel_read()
            except Exception:
                pass


def main():
    signal.signal(signal.SIGUSR1, recalibrar)
    log(f"[config] ocupa > {LIMIAR_OCUPA} mV, libera < {LIMIAR_LIBERA} mV, "
        f"{CONFIRMACOES} confirmações")

    portas = sorted(p for p in glob.glob("/dev/serial/by-path/*") if "usbv2" not in p)
    mapa = MAPA or {p: 1 + 5 * i for i, p in enumerate(portas)}

    try:
        cliente = mqtt.Client(mqtt.CallbackAPIVersion.VERSION2, client_id="vagalume-pi")
    except AttributeError:
        cliente = mqtt.Client(client_id="vagalume-pi")
    cliente.will_set("vagalume/status", "offline", retain=True)
    cliente.on_connect = lambda c, *a: c.publish("vagalume/status", "online", retain=True)
    cliente.connect(BROKER, 1883)
    cliente.loop_start()

    for caminho, primeira in mapa.items():
        threading.Thread(target=ler_porta, args=(caminho, primeira, cliente),
                         daemon=True).start()
    threading.Thread(target=vigia, daemon=True).start()

    while True:
        time.sleep(60)


if __name__ == "__main__":
    main()

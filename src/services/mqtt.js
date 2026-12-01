
export const MQTT_ENDERECOS = [
  { url: 'ws://10.33.161.23:9001', prefixo: '' },
  { url: 'ws://172.20.10.7:9001', prefixo: '' },
  { url: 'wss://broker.hivemq.com:8884/mqtt', prefixo: 'vagalume-imt-4k7q9/' },
];

const TEMPO_CONEXAO_MS = 4000;

const ascii = (s) => Array.from(s, (c) => c.charCodeAt(0) & 0xff);
const campo = (s) => { const b = ascii(s); return [b.length >> 8, b.length & 0xff, ...b]; };
const tamanho = (n) => {
  const out = [];
  do { let d = n % 128; n = Math.floor(n / 128); if (n > 0) d |= 0x80; out.push(d); } while (n > 0);
  return out;
};
const pacote = (tipo, corpo) => [tipo, ...tamanho(corpo.length), ...corpo];
const texto = (bytes) => {
  let s = '';
  for (let i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]);
  try { return decodeURIComponent(escape(s)); } catch { return s; }
};

export function conectarMQTT(enderecos, onMensagem, onEstado) {
  let ws = null, ping = null, retry = null, limite = null;
  let encerrado = false, buf = [], indice = 0, conectou = false;

  const enviar = (bytes) => {
    if (ws && ws.readyState === 1) ws.send(new Uint8Array(bytes).buffer);
  };

  const processar = (end) => {
    while (buf.length >= 2) {
      let mult = 1, len = 0, i = 1, byte;
      do {
        if (i >= buf.length) return;
        byte = buf[i++];
        len += (byte & 0x7f) * mult;
        mult *= 128;
      } while (byte & 0x80);
      if (buf.length < i + len) return;
      const tipo = buf[0] >> 4;
      const qos = (buf[0] >> 1) & 3;
      const corpo = buf.slice(i, i + len);
      buf = buf.slice(i + len);

      if (tipo === 2) {
        clearTimeout(limite);
        if (corpo[1] === 0) {
          conectou = true;
          onEstado(true, end.url);
          enviar(pacote(0x82, [0, 1, ...campo(end.prefixo + 'vagalume/#'), 0]));
          clearInterval(ping);
          ping = setInterval(() => enviar([0xc0, 0]), 20000);
        } else {
          ws.onclose && ws.onclose();
        }
      } else if (tipo === 3) {
        const tl = (corpo[0] << 8) | corpo[1];
        let topico = texto(corpo.slice(2, 2 + tl));
        if (end.prefixo && topico.startsWith(end.prefixo)) topico = topico.slice(end.prefixo.length);
        const inicio = 2 + tl + (qos > 0 ? 2 : 0);
        onMensagem(topico, texto(corpo.slice(inicio)));
      }
    }
  };

  let tentativa = 0;

  const conectar = () => {
    if (encerrado) return;
    const end = enderecos[indice];
    const minha = ++tentativa;
    buf = [];
    conectou = false;

    const falhar = () => {
      if (minha !== tentativa || encerrado) return;
      tentativa++;
      clearTimeout(limite);
      clearInterval(ping);
      const velho = ws;
      if (velho) {
        velho.onopen = velho.onmessage = velho.onerror = velho.onclose = null;
        try { velho.close(); } catch {}
      }
      onEstado(false, null);
      proximo();
    };

    try {
      ws = new WebSocket(end.url, ['mqtt']);
    } catch {
      return falhar();
    }
    ws.binaryType = 'arraybuffer';
    limite = setTimeout(() => { if (!conectou) falhar(); }, TEMPO_CONEXAO_MS);
    ws.onopen = () => {
      const id = 'vagalume-app-' + Math.random().toString(16).slice(2, 10);
      enviar(pacote(0x10, [...campo('MQTT'), 4, 0x02, 0, 30, ...campo(id)]));
    };
    ws.onmessage = (e) => {
      const dados = new Uint8Array(e.data);
      for (let k = 0; k < dados.length; k++) buf.push(dados[k]);
      processar(end);
    };
    ws.onerror = falhar;
    ws.onclose = falhar;
  };

  const proximo = () => {
    if (encerrado) return;
    indice = conectou ? 0 : (indice + 1) % enderecos.length;
    retry = setTimeout(conectar, indice === 0 ? 2000 : 300);
  };

  conectar();
  return () => {
    encerrado = true;
    clearTimeout(retry);
    clearTimeout(limite);
    clearInterval(ping);
    if (ws) {
      ws.onopen = ws.onmessage = ws.onerror = ws.onclose = null;
      try { ws.close(); } catch {}
    }
  };
}

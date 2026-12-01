import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { zonaDe, ORDEM_PROXIMIDADE } from '../data/estacionamentos';
import { conectarMQTT, MQTT_ENDERECOS } from '../services/mqtt';

const TOTAL = 20;

const estadoInicial = () =>
  Array.from({ length: TOTAL }, (_, i) => {
    const id = i + 1;
    return { id, zona: zonaDe(id), status: 'desconhecida' };
  });

export function useVagas() {
  const [vagas, setVagas] = useState(estadoInicial);
  const [atualizadoEm, setAtualizadoEm] = useState(() => Date.now());
  const [conectado, setConectado] = useState(false);
  const [online, setOnline] = useState(false);

  useEffect(() => {
    const atualizar = (fn) => {
      setVagas((prev) => {
        const prox = fn(prev);
        const mudou = prox.some((v, i) => v.status !== prev[i].status);
        if (!mudou) return prev;
        setAtualizadoEm(Date.now());
        return prox;
      });
    };

    return conectarMQTT(
      MQTT_ENDERECOS,
      (topico, msg) => {
        if (topico === 'vagalume/status') {
          setOnline(msg === 'online');
        } else if (topico === 'vagalume/estado') {
          try {
            const { vagas: lista } = JSON.parse(msg);
            if (Array.isArray(lista) && lista.length === TOTAL && !lista.includes(null)) {
              atualizar((prev) => prev.map((v, i) => ({ ...v, status: lista[i] ? 'ocupada' : 'livre' })));
            }
          } catch {}
        } else if (topico.startsWith('vagalume/vagas/V')) {
          const n = parseInt(topico.slice('vagalume/vagas/V'.length), 10);
          if (n >= 1 && n <= TOTAL && (msg === 'livre' || msg === 'ocupada')) {
            atualizar((prev) => prev.map((v) => (v.id === n ? { ...v, status: msg } : v)));
          }
        }
      },
      (ok) => {
        setConectado(ok);
        if (!ok) setOnline(false);
      }
    );
  }, []);

  return useMemo(() => {
    const livres = vagas.filter((v) => v.status === 'livre').length;
    const porZona = ['A', 'B', 'C', 'D'].map((zona) => ({
      zona,
      livres: vagas.filter((v) => v.zona === zona && v.status === 'livre').length,
      total: vagas.filter((v) => v.zona === zona).length,
    }));
    const sugestao =
      ORDEM_PROXIMIDADE.map((id) => vagas.find((v) => v.id === id)).find((v) => v && v.status === 'livre') ||
      null;
    const aoVivo = conectado && online;
    return { vagas, livres, total: vagas.length, porZona, sugestao, atualizadoEm, conectado, online, aoVivo, simulado: false };
  }, [vagas, atualizadoEm, conectado, online]);
}

export const ConexaoContext = createContext({ aoVivo: true });
export const useConexao = () => useContext(ConexaoContext);

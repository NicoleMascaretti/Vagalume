import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import * as Location from 'expo-location';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTheme } from '../theme';
import { useToast } from '../components/Toast';
import { useVagas, ConexaoContext } from '../hooks/useVagas';
import { useAgora } from '../hooks/useAgora';
import { ESTACIONAMENTOS, CAMPUS_MAUA, rotuloVaga } from '../data/estacionamentos';
import { abrirRota, distanciaM } from '../utils/format';
import { aviso, sucesso, toque } from '../utils/haptics';

import MapaLeaflet from '../components/MapaLeaflet';
import SearchBar from '../components/SearchBar';
import Sheet from '../components/Sheet';
import { DetalheEstacionamento, ListaProximos } from '../components/ConteudoGaveta';
import PlantaModal from '../components/PlantaModal';
import AjustesModal from '../components/AjustesModal';
import ModoCarro from '../components/ModoCarro';
import LoginScreen from './LoginScreen';

const semAcento = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

export default function MapScreen() {
  const { c, isDark } = useTheme();
  const insets = useSafeAreaInsets();
  const { height: H } = useWindowDimensions();
  const mostrarToast = useToast();
  const mapaRef = useRef(null);
  const gavetaRef = useRef(null);

  const [usuario, setUsuario] = useState(null);
  const [selecionadoId, setSelecionadoId] = useState(null);
  const [plantaAberta, setPlantaAberta] = useState(false);
  const [ajustesAbertos, setAjustesAbertos] = useState(false);
  const [loginAberto, setLoginAberto] = useState(false);
  const [carroAberto, setCarroAberto] = useState(false);
  const [alertasGerais, setAlertasGerais] = useState(true);
  const [avisos, setAvisos] = useState([]);

  const dadosG = useVagas();
  const conexao = useMemo(() => ({ aoVivo: dadosG.aoVivo }), [dadosG.aoVivo]);
  const dadosPorLot = { 'bloco-g': dadosG };
  const agora = useAgora();

  const estacionamentos = useMemo(
    () =>
      ESTACIONAMENTOS.map((e) => ({
        ...e,
        livres: dadosPorLot[e.id] ? dadosPorLot[e.id].livres : 0,
        distancia: usuario ? distanciaM(usuario, e) : null,
      })),
    [dadosG.livres, usuario]
  );
  const lot = estacionamentos.find((e) => e.id === selecionadoId) || null;

  const snapPoints = useMemo(() => {
    const peek = 168 + insets.bottom;
    const meio = Math.min(Math.round(H * 0.72), 500) + insets.bottom;
    return [peek, meio];
  }, [H, insets.bottom]);

  useEffect(() => {
    let vivo = true;
    (async () => {
      try {
        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status !== 'granted') {
          vivo && mostrarToast({ titulo: 'Sem acesso à localização', mensagem: 'Mostrando o Campus Mauá.', tone: 'alerta' });
          return;
        }
        const pos = await Promise.race([
          Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }),
          new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), 8000)),
        ]);
        if (!vivo) return;
        const u = { latitude: pos.coords.latitude, longitude: pos.coords.longitude };
        setUsuario(u);
        if (distanciaM(u, CAMPUS_MAUA) < 5000) mapaRef.current?.flyTo(u.latitude, u.longitude, 16);
      } catch (e) {
        vivo && mostrarToast({ titulo: 'Não foi possível achar sua localização', mensagem: 'Mostrando o Campus Mauá.', tone: 'alerta' });
      }
    })();
    return () => {
      vivo = false;
    };
  }, []);

  const anterior = useRef(dadosG.vagas);
  useEffect(() => {
    const antes = anterior.current;
    anterior.current = dadosG.vagas;
    if (!alertasGerais || !avisos.includes('bloco-g')) return;
    const liberou = dadosG.vagas.find((v, i) => v.status === 'livre' && antes[i] && antes[i].status === 'ocupada');
    if (liberou) {
      sucesso();
      mostrarToast({
        titulo: `${rotuloVaga(liberou.id)} liberou no Bloco G`,
        mensagem: `Zona ${liberou.zona} · ${dadosG.livres} ${dadosG.livres === 1 ? 'vaga livre' : 'vagas livres'} agora`,
        tone: 'livre',
        duracao: 4500,
      });
      setAvisos((a) => a.filter((x) => x !== 'bloco-g'));
    }
  }, [dadosG.vagas]);

  const alternarAviso = useCallback(
    (id) => {
      const ativo = avisos.includes(id);
      if (!ativo && !alertasGerais) {
        aviso();
        mostrarToast({ titulo: 'Alertas de vaga desligados', mensagem: 'Ative em Ajustes para receber avisos.', tone: 'alerta' });
        return;
      }
      toque();
      setAvisos((a) => (ativo ? a.filter((x) => x !== id) : [...a, id]));
      mostrarToast(
        ativo
          ? { titulo: 'Aviso desativado', tone: 'neutro', icone: 'notifications-off' }
          : { titulo: 'Aviso ativado', mensagem: 'Vamos avisar quando uma vaga liberar.', tone: 'livre', icone: 'notifications' }
      );
    },
    [avisos, alertasGerais]
  );

  const selecionar = useCallback(
    (id) => {
      const e = ESTACIONAMENTOS.find((x) => x.id === id);
      if (!e) return;
      toque();
      setSelecionadoId(id);
      gavetaRef.current?.snapTo(1);
      mapaRef.current?.focar(e.latitude, e.longitude, 17, snapPoints[1] / 2 - 40);
    },
    [snapPoints]
  );

  const voltarParaLista = useCallback(() => {
    setSelecionadoId(null);
    gavetaRef.current?.snapTo(0);
  }, []);

  const buscar = async (q) => {
    const n = semAcento(q);
    const achado = ESTACIONAMENTOS.find((e) => semAcento(e.nome).includes(n) || semAcento(e.curto).includes(n));
    if (achado || n.includes('maua')) {
      selecionar((achado || ESTACIONAMENTOS[0]).id);
      return;
    }
    try {
      const r = await Location.geocodeAsync(q);
      if (r.length > 0) {
        mapaRef.current?.flyTo(r[0].latitude, r[0].longitude, 16);
        gavetaRef.current?.snapTo(0);
      } else {
        mostrarToast({ titulo: 'Local não encontrado', mensagem: 'Tente com rua e cidade, ex.: "Rua X, São Caetano".', tone: 'alerta' });
      }
    } catch (e) {
      mostrarToast({ titulo: 'Busca indisponível agora', mensagem: 'Verifique a conexão e tente de novo.', tone: 'alerta' });
    }
  };

  const centralizarUsuario = () => {
    toque();
    if (usuario) mapaRef.current?.flyTo(usuario.latitude, usuario.longitude, 17);
    else mostrarToast({ titulo: 'Localização indisponível', mensagem: 'Permita o acesso à localização nos ajustes do celular.', tone: 'alerta' });
  };

  const lotBlocoG = estacionamentos[0];

  return (
    <ConexaoContext.Provider value={conexao}>
    <View style={[styles.container, { backgroundColor: c.bg }]}>
      <StatusBar style={isDark ? 'light' : 'dark'} />

      <MapaLeaflet
        ref={mapaRef}
        centroInicial={CAMPUS_MAUA}
        estacionamentos={estacionamentos}
        selecionadoId={selecionadoId}
        usuario={usuario}
        topoControles={insets.top + 70}
        onSelecionar={selecionar}
        onTocarMapa={voltarParaLista}
      />

      <SearchBar onBuscar={buscar} onAbrirAjustes={() => setAjustesAbertos(true)} />

      <Sheet
        ref={gavetaRef}
        snapPoints={snapPoints}
        accessory={
          <View style={styles.fabs}>
            <Pressable
              onPress={() => {
                toque();
                setCarroAberto(true);
              }}
              style={[styles.fab, styles.fabCarro, { backgroundColor: c.surface, borderColor: c.line }]}
              accessibilityRole="button"
              accessibilityLabel="Abrir modo carro"
            >
              <Ionicons name="car-sport" size={20} color={c.sign} />
              <Text style={[styles.fabTxt, { color: c.text }]}>Modo carro</Text>
            </Pressable>
            <Pressable
              onPress={centralizarUsuario}
              style={[styles.fab, { backgroundColor: c.surface, borderColor: c.line }]}
              accessibilityRole="button"
              accessibilityLabel="Centralizar na minha localização"
            >
              <Ionicons name={usuario ? 'locate' : 'locate-outline'} size={20} color={usuario ? c.user : c.text} />
            </Pressable>
          </View>
        }
      >
        {lot ? (
          <DetalheEstacionamento
            lot={lot}
            dados={dadosPorLot[lot.id]}
            agora={agora}
            vigiando={avisos.includes(lot.id)}
            onFechar={voltarParaLista}
            onVerPlanta={() => {
              toque();
              setPlantaAberta(true);
            }}
            onRota={() => abrirRota(lot).catch(() => mostrarToast({ titulo: 'Não foi possível abrir o app de mapas', tone: 'alerta' }))}
            onVigiar={() => alternarAviso(lot.id)}
          />
        ) : (
          <ListaProximos estacionamentos={estacionamentos} onSelecionar={selecionar} />
        )}
      </Sheet>

      <PlantaModal
        visivel={plantaAberta}
        onFechar={() => setPlantaAberta(false)}
        lot={lotBlocoG}
        dados={dadosG}
        agora={agora}
        vigiando={avisos.includes('bloco-g')}
        onVigiar={() => alternarAviso('bloco-g')}
      />

      <ModoCarro
        visivel={carroAberto}
        onFechar={() => setCarroAberto(false)}
        lot={lotBlocoG}
        dados={dadosG}
        agora={agora}
        vigiando={avisos.includes('bloco-g')}
        onVigiar={() => alternarAviso('bloco-g')}
        onRota={() => abrirRota(lotBlocoG).catch(() => {})}
      />

      <AjustesModal
        visivel={ajustesAbertos}
        onFechar={() => setAjustesAbertos(false)}
        alertasGerais={alertasGerais}
        setAlertasGerais={setAlertasGerais}
        avisos={avisos}
        onRemoverAviso={(id) => setAvisos((a) => a.filter((x) => x !== id))}
        estacionamentos={ESTACIONAMENTOS}
        onAbrirLogin={() => {
          setAjustesAbertos(false);
          setTimeout(() => setLoginAberto(true), 350);
        }}
      />

      <Modal visible={loginAberto} animationType="slide" onRequestClose={() => setLoginAberto(false)}>
        <LoginScreen
          onCancelar={() => setLoginAberto(false)}
          onConcluir={() => {
            setLoginAberto(false);
            setTimeout(() => setAjustesAbertos(true), 350);
          }}
        />
      </Modal>
    </View>
    </ConexaoContext.Provider>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  fabs: { flexDirection: 'row', gap: 10 },
  fabCarro: { width: 'auto', flexDirection: 'row', gap: 8, paddingHorizontal: 14 },
  fabTxt: { fontSize: 14, fontWeight: '600' },
  fab: {
    width: 46,
    height: 46,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.25,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 6,
  },
});

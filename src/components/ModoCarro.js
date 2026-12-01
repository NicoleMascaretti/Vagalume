import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Modal, Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ThemeProvider, useTheme } from '../theme';
import MapaLeaflet from './MapaLeaflet';
import LiveBadge from './LiveBadge';
import { formatarHa, statusOcupacao } from '../utils/format';
import { rotuloVaga } from '../data/estacionamentos';
import { toque, sucesso } from '../utils/haptics';

const RAIL = 84;

const pad2 = (n) => String(n).padStart(2, '0');
const horaDe = (ms) => {
  const d = new Date(ms);
  return `${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
};

function RailBtn({ icone, ativo, onPress, label, badge }) {
  const { c } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [
        styles.railBtn,
        { backgroundColor: ativo ? c.surface2 : 'transparent', opacity: pressed ? 0.7 : 1 },
      ]}
    >
      <Ionicons name={icone} size={28} color={ativo ? c.sign : c.muted} />
      {badge ? <View style={[styles.railBadge, { backgroundColor: c.glow }]} /> : null}
    </Pressable>
  );
}

function BotaoCarro({ icone, texto, onPress, primario, ativo }) {
  const { c, font } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={texto}
      style={({ pressed }) => [
        styles.btn,
        {
          backgroundColor: primario ? c.sign : ativo ? c.glowSoft : c.surface2,
          borderColor: primario ? c.sign : ativo ? c.glow : c.line,
          opacity: pressed ? 0.8 : 1,
        },
      ]}
    >
      <Ionicons name={icone} size={22} color={primario ? c.signInk : ativo ? c.glowText : c.text} />
      <Text numberOfLines={1} adjustsFontSizeToFit style={[styles.btnTxt, font(700), { color: primario ? c.signInk : ativo ? c.glowText : c.text }]}>
        {texto}
      </Text>
    </Pressable>
  );
}

function AbaMapa({ lot, dados, agora, vigiando, onVigiar, onRota, larguraTela }) {
  const { c, font } = useTheme();
  const mapaRef = useRef(null);
  const lista = useMemo(() => [lot], [lot]);
  const larguraCard = Math.min(360, (larguraTela - RAIL) * 0.46);
  const s = statusOcupacao(dados.livres, dados.total);
  const corNum = s === 'lotado' ? c.muted : s === 'quase' ? c.sign : c.glowText;

  return (
    <View style={{ flex: 1 }}>
      <View style={StyleSheet.absoluteFill} pointerEvents="none">
        <MapaLeaflet
          ref={mapaRef}
          centroInicial={lot}
          estacionamentos={lista}
          selecionadoId={lot.id}
          usuario={null}
          topoControles={8}
          onPronto={() => mapaRef.current?.focar(lot.latitude, lot.longitude, 17, 0, -(larguraCard / 2 + 10))}
        />
      </View>

      <View style={[styles.card, { width: larguraCard, backgroundColor: c.surface, borderColor: c.line }]}>
        <View style={styles.rowBetween}>
          <Text style={[styles.cardTitulo, font(700), { color: c.text }]} numberOfLines={1}>{lot.curto}</Text>
          <LiveBadge texto={formatarHa(dados.atualizadoEm, agora)} />
        </View>

        <View style={styles.numRow}>
          <Text style={[styles.bigNum, font(800), { color: corNum }]}>{dados.livres}</Text>
          <Text style={[styles.numSub, { color: c.muted }]}>{s === 'lotado' ? 'lotado' : `livres de ${dados.total}`}</Text>
        </View>

        <View style={[styles.bar, { backgroundColor: c.surface2 }]}>
          <View style={{ width: `${(dados.livres / dados.total) * 100}%`, height: '100%', borderRadius: 4, backgroundColor: s === 'quase' ? c.sign : c.glow }} />
        </View>

        <View style={styles.melhor}>
          <Ionicons name={dados.sugestao ? 'arrow-forward-circle' : 'time-outline'} size={22} color={dados.sugestao ? c.glowText : c.muted} />
          <Text style={[styles.melhorTxt, { color: c.text }]} numberOfLines={1}>
            {dados.sugestao ? (
              <>
                Vá para <Text style={[font(800), { color: c.glowText }]}>{rotuloVaga(dados.sugestao.id)}</Text> · zona {dados.sugestao.zona}
              </>
            ) : (
              'Sem vagas agora'
            )}
          </Text>
        </View>

        <View style={styles.btnRow}>
          <BotaoCarro primario icone="navigate" texto="Navegar" onPress={onRota} />
          <BotaoCarro icone={vigiando ? 'notifications' : 'notifications-outline'} texto={vigiando ? 'Aviso ativo' : 'Avisar'} ativo={vigiando} onPress={onVigiar} />
        </View>
      </View>
    </View>
  );
}

function AbaVagas({ dados }) {
  const { c, font } = useTheme();
  return (
    <View style={styles.zonasWrap}>
      {dados.porZona.map((z) => (
        <View key={z.zona} style={[styles.zonaCol, { backgroundColor: c.surface, borderColor: c.line }]}>
          <View style={styles.rowBetween}>
            <Text style={[styles.zonaNome, font(700), { color: c.muted }]}>ZONA {z.zona}</Text>
            <Text style={[styles.zonaNum, font(800), { color: z.livres ? c.glowText : c.muted }]}>{z.livres}</Text>
          </View>
          <View style={styles.zonaVagas}>
            {dados.vagas
              .filter((v) => v.zona === z.zona)
              .map((v) => {
                const livre = v.status === 'livre';
                const sug = dados.sugestao && dados.sugestao.id === v.id;
                return (
                  <View
                    key={v.id}
                    accessibilityLabel={`Vaga ${v.id}, ${livre ? 'livre' : 'ocupada'}`}
                    style={[
                      styles.vagaCarro,
                      {
                        borderColor: sug ? c.sign : livre ? c.glow : c.line,
                        borderWidth: sug ? 2.5 : 1.5,
                        backgroundColor: livre ? c.glowSoft : 'transparent',
                      },
                    ]}
                  >
                    <Text style={[styles.vagaTxt, font(700), { color: livre ? c.text : c.muted }]}>{rotuloVaga(v.id)}</Text>
                    {livre ? (
                      <View style={[styles.dot, { backgroundColor: c.glow, shadowColor: c.glow }]} />
                    ) : (
                      <Ionicons name="car-sport" size={18} color={c.muted} style={{ opacity: 0.5 }} />
                    )}
                  </View>
                );
              })}
          </View>
        </View>
      ))}
    </View>
  );
}

function TelaCarro({ onFechar, lot, dados, agora, vigiando, onVigiar, onRota }) {
  const { c, font } = useTheme();
  const { width: W, height: H } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const [aba, setAba] = useState('mapa');
  const [banner, setBanner] = useState(null);
  const bannerAnim = useRef(new Animated.Value(0)).current;
  const anterior = useRef(dados.vagas);

  useEffect(() => {
    const antes = anterior.current;
    anterior.current = dados.vagas;
    const liberou = dados.vagas.find((v, i) => v.status === 'livre' && antes[i] && antes[i].status === 'ocupada');
    if (!liberou) return;
    sucesso();
    setBanner({ titulo: `${rotuloVaga(liberou.id)} liberou`, sub: `Zona ${liberou.zona} · ${dados.livres} livres no ${lot.curto}` });
    bannerAnim.setValue(0);
    Animated.spring(bannerAnim, { toValue: 1, useNativeDriver: true, damping: 18 }).start();
    const t = setTimeout(() => setBanner(null), 4000);
    return () => clearTimeout(t);
  }, [dados.vagas]);

  const largura = H;
  const altura = W;

  return (
    <View style={[StyleSheet.absoluteFill, { backgroundColor: '#000' }]}>
      <StatusBar hidden />
      <View
        style={{
          position: 'absolute',
          width: largura,
          height: altura,
          left: (W - largura) / 2,
          top: (H - altura) / 2,
          transform: [{ rotate: '90deg' }],
          flexDirection: 'row',
          backgroundColor: c.bg,
          paddingLeft: insets.top,
          paddingRight: Math.max(insets.bottom, 8),
        }}
      >
        {}
        <View style={[styles.rail, { borderRightColor: c.line }]}>
          <Text style={[styles.hora, font(700), { color: c.text }]}>{horaDe(agora)}</Text>
          <View style={{ gap: 10 }}>
            <RailBtn icone="map" label="Mapa" ativo={aba === 'mapa'} onPress={() => { toque(); setAba('mapa'); }} />
            <RailBtn icone="grid" label="Vagas por zona" ativo={aba === 'vagas'} onPress={() => { toque(); setAba('vagas'); }} />
            <RailBtn icone="notifications" label="Aviso de vaga" ativo={vigiando} badge={vigiando} onPress={onVigiar} />
          </View>
          <RailBtn icone="exit-outline" label="Sair do modo carro" onPress={onFechar} />
        </View>

        {}
        <View style={{ flex: 1 }}>
          {aba === 'mapa' ? (
            <AbaMapa lot={lot} dados={dados} agora={agora} vigiando={vigiando} onVigiar={onVigiar} onRota={onRota} larguraTela={largura - insets.top} />
          ) : (
            <AbaVagas dados={dados} />
          )}

          {banner ? (
            <Animated.View
              pointerEvents="none"
              style={[
                styles.banner,
                {
                  backgroundColor: c.surface2,
                  borderColor: c.glow,
                  opacity: bannerAnim,
                  transform: [{ translateY: bannerAnim.interpolate({ inputRange: [0, 1], outputRange: [-20, 0] }) }],
                },
              ]}
            >
              <Ionicons name="radio-button-on" size={22} color={c.glow} />
              <View>
                <Text style={[font(700), { color: c.text, fontSize: 17 }]}>{banner.titulo}</Text>
                <Text style={{ color: c.muted, fontSize: 13.5 }}>{banner.sub}</Text>
              </View>
            </Animated.View>
          ) : null}
        </View>

        <View style={[styles.selo, { backgroundColor: c.surface2, right: Math.max(insets.bottom, 8) + 12 }]} pointerEvents="none">
          <Text style={{ color: c.muted, fontSize: 10, letterSpacing: 1, fontWeight: '700' }}>EMULAÇÃO · TELA DO CARRO</Text>
        </View>
      </View>
    </View>
  );
}

export default function ModoCarro({ visivel, ...props }) {
  const { fontsOk } = useTheme();
  return (
    <Modal visible={visivel} animationType="fade" onRequestClose={props.onFechar} statusBarTranslucent supportedOrientations={['portrait']}>
      {}
      <ThemeProvider fontsOk={fontsOk} forcar="escuro">
        <TelaCarro {...props} />
      </ThemeProvider>
    </Modal>
  );
}

const styles = StyleSheet.create({
  rail: { width: RAIL, alignItems: 'center', justifyContent: 'space-between', paddingVertical: 14, borderRightWidth: 1 },
  hora: { fontSize: 17, fontVariant: ['tabular-nums'] },
  railBtn: { width: 58, height: 58, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  railBadge: { position: 'absolute', top: 10, right: 10, width: 9, height: 9, borderRadius: 5 },
  card: { position: 'absolute', left: 14, top: 14, bottom: 14, borderRadius: 20, borderWidth: 1, padding: 18, justifyContent: 'space-between' },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  cardTitulo: { fontSize: 22, flexShrink: 1 },
  numRow: { flexDirection: 'row', alignItems: 'flex-end', gap: 10 },
  bigNum: { fontSize: 64, lineHeight: 68, fontVariant: ['tabular-nums'] },
  numSub: { fontSize: 17, marginBottom: 10 },
  bar: { height: 10, borderRadius: 5, overflow: 'hidden' },
  melhor: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  melhorTxt: { fontSize: 17, flex: 1 },
  btnRow: { flexDirection: 'row', gap: 10 },
  btn: { flex: 1, height: 56, borderRadius: 14, borderWidth: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingHorizontal: 10 },
  btnTxt: { fontSize: 17 },
  zonasWrap: { flex: 1, flexDirection: 'row', gap: 10, padding: 14 },
  zonaCol: { flex: 1, borderRadius: 18, borderWidth: 1, padding: 12, gap: 8 },
  zonaNome: { fontSize: 13, letterSpacing: 1.2 },
  zonaNum: { fontSize: 26, fontVariant: ['tabular-nums'] },
  zonaVagas: { flex: 1, gap: 6 },
  vagaCarro: { flex: 1, borderRadius: 10, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 12 },
  vagaTxt: { fontSize: 15, fontVariant: ['tabular-nums'] },
  dot: { width: 12, height: 12, borderRadius: 6, shadowOpacity: 1, shadowRadius: 6, shadowOffset: { width: 0, height: 0 }, elevation: 4 },
  banner: { position: 'absolute', top: 14, alignSelf: 'center', flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, paddingHorizontal: 18, borderRadius: 16, borderWidth: 1.5 },
  selo: { position: 'absolute', bottom: 10, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
});

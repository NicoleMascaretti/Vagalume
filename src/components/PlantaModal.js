import React, { useEffect, useRef, useState } from 'react';
import { Animated, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { useTheme } from '../theme';
import LiveBadge from './LiveBadge';
import { ToastHost } from './Toast';
import { formatarHa } from '../utils/format';
import { rotuloVaga, PLANTA } from '../data/estacionamentos';
import { toque } from '../utils/haptics';

function Vaga({ vaga, lado, selecionada, onPress }) {
  const { c, radius } = useTheme();
  const livre = vaga.status === 'livre';
  const flash = useRef(new Animated.Value(0)).current;
  const primeiro = useRef(true);

  useEffect(() => {
    if (primeiro.current) {
      primeiro.current = false;
      return;
    }
    flash.setValue(1);
    Animated.timing(flash, { toValue: 0, duration: 900, useNativeDriver: true }).start();
  }, [vaga.status]);

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`Vaga ${vaga.id}, zona ${vaga.zona}, ${livre ? 'livre' : 'ocupada'}`}
      accessibilityState={{ selected: selecionada }}
      style={[
        styles.vaga,
        lado === 'esq' ? styles.vagaEsq : styles.vagaDir,
        {
          borderRadius: radius.sm,
          borderColor: selecionada ? c.sign : livre ? c.glow : c.line,
          borderWidth: selecionada ? 2.5 : 1.5,
          backgroundColor: livre ? c.glowSoft : 'transparent',
        },
      ]}
    >
      <Animated.View
        pointerEvents="none"
        style={[StyleSheet.absoluteFill, { backgroundColor: livre ? c.glow : c.muted, opacity: Animated.multiply(flash, 0.35), borderRadius: radius.sm }]}
      />
      <Text style={[styles.vagaNum, { color: livre ? c.text : c.muted }]}>{rotuloVaga(vaga.id)}</Text>
      {livre ? (
        <View style={[styles.dot, { backgroundColor: c.glow, shadowColor: c.glow }]} />
      ) : (
        <Ionicons name="car-sport" size={16} color={c.muted} style={[{ opacity: 0.55 }, lado === 'esq' ? null : { transform: [{ scaleX: -1 }] }]} />
      )}
    </Pressable>
  );
}

function Coluna({ ids, vagas, lado, selecionadaId, onSelecionar }) {
  const { c } = useTheme();
  const blocos = [];
  ids.forEach((id) => {
    const v = vagas.find((x) => x.id === id);
    if (!v) return;
    const ultimo = blocos[blocos.length - 1];
    if (ultimo && ultimo.zona === v.zona) ultimo.vagas.push(v);
    else blocos.push({ zona: v.zona, vagas: [v] });
  });
  return (
    <View style={styles.coluna}>
      {blocos.map((b, zi) => (
        <View key={b.zona} style={[styles.zonaBloco, zi > 0 && { marginTop: 10 }]}>
          <Text style={[styles.zonaLabel, { color: c.muted }]}>ZONA {b.zona}</Text>
          {b.vagas.map((v) => (
            <Vaga key={v.id} vaga={v} lado={lado} selecionada={v.id === selecionadaId} onPress={() => onSelecionar(v.id)} />
          ))}
        </View>
      ))}
    </View>
  );
}

export default function PlantaModal({ visivel, onFechar, lot, dados, agora, vigiando, onVigiar }) {
  const { c, font, radius, isDark } = useTheme();
  const insets = useSafeAreaInsets();
  const [selId, setSelId] = useState(null);

  useEffect(() => {
    if (visivel) setSelId(dados.sugestao ? dados.sugestao.id : null);
  }, [visivel]);

  const sel = dados.vagas.find((v) => v.id === selId) || null;
  const ehSugestao = sel && dados.sugestao && sel.id === dados.sugestao.id;

  const selecionar = (id) => {
    toque();
    setSelId(id);
  };

  return (
    <Modal visible={visivel} animationType="slide" onRequestClose={onFechar} statusBarTranslucent>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <View style={[styles.tela, { backgroundColor: c.bg, paddingTop: insets.top + 8, paddingBottom: insets.bottom + 12 }]}>
        {}
        <View style={styles.header}>
          <Pressable
            onPress={onFechar}
            hitSlop={10}
            style={[styles.iconBtn, { backgroundColor: c.surface2, borderRadius: radius.md }]}
            accessibilityRole="button"
            accessibilityLabel="Voltar ao mapa"
          >
            <Ionicons name="chevron-back" size={20} color={c.text} />
          </Pressable>
          <View style={{ flex: 1 }}>
            <Text style={[styles.titulo, font(700), { color: c.text }]}>{lot.curto} · planta</Text>
            <Text style={{ color: c.muted, fontSize: 12.5 }}>
              {dados.livres} de {dados.total} livres · atualizado {formatarHa(dados.atualizadoEm, agora)}
            </Text>
          </View>
          <LiveBadge />
        </View>

        {}
        <View style={styles.legenda}>
          <View style={styles.legItem}>
            <View style={[styles.legBox, { backgroundColor: c.glowSoft, borderColor: c.glow }]} />
            <Text style={[styles.legTxt, { color: c.muted }]}>Livre</Text>
          </View>
          <View style={styles.legItem}>
            <Ionicons name="car-sport" size={13} color={c.muted} style={{ opacity: 0.55 }} />
            <Text style={[styles.legTxt, { color: c.muted }]}>Ocupada</Text>
          </View>
          <View style={styles.legItem}>
            <View style={[styles.legBox, { borderColor: c.sign, borderWidth: 2 }]} />
            <Text style={[styles.legTxt, { color: c.muted }]}>Selecionada</Text>
          </View>
        </View>

        {}
        <View style={[styles.asfalto, { backgroundColor: c.asphalt, borderColor: c.line, borderRadius: radius.lg }]}>
          <Coluna ids={PLANTA.esquerda} vagas={dados.vagas} lado="esq" selecionadaId={selId} onSelecionar={selecionar} />
          <View style={styles.rua}>
            <Text style={[styles.ruaTxt, { color: c.muted }]}>RETORNO</Text>
            <View style={[styles.faixa, { borderColor: c.sign }]} />
            <Ionicons name="arrow-up" size={14} color={c.glowText} />
            <Text style={[styles.ruaTxt, { color: c.glowText }]}>ENTRADA</Text>
          </View>
          <Coluna ids={PLANTA.direita} vagas={dados.vagas} lado="dir" selecionadaId={selId} onSelecionar={selecionar} />
        </View>

        {}
        <View style={[styles.card, { backgroundColor: c.surface, borderColor: c.line, borderRadius: radius.lg }]}>
          {sel ? (
            <>
              <View style={[styles.cardIcon, { backgroundColor: sel.status === 'livre' ? c.glowSoft : c.surface2, borderRadius: radius.md }]}>
                <Text style={[font(800), { color: sel.status === 'livre' ? c.glowText : c.muted, fontSize: 15 }]}>{rotuloVaga(sel.id)}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[font(600), { color: c.text, fontSize: 15 }]}>
                  {sel.status === 'livre' ? 'Livre' : 'Ocupada'} · Zona {sel.zona}
                </Text>
                <Text style={{ color: c.muted, fontSize: 12.5, marginTop: 2 }}>
                  {ehSugestao
                    ? 'Sugestão: a vaga livre mais perto da entrada'
                    : sel.status === 'livre'
                    ? 'Toque em outra vaga para comparar'
                    : 'Escolha uma vaga acesa em verde'}
                </Text>
              </View>
            </>
          ) : (
            <>
              <View style={[styles.cardIcon, { backgroundColor: c.surface2, borderRadius: radius.md }]}>
                <Ionicons name="close-circle-outline" size={20} color={c.muted} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[font(600), { color: c.text, fontSize: 15 }]}>Estacionamento lotado</Text>
                <Text style={{ color: c.muted, fontSize: 12.5, marginTop: 2 }}>Avisamos quando uma vaga liberar</Text>
              </View>
            </>
          )}
          <Pressable
            onPress={onVigiar}
            hitSlop={8}
            style={[styles.sino, { backgroundColor: vigiando ? c.glowSoft : c.surface2, borderColor: vigiando ? c.glow : c.line }]}
            accessibilityRole="button"
            accessibilityLabel={vigiando ? 'Desativar aviso de vaga' : 'Avisar quando uma vaga liberar'}
            accessibilityState={{ selected: vigiando }}
          >
            <Ionicons name={vigiando ? 'notifications' : 'notifications-outline'} size={19} color={vigiando ? c.glowText : c.text} />
          </Pressable>
        </View>
      </View>
      <ToastHost offset={70} />
    </Modal>
  );
}

const styles = StyleSheet.create({
  tela: { flex: 1, paddingHorizontal: 16, gap: 12 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  iconBtn: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  titulo: { fontSize: 18 },
  legenda: { flexDirection: 'row', gap: 16, paddingHorizontal: 2 },
  legItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  legBox: { width: 12, height: 12, borderRadius: 3, borderWidth: 1.5 },
  legTxt: { fontSize: 12 },
  asfalto: { flex: 1, flexDirection: 'row', borderWidth: 1, padding: 10, gap: 6 },
  coluna: { flex: 1 },
  zonaBloco: { flex: 1, gap: 4 },
  zonaLabel: { fontSize: 10, fontWeight: '700', letterSpacing: 1.2, textAlign: 'center', marginBottom: 2 },
  vaga: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 10, overflow: 'hidden', minHeight: 28 },
  vagaEsq: {},
  vagaDir: { flexDirection: 'row-reverse' },
  vagaNum: { fontSize: 13, fontWeight: '600', fontVariant: ['tabular-nums'] },
  dot: { width: 9, height: 9, borderRadius: 5, shadowOpacity: 1, shadowRadius: 6, shadowOffset: { width: 0, height: 0 }, elevation: 4 },
  rua: { width: 44, alignItems: 'center', justifyContent: 'space-between', paddingVertical: 8 },
  ruaTxt: { fontSize: 9, fontWeight: '700', letterSpacing: 1.4, width: 70, textAlign: 'center', transform: [{ rotate: '-90deg' }], marginVertical: 26 },
  faixa: { flex: 1, width: 0, borderLeftWidth: 2, borderStyle: 'dashed', opacity: 0.55 },
  card: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderWidth: 1 },
  cardIcon: { width: 52, height: 44, alignItems: 'center', justifyContent: 'center' },
  sino: { width: 44, height: 44, borderRadius: 22, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
});

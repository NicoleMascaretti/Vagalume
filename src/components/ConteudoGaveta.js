import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme';
import LiveBadge from './LiveBadge';
import { formatarDistancia, formatarHa, minutosAPe, statusOcupacao } from '../utils/format';
import { rotuloVaga } from '../data/estacionamentos';

function textoStatus(livres, total) {
  const s = statusOcupacao(livres, total);
  if (s === 'lotado') return 'Lotado';
  if (s === 'quase') return `Quase lotado · ${livres} ${livres === 1 ? 'vaga' : 'vagas'}`;
  return `${livres} vagas livres`;
}

function Distancia({ metros, style }) {
  const { c } = useTheme();
  if (metros == null) return null;
  return (
    <Text style={[{ color: c.muted, fontSize: 12.5 }, style]}>
      {formatarDistancia(metros)} · {minutosAPe(metros)} min a pé
    </Text>
  );
}

export function ListaProximos({ estacionamentos, onSelecionar }) {
  const { c, font, radius } = useTheme();
  return (
    <View style={styles.pad}>
      <View style={styles.headerRow}>
        <Text style={[styles.h2, font(700), { color: c.text }]}>Perto de você</Text>
        <LiveBadge />
      </View>
      {estacionamentos.map((e) => {
        const s = statusOcupacao(e.livres, e.total);
        const cor = s === 'lotado' ? c.muted : s === 'quase' ? c.sign : c.glowText;
        return (
          <Pressable
            key={e.id}
            onPress={() => onSelecionar(e.id)}
            style={({ pressed }) => [styles.item, { opacity: pressed ? 0.7 : 1 }]}
            accessibilityRole="button"
            accessibilityLabel={`${e.nome}, ${textoStatus(e.livres, e.total)}`}
          >
            <View style={[styles.badge, { backgroundColor: s === 'lotado' ? c.surface2 : c.glowSoft, borderRadius: radius.md }]}>
              <Text style={[styles.badgeNum, font(800), { color: cor }]}>{e.livres}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.itemTitle, font(600), { color: c.text }]}>{e.nome}</Text>
              <Text style={{ color: s === 'ok' ? c.muted : cor, fontSize: 12.5 }}>
                {textoStatus(e.livres, e.total)}
                {e.distancia != null ? `  ·  ${formatarDistancia(e.distancia)}` : ''}
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={c.muted} />
          </Pressable>
        );
      })}
    </View>
  );
}

function Botao({ icone, texto, onPress, tipo = 'secundario', ativo, acessivel }) {
  const { c, font, radius } = useTheme();
  const primario = tipo === 'primario';
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={acessivel || texto}
      accessibilityState={ativo != null ? { selected: ativo } : undefined}
      style={({ pressed }) => [
        styles.btn,
        {
          borderRadius: radius.md,
          backgroundColor: primario ? c.sign : ativo ? c.glowSoft : c.surface2,
          borderColor: primario ? c.sign : ativo ? c.glow : c.line,
          opacity: pressed ? 0.8 : 1,
          flex: primario ? undefined : 1,
        },
      ]}
    >
      {icone ? <Ionicons name={icone} size={17} color={primario ? c.signInk : ativo ? c.glowText : c.text} /> : null}
      <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8} style={[styles.btnText, font(600), { color: primario ? c.signInk : ativo ? c.glowText : c.text }]}>{texto}</Text>
    </Pressable>
  );
}

export function DetalheEstacionamento({ lot, dados, agora, vigiando, onFechar, onVerPlanta, onRota, onVigiar }) {
  const { c, font, radius } = useTheme();
  const pct = dados.total ? dados.livres / dados.total : 0;
  const s = statusOcupacao(dados.livres, dados.total);
  const corNumero = s === 'lotado' ? c.muted : s === 'quase' ? c.sign : c.glowText;

  return (
    <View style={[styles.pad, { gap: 14 }]}>
      <View style={styles.headerRow}>
        <View style={{ flex: 1 }}>
          <Text style={[styles.h2, font(700), { color: c.text }]} numberOfLines={1}>{lot.nome}</Text>
          <Text style={{ color: c.muted, fontSize: 12.5, marginTop: 2 }} numberOfLines={1}>{lot.endereco}</Text>
        </View>
        <Pressable
          onPress={onFechar}
          hitSlop={10}
          style={[styles.iconBtn, { backgroundColor: c.surface2 }]}
          accessibilityRole="button"
          accessibilityLabel="Voltar para a lista"
        >
          <Ionicons name="close" size={18} color={c.text} />
        </Pressable>
      </View>

      <View style={styles.numRow}>
        <Text style={[styles.bigNum, font(800), { color: corNumero }]}>{dados.livres}</Text>
        <Text style={{ color: c.muted, fontSize: 14, marginBottom: 4 }}>
          {s === 'lotado' ? 'vagas livres · lotado' : `de ${dados.total} vagas livres`}
        </Text>
        <LiveBadge texto={formatarHa(dados.atualizadoEm, agora)} style={{ marginLeft: 'auto', marginBottom: 6 }} />
      </View>

      <View style={[styles.bar, { backgroundColor: c.surface2 }]}>
        <View style={{ width: `${pct * 100}%`, height: '100%', backgroundColor: s === 'quase' ? c.sign : c.glow, borderRadius: 4 }} />
      </View>

      <View style={styles.zonas}>
        {dados.porZona.map((z) => (
          <View
            key={z.zona}
            style={[styles.zona, { backgroundColor: c.surface2, borderColor: c.line, borderRadius: radius.md }]}
            accessibilityLabel={`Zona ${z.zona}: ${z.livres} de ${z.total} livres`}
          >
            <Text style={[styles.zonaNum, font(700), { color: z.livres ? c.text : c.muted }]}>{z.livres}</Text>
            <Text style={{ color: c.muted, fontSize: 11.5 }}>Zona {z.zona}</Text>
          </View>
        ))}
      </View>

      <View style={styles.infoRow}>
        <Ionicons name={dados.sugestao ? 'sparkles' : 'time-outline'} size={15} color={dados.sugestao ? c.glowText : c.muted} />
        <Text style={{ color: c.muted, fontSize: 13, flex: 1 }}>
          {dados.sugestao ? (
            <>
              Melhor vaga agora: <Text style={{ color: c.text, fontWeight: '600' }}>{rotuloVaga(dados.sugestao.id)}</Text>
              {`, zona ${dados.sugestao.zona}, perto da entrada`}
            </>
          ) : (
            'Nenhuma vaga livre. Ative o aviso para saber quando liberar.'
          )}
        </Text>
      </View>
      {lot.distancia != null && <Distancia metros={lot.distancia} style={{ marginTop: -8, marginLeft: 23 }} />}

      <Botao tipo="primario" icone="grid-outline" texto="Ver planta das vagas" onPress={onVerPlanta} />
      <View style={styles.dupla}>
        <Botao icone="navigate-outline" texto="Rota" onPress={onRota} acessivel="Abrir rota no app de mapas" />
        <Botao
          icone={vigiando ? 'notifications' : 'notifications-outline'}
          texto={vigiando ? 'Aviso ativo' : 'Avisar quando liberar'}
          ativo={vigiando}
          onPress={onVigiar}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  pad: { paddingHorizontal: 20, paddingTop: 4 },
  headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  h2: { fontSize: 18 },
  item: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 14 },
  badge: { width: 46, height: 46, alignItems: 'center', justifyContent: 'center' },
  badgeNum: { fontSize: 19, fontVariant: ['tabular-nums'] },
  itemTitle: { fontSize: 15, marginBottom: 2 },
  iconBtn: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
  numRow: { flexDirection: 'row', alignItems: 'flex-end', gap: 8 },
  bigNum: { fontSize: 44, lineHeight: 48, fontVariant: ['tabular-nums'] },
  bar: { height: 8, borderRadius: 4, overflow: 'hidden' },
  zonas: { flexDirection: 'row', gap: 8 },
  zona: { flex: 1, alignItems: 'center', paddingVertical: 9, borderWidth: 1 },
  zonaNum: { fontSize: 18, fontVariant: ['tabular-nums'] },
  infoRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  btn: { height: 50, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, borderWidth: 1, paddingHorizontal: 12 },
  btnText: { fontSize: 14.5 },
  dupla: { flexDirection: 'row', gap: 10, marginTop: -4 },
});

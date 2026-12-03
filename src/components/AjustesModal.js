import React from 'react';
import { Modal, Platform, Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../theme';
import { useAuth } from '../contexts/AuthContext';
import { ROTULO_PERFIL } from '../services/auth';
import GerenciarUsuarios from './GerenciarUsuarios';

const MODOS = [
  { id: 'sistema', label: 'Sistema', icone: 'phone-portrait-outline' },
  { id: 'claro', label: 'Claro', icone: 'sunny-outline' },
  { id: 'escuro', label: 'Escuro', icone: 'moon-outline' },
];

function Secao({ titulo, children }) {
  const { c } = useTheme();
  return (
    <View style={{ gap: 8 }}>
      <Text style={[styles.secao, { color: c.muted }]}>{titulo}</Text>
      {children}
    </View>
  );
}

export default function AjustesModal({ visivel, onFechar, onAbrirLogin, alertasGerais, setAlertasGerais, avisos, onRemoverAviso, estacionamentos }) {
  const { c, font, radius, mode, setMode } = useTheme();
  const { sessao, ehAdmin, logout } = useAuth();
  const insets = useSafeAreaInsets();
  const ios = Platform.OS === 'ios';

  const perfil = sessao ? sessao.perfil : null;
  const perfilExibido = perfil ? ROTULO_PERFIL[perfil] || 'Motorista' : '—';

  const ICONE_PERFIL = { admin: 'shield-checkmark', operador: 'construct', motorista: 'car-outline' };
  const DESCRICAO_PERFIL = {
    admin: 'Administrador: gerencia os usuários do aplicativo.',
    operador: 'Operador: acesso de manutenção da maquete.',
    motorista: 'Motorista: acesso à consulta de vagas.',
  };

  return (
    <Modal visible={visivel} animationType="slide" presentationStyle={ios ? 'pageSheet' : undefined} onRequestClose={onFechar}>
      <View style={[styles.tela, { backgroundColor: c.bg, paddingTop: ios ? 16 : insets.top + 12 }]}>
        <View style={styles.header}>
          <Text style={[styles.titulo, font(700), { color: c.text }]}>Ajustes</Text>
          <Pressable
            onPress={onFechar}
            hitSlop={10}
            style={[styles.fechar, { backgroundColor: c.surface2 }]}
            accessibilityRole="button"
            accessibilityLabel="Fechar ajustes"
          >
            <Ionicons name="close" size={18} color={c.text} />
          </Pressable>
        </View>

        <ScrollView contentContainerStyle={{ gap: 28, paddingBottom: insets.bottom + 24 }}>
          <Secao titulo="CONTA">
            {sessao ? (
              <View style={[styles.card, { backgroundColor: c.surface, borderColor: c.line, borderRadius: radius.lg }]}>
                <View style={styles.linha}>
                  <View style={[styles.avatar, { backgroundColor: c.glowSoft, borderColor: c.glow }]}>
                    <Ionicons name="person" size={17} color={c.glowText} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.label, { color: c.text }]}>{sessao.email}</Text>
                    <Text style={[styles.desc, { color: c.muted }]}>{perfilExibido}</Text>
                  </View>
                  <Pressable onPress={logout} hitSlop={10} accessibilityRole="button" accessibilityLabel="Sair da conta">
                    <Text style={[{ color: c.alert, fontSize: 13.5 }, font(600)]}>Sair</Text>
                  </Pressable>
                </View>

                <View style={styles.linha}>
                  <Ionicons
                    name={ICONE_PERFIL[perfil] || 'car-outline'}
                    size={17}
                    color={perfil === 'motorista' ? c.muted : c.glowText}
                  />
                  <Text style={[styles.desc, { color: c.muted, flex: 1, marginTop: 0 }]}>
                    {DESCRICAO_PERFIL[perfil] || DESCRICAO_PERFIL.motorista}
                  </Text>
                </View>
              </View>
            ) : (
              <View style={[styles.card, { backgroundColor: c.surface, borderColor: c.line, borderRadius: radius.lg }]}>
                <View style={styles.linha}>
                  <View style={[styles.avatar, { backgroundColor: c.surface2, borderColor: c.line }]}>
                    <Ionicons name="person-outline" size={17} color={c.muted} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.label, { color: c.text }]}>Você não está conectado</Text>
                    <Text style={[styles.desc, { color: c.muted }]}>
                      A consulta de vagas é aberta. Entre para acessar as funções de operação.
                    </Text>
                  </View>
                </View>

                <Pressable
                  onPress={onAbrirLogin}
                  style={[styles.botaoEntrar, { backgroundColor: c.sign, borderRadius: radius.md }]}
                  accessibilityRole="button"
                  accessibilityLabel="Entrar no aplicativo"
                >
                  <Ionicons name="log-in-outline" size={17} color={c.signInk} />
                  <Text style={[{ color: c.signInk, fontSize: 14.5 }, font(700)]}>Entrar</Text>
                </Pressable>
              </View>
            )}
          </Secao>

          {ehAdmin ? (
            <Secao titulo="USUÁRIOS">
              <GerenciarUsuarios />
            </Secao>
          ) : null}

          <Secao titulo="APARÊNCIA">
            <View style={[styles.segmento, { backgroundColor: c.surface2, borderRadius: radius.md }]}>
              {MODOS.map((m) => {
                const ativo = mode === m.id;
                return (
                  <Pressable
                    key={m.id}
                    onPress={() => setMode(m.id)}
                    style={[styles.segItem, { borderRadius: radius.sm, backgroundColor: ativo ? c.surface : 'transparent' }]}
                    accessibilityRole="button"
                    accessibilityState={{ selected: ativo }}
                    accessibilityLabel={`Tema ${m.label}`}
                  >
                    <Ionicons name={m.icone} size={16} color={ativo ? c.text : c.muted} />
                    <Text style={[{ color: ativo ? c.text : c.muted, fontSize: 13.5 }, ativo && font(600)]}>{m.label}</Text>
                  </Pressable>
                );
              })}
            </View>
          </Secao>

          <Secao titulo="NOTIFICAÇÕES">
            <View style={[styles.card, { backgroundColor: c.surface, borderColor: c.line, borderRadius: radius.lg }]}>
              <View style={styles.linha}>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.label, { color: c.text }]}>Alertas de vaga</Text>
                  <Text style={[styles.desc, { color: c.muted }]}>Desligado, nenhum aviso é enviado, mesmo os ativos abaixo.</Text>
                </View>
                <Switch
                  value={alertasGerais}
                  onValueChange={setAlertasGerais}
                  trackColor={{ false: c.line, true: c.sign }}
                  thumbColor="#FFFFFF"
                  ios_backgroundColor={c.line}
                  accessibilityLabel="Alertas de vaga"
                />
              </View>
            </View>

            <View style={[styles.card, { backgroundColor: c.surface, borderColor: c.line, borderRadius: radius.lg, opacity: alertasGerais ? 1 : 0.5 }]}>
              {avisos.length === 0 ? (
                <View style={styles.vazio}>
                  <Ionicons name="notifications-off-outline" size={22} color={c.muted} />
                  <Text style={[styles.desc, { color: c.muted, textAlign: 'center' }]}>
                    Nenhum aviso ativo. No detalhe de um estacionamento, toque em "Avisar quando liberar".
                  </Text>
                </View>
              ) : (
                avisos.map((id) => {
                  const e = estacionamentos.find((x) => x.id === id);
                  if (!e) return null;
                  return (
                    <View key={id} style={styles.linha}>
                      <Ionicons name="notifications" size={18} color={c.glowText} />
                      <View style={{ flex: 1 }}>
                        <Text style={[styles.label, { color: c.text }]}>{e.nome}</Text>
                        <Text style={[styles.desc, { color: c.muted }]}>{e.endereco}</Text>
                      </View>
                      <Pressable onPress={() => onRemoverAviso(id)} hitSlop={10} accessibilityRole="button" accessibilityLabel={`Remover aviso de ${e.nome}`}>
                        <Text style={[{ color: c.alert, fontSize: 13.5 }, font(600)]}>Remover</Text>
                      </Pressable>
                    </View>
                  );
                })
              )}
            </View>
          </Secao>

          <Secao titulo="SOBRE">
            <View style={[styles.card, { backgroundColor: c.surface, borderColor: c.line, borderRadius: radius.lg }]}>
              <Text style={[styles.label, { color: c.text }]}>Vagalume 1.0 · protótipo</Text>
              <Text style={[styles.desc, { color: c.muted }]}>
                As vagas exibidas vêm dos 20 sensores de efeito Hall da maquete, publicados por MQTT pelo Raspberry Pi. O selo "AO VIVO" indica que a conexão está ativa; "SEM SINAL" significa que o último estado conhecido está sendo mostrado.
              </Text>
            </View>
          </Secao>
        </ScrollView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  tela: { flex: 1, paddingHorizontal: 20, gap: 20 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  titulo: { fontSize: 24 },
  fechar: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
  secao: { fontSize: 11.5, fontWeight: '700', letterSpacing: 1.2 },
  segmento: { flexDirection: 'row', padding: 4, gap: 4 },
  segItem: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 10 },
  card: { borderWidth: 1, padding: 16, gap: 14 },
  linha: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  label: { fontSize: 15, fontWeight: '500' },
  desc: { fontSize: 12.5, marginTop: 2, lineHeight: 17 },
  vazio: { alignItems: 'center', gap: 8, paddingVertical: 8 },
  avatar: { width: 36, height: 36, borderRadius: 12, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  botaoEntrar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: 13 },
});

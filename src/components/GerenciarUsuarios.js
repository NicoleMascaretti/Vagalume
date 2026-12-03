import React, { useState } from 'react';
import { ActivityIndicator, Alert, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { useTheme } from '../theme';
import { useAuth } from '../contexts/AuthContext';
import { MAX_USUARIOS, MIN_SENHA, PERFIS, ROTULO_PERFIL } from '../services/auth';

function ChipsPerfil({ valor, onEscolher, desabilitado }) {
  const { c, font, radius } = useTheme();
  return (
    <View style={styles.chips}>
      {PERFIS.map((p) => {
        const ativo = valor === p;
        return (
          <Pressable
            key={p}
            onPress={() => onEscolher(p)}
            disabled={desabilitado}
            style={[
              styles.chip,
              {
                borderRadius: radius.sm,
                borderColor: ativo ? c.glow : c.line,
                backgroundColor: ativo ? c.glowSoft : 'transparent',
                opacity: desabilitado ? 0.5 : 1,
              },
            ]}
            accessibilityRole="button"
            accessibilityState={{ selected: ativo }}
            accessibilityLabel={`Perfil ${ROTULO_PERFIL[p]}`}
          >
            <Text style={[{ fontSize: 12.5, color: ativo ? c.glowText : c.muted }, ativo && font(600)]}>
              {ROTULO_PERFIL[p]}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export default function GerenciarUsuarios() {
  const { c, font, radius } = useTheme();
  const { usuarios, sessao, criar, mudarPerfil, redefinir, remover } = useAuth();

  const [editando, setEditando] = useState(null);
  const [novaSenha, setNovaSenha] = useState('');
  const [criandoAberto, setCriandoAberto] = useState(false);
  const [novo, setNovo] = useState({ email: '', senha: '', perfil: 'motorista' });
  const [erro, setErro] = useState(null);
  const [ocupado, setOcupado] = useState(false);

  const campo = (extra) => [
    styles.campo,
    { backgroundColor: c.surface2, borderColor: c.line, color: c.text, borderRadius: radius.sm },
    extra,
  ];

  async function executar(fn) {
    setOcupado(true);
    setErro(null);
    const r = await fn();
    setOcupado(false);
    if (!r.ok) setErro(r.erro);
    return r;
  }

  async function salvarNovo() {
    const r = await executar(() => criar(novo));
    if (r.ok) {
      setNovo({ email: '', senha: '', perfil: 'motorista' });
      setCriandoAberto(false);
    }
  }

  async function salvarSenha(email) {
    const r = await executar(() => redefinir(email, novaSenha));
    if (r.ok) {
      setNovaSenha('');
      setEditando(null);
    }
  }

  function confirmarExclusao(email) {
    Alert.alert('Excluir usuário', `Remover ${email} em definitivo?`, [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Excluir',
        style: 'destructive',
        onPress: async () => {
          const r = await executar(() => remover(email));
          if (r.ok) setEditando(null);
        },
      },
    ]);
  }

  return (
    <View style={{ gap: 10 }}>
      <View style={[styles.card, { backgroundColor: c.surface, borderColor: c.line, borderRadius: radius.lg }]}>
        {usuarios.map((u, i) => {
          const aberto = editando === u.email;
          const souEu = sessao && sessao.email === u.email;
          return (
            <View key={u.email} style={[styles.bloco, i > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: c.line }]}>
              <Pressable
                onPress={() => {
                  setEditando(aberto ? null : u.email);
                  setNovaSenha('');
                  setErro(null);
                }}
                style={styles.linha}
                accessibilityRole="button"
                accessibilityState={{ expanded: aberto }}
                accessibilityLabel={`Editar ${u.email}`}
              >
                <Ionicons
                  name={u.perfil === 'admin' ? 'shield-checkmark' : u.perfil === 'operador' ? 'construct' : 'car-outline'}
                  size={17}
                  color={u.perfil === 'motorista' ? c.muted : c.glowText}
                />
                <View style={{ flex: 1 }}>
                  <Text style={[styles.email, { color: c.text }]} numberOfLines={1}>
                    {u.email}
                    {souEu ? ' · você' : ''}
                  </Text>
                  <Text style={[styles.desc, { color: c.muted }]}>{ROTULO_PERFIL[u.perfil]}</Text>
                </View>
                <Ionicons name={aberto ? 'chevron-up' : 'chevron-down'} size={16} color={c.muted} />
              </Pressable>

              {aberto ? (
                <View style={styles.editor}>
                  <Text style={[styles.rotulo, { color: c.muted }]}>PERFIL</Text>
                  <ChipsPerfil
                    valor={u.perfil}
                    desabilitado={ocupado}
                    onEscolher={(p) => executar(() => mudarPerfil(u.email, p))}
                  />

                  <Text style={[styles.rotulo, { color: c.muted, marginTop: 6 }]}>NOVA SENHA</Text>
                  <View style={styles.linhaSenha}>
                    <TextInput
                      style={campo({ flex: 1 })}
                      placeholder={`Mínimo ${MIN_SENHA} caracteres`}
                      placeholderTextColor={c.muted}
                      secureTextEntry
                      autoCapitalize="none"
                      value={novaSenha}
                      onChangeText={setNovaSenha}
                      accessibilityLabel={`Nova senha para ${u.email}`}
                    />
                    <Pressable
                      onPress={() => salvarSenha(u.email)}
                      disabled={ocupado || novaSenha.length === 0}
                      style={[
                        styles.botaoPequeno,
                        { backgroundColor: c.sign, borderRadius: radius.sm, opacity: ocupado || novaSenha.length === 0 ? 0.45 : 1 },
                      ]}
                      accessibilityRole="button"
                      accessibilityLabel="Salvar nova senha"
                    >
                      <Text style={[{ color: c.signInk, fontSize: 13 }, font(700)]}>Salvar</Text>
                    </Pressable>
                  </View>

                  {souEu ? (
                    <Text style={[styles.desc, { color: c.muted }]}>Você não pode excluir a própria conta.</Text>
                  ) : (
                    <Pressable
                      onPress={() => confirmarExclusao(u.email)}
                      disabled={ocupado}
                      style={styles.excluir}
                      accessibilityRole="button"
                      accessibilityLabel={`Excluir ${u.email}`}
                    >
                      <Ionicons name="trash-outline" size={15} color={c.alert} />
                      <Text style={[{ color: c.alert, fontSize: 13 }, font(600)]}>Excluir usuário</Text>
                    </Pressable>
                  )}
                </View>
              ) : null}
            </View>
          );
        })}
      </View>

      {criandoAberto ? (
        <View style={[styles.card, { backgroundColor: c.surface, borderColor: c.line, borderRadius: radius.lg }]}>
          <Text style={[styles.rotulo, { color: c.muted }]}>NOVO USUÁRIO</Text>
          <TextInput
            style={campo()}
            placeholder="nome@maua.br"
            placeholderTextColor={c.muted}
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="email-address"
            inputMode="email"
            value={novo.email}
            onChangeText={(t) => setNovo((n) => ({ ...n, email: t }))}
            accessibilityLabel="E-mail do novo usuário"
          />
          <TextInput
            style={campo()}
            placeholder={`Senha (mínimo ${MIN_SENHA} caracteres)`}
            placeholderTextColor={c.muted}
            secureTextEntry
            autoCapitalize="none"
            value={novo.senha}
            onChangeText={(t) => setNovo((n) => ({ ...n, senha: t }))}
            accessibilityLabel="Senha do novo usuário"
          />
          <ChipsPerfil valor={novo.perfil} desabilitado={ocupado} onEscolher={(p) => setNovo((n) => ({ ...n, perfil: p }))} />
          <View style={styles.acoes}>
            <Pressable
              onPress={() => {
                setCriandoAberto(false);
                setErro(null);
              }}
              style={styles.cancelar}
              accessibilityRole="button"
              accessibilityLabel="Cancelar"
            >
              <Text style={[{ color: c.muted, fontSize: 13.5 }, font(600)]}>Cancelar</Text>
            </Pressable>
            <Pressable
              onPress={salvarNovo}
              disabled={ocupado}
              style={[styles.botaoPequeno, { backgroundColor: c.sign, borderRadius: radius.sm, opacity: ocupado ? 0.45 : 1 }]}
              accessibilityRole="button"
              accessibilityLabel="Criar usuário"
            >
              {ocupado ? (
                <ActivityIndicator color={c.signInk} size="small" />
              ) : (
                <Text style={[{ color: c.signInk, fontSize: 13 }, font(700)]}>Criar</Text>
              )}
            </Pressable>
          </View>
        </View>
      ) : (
        <Pressable
          onPress={() => {
            setCriandoAberto(true);
            setErro(null);
          }}
          disabled={usuarios.length >= MAX_USUARIOS}
          style={[
            styles.adicionar,
            { borderColor: c.line, borderRadius: radius.md, opacity: usuarios.length >= MAX_USUARIOS ? 0.5 : 1 },
          ]}
          accessibilityRole="button"
          accessibilityLabel="Adicionar usuário"
        >
          <Ionicons name="person-add-outline" size={16} color={c.text} />
          <Text style={[{ color: c.text, fontSize: 14 }, font(600)]}>
            {usuarios.length >= MAX_USUARIOS ? `Limite de ${MAX_USUARIOS} usuários` : 'Adicionar usuário'}
          </Text>
        </Pressable>
      )}

      {erro ? (
        <View style={styles.erroLinha} accessibilityLiveRegion="polite">
          <Ionicons name="alert-circle" size={15} color={c.alert} />
          <Text style={[styles.erro, { color: c.alert }]}>{erro}</Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderWidth: 1, paddingHorizontal: 16, gap: 0 },
  bloco: { paddingVertical: 12 },
  linha: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  email: { fontSize: 14.5, fontWeight: '500' },
  desc: { fontSize: 12, marginTop: 2, lineHeight: 16 },
  editor: { gap: 8, paddingTop: 14 },
  rotulo: { fontSize: 10.5, fontWeight: '700', letterSpacing: 1 },
  chips: { flexDirection: 'row', gap: 6 },
  chip: { flex: 1, borderWidth: 1, paddingVertical: 8, alignItems: 'center', justifyContent: 'center' },
  campo: { borderWidth: 1, paddingHorizontal: 11, paddingVertical: 10, fontSize: 14 },
  linhaSenha: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  botaoPequeno: { paddingHorizontal: 16, paddingVertical: 11, alignItems: 'center', justifyContent: 'center', minWidth: 76 },
  excluir: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingTop: 6 },
  acoes: { flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: 14 },
  cancelar: { paddingVertical: 11, paddingHorizontal: 6 },
  adicionar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, borderWidth: 1, borderStyle: 'dashed', paddingVertical: 14 },
  erroLinha: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 2 },
  erro: { fontSize: 13, flex: 1 },
});

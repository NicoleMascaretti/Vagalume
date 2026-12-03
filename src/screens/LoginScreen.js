import React, { useRef, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTheme } from '../theme';
import { useAuth } from '../contexts/AuthContext';

export default function LoginScreen({ onConcluir, onCancelar }) {
  const { c, isDark, font, radius } = useTheme();
  const insets = useSafeAreaInsets();
  const { login } = useAuth();
  const campoSenha = useRef(null);

  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [erro, setErro] = useState(null);
  const [enviando, setEnviando] = useState(false);

  const podeEnviar = email.trim().length > 0 && senha.length > 0 && !enviando;

  async function aoEntrar() {
    if (!podeEnviar) return;
    setEnviando(true);
    setErro(null);
    const r = await login(email, senha);
    setEnviando(false);
    if (r.ok) {
      onConcluir && onConcluir();
      return;
    }
    setErro(r.erro);
    setSenha('');
  }

  const estiloCampo = [
    styles.campo,
    {
      backgroundColor: c.surface,
      borderColor: erro ? c.alert : c.line,
      color: c.text,
      borderRadius: radius.md,
    },
  ];

  return (
    <KeyboardAvoidingView
      style={[styles.tela, { backgroundColor: c.bg }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <StatusBar style={isDark ? 'light' : 'dark'} />

      <View style={[styles.barra, { paddingTop: insets.top + 10 }]}>
        <Pressable
          onPress={onCancelar}
          hitSlop={12}
          style={[styles.fechar, { backgroundColor: c.surface2 }]}
          accessibilityRole="button"
          accessibilityLabel="Fechar"
        >
          <Ionicons name="close" size={18} color={c.text} />
        </Pressable>
      </View>

      <ScrollView
        contentContainerStyle={[styles.conteudo, { paddingBottom: insets.bottom + 32 }]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.marcaBloco}>
          <View style={[styles.selo, { backgroundColor: c.glowSoft, borderColor: c.glow }]}>
            <Ionicons name="sparkles" size={26} color={c.glowText} />
          </View>
          <Text style={[styles.marca, font(800), { color: c.sign }]}>VagaLume</Text>
          <Text style={[styles.sub, { color: c.muted }]}>Entre com seu e-mail institucional @maua.br</Text>
        </View>

        <View style={styles.formulario}>
          <TextInput
            style={estiloCampo}
            placeholder="nome@maua.br"
            placeholderTextColor={c.muted}
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="email"
            keyboardType="email-address"
            inputMode="email"
            returnKeyType="next"
            value={email}
            onChangeText={(t) => {
              setEmail(t);
              setErro(null);
            }}
            onSubmitEditing={() => campoSenha.current && campoSenha.current.focus()}
            accessibilityLabel="E-mail institucional"
          />
          <TextInput
            ref={campoSenha}
            style={estiloCampo}
            placeholder="Senha"
            placeholderTextColor={c.muted}
            secureTextEntry
            autoCapitalize="none"
            autoComplete="current-password"
            returnKeyType="go"
            value={senha}
            onChangeText={(t) => {
              setSenha(t);
              setErro(null);
            }}
            onSubmitEditing={aoEntrar}
            accessibilityLabel="Senha"
          />

          {erro ? (
            <View style={styles.erroLinha} accessibilityLiveRegion="polite">
              <Ionicons name="alert-circle" size={15} color={c.alert} />
              <Text style={[styles.erro, { color: c.alert }]}>{erro}</Text>
            </View>
          ) : null}

          <Pressable
            onPress={aoEntrar}
            disabled={!podeEnviar}
            style={[
              styles.botao,
              { backgroundColor: c.sign, borderRadius: radius.md, opacity: podeEnviar ? 1 : 0.45 },
            ]}
            accessibilityRole="button"
            accessibilityLabel="Entrar"
            accessibilityState={{ disabled: !podeEnviar, busy: enviando }}
          >
            {enviando ? (
              <ActivityIndicator color={c.signInk} />
            ) : (
              <Text style={[styles.botaoTexto, font(700), { color: c.signInk }]}>Entrar</Text>
            )}
          </Pressable>

          <Pressable
            onPress={onCancelar}
            disabled={enviando}
            style={styles.link}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel="Continuar sem entrar"
          >
            <Text style={[styles.linkTexto, { color: c.muted }]}>Agora não</Text>
          </Pressable>
        </View>

        <Text style={[styles.rodape, { color: c.muted }]}>
          A consulta de vagas é aberta. O login dá acesso às funções de operação.
        </Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  tela: { flex: 1 },
  barra: { paddingHorizontal: 20, paddingBottom: 4, alignItems: 'flex-end' },
  fechar: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
  conteudo: { flexGrow: 1, justifyContent: 'center', paddingHorizontal: 28, gap: 36 },
  marcaBloco: { alignItems: 'center', gap: 10 },
  selo: {
    width: 64,
    height: 64,
    borderRadius: 22,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  marca: { fontSize: 34, letterSpacing: -0.5 },
  sub: { fontSize: 13.5, textAlign: 'center' },
  formulario: { gap: 12 },
  campo: { borderWidth: 1, paddingHorizontal: 14, paddingVertical: 14, fontSize: 15.5 },
  erroLinha: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 2 },
  erro: { fontSize: 13, flex: 1 },
  botao: { paddingVertical: 15, alignItems: 'center', justifyContent: 'center', marginTop: 4, minHeight: 52 },
  botaoTexto: { fontSize: 16 },
  link: { marginTop: 14, alignItems: 'center', paddingVertical: 6 },
  linkTexto: { fontSize: 13.5, textDecorationLine: 'underline' },
  rodape: { fontSize: 11.5, textAlign: 'center', lineHeight: 16 },
});

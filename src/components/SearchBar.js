import React, { useState } from 'react';
import { ActivityIndicator, Keyboard, Pressable, StyleSheet, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../theme';

export default function SearchBar({ onBuscar, onAbrirAjustes }) {
  const { c, radius } = useTheme();
  const insets = useSafeAreaInsets();
  const [q, setQ] = useState('');
  const [buscando, setBuscando] = useState(false);

  const enviar = async () => {
    if (!q.trim()) return;
    Keyboard.dismiss();
    setBuscando(true);
    try {
      await onBuscar(q.trim());
    } finally {
      setBuscando(false);
    }
  };

  return (
    <View
      style={[
        styles.bar,
        { top: insets.top + 8, backgroundColor: c.surface, borderColor: c.line, borderRadius: radius.lg },
      ]}
    >
      {buscando ? (
        <ActivityIndicator size="small" color={c.muted} />
      ) : (
        <Ionicons name="search" size={18} color={c.muted} />
      )}
      <TextInput
        style={[styles.input, { color: c.text }]}
        placeholder="Para onde você vai?"
        placeholderTextColor={c.muted}
        value={q}
        onChangeText={setQ}
        onSubmitEditing={enviar}
        returnKeyType="search"
        accessibilityLabel="Buscar endereço ou estacionamento"
      />
      {!!q && (
        <Pressable onPress={() => setQ('')} hitSlop={10} accessibilityRole="button" accessibilityLabel="Limpar busca">
          <Ionicons name="close-circle" size={18} color={c.muted} />
        </Pressable>
      )}
      <Pressable
        onPress={onAbrirAjustes}
        hitSlop={8}
        style={[styles.avatar, { backgroundColor: c.surface2 }]}
        accessibilityRole="button"
        accessibilityLabel="Abrir ajustes"
      >
        <Ionicons name="person" size={15} color={c.text} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    position: 'absolute',
    left: 16,
    right: 16,
    height: 52,
    zIndex: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingLeft: 16,
    paddingRight: 8,
    borderWidth: 1,
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 6,
  },
  input: { flex: 1, fontSize: 16, height: '100%' },
  avatar: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
});

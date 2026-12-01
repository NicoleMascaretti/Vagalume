import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../theme';
import { useConexao } from '../hooks/useVagas';

export default function LiveBadge({ texto = 'AO VIVO', style }) {
  const { c } = useTheme();
  const { aoVivo } = useConexao();
  const pulse = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 0.3, duration: 800, useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 1, duration: 800, useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, []);

  return (
    <View style={[styles.row, style]} accessibilityLabel={aoVivo ? `Dados ao vivo, ${texto}` : 'Sem sinal da maquete'}>
      <Animated.View style={[styles.dot, aoVivo ? { backgroundColor: c.glow, shadowColor: c.glow, opacity: pulse } : { backgroundColor: c.alert, shadowColor: c.alert }]} />
      <Text style={[styles.text, { color: aoVivo ? c.glowText : c.alert }]}>{aoVivo ? texto : 'SEM SINAL'}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  dot: { width: 7, height: 7, borderRadius: 4, shadowOpacity: 1, shadowRadius: 5, shadowOffset: { width: 0, height: 0 } },
  text: { fontSize: 11, fontWeight: '600', letterSpacing: 0.8, fontVariant: ['tabular-nums'] },
});

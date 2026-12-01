import React, { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../theme';

export default function FireflyLoader({ texto = 'Acendendo o Vagalume…' }) {
  const { c, font } = useTheme();
  const rot = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.timing(rot, { toValue: 1, duration: 2000, easing: Easing.linear, useNativeDriver: true })
    );
    loop.start();
    return () => loop.stop();
  }, []);

  const r1 = rot.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] });
  const r2 = rot.interpolate({ inputRange: [0, 1], outputRange: ['180deg', '-180deg'] });

  return (
    <View style={[styles.container, { backgroundColor: c.bg }]}>
      <View style={styles.box}>
        {[r1, r2].map((r, i) => (
          <Animated.View key={i} style={[styles.orbit, { transform: [{ rotate: r }] }]}>
            <View style={[styles.firefly, { backgroundColor: c.glow, shadowColor: c.glow }]} />
          </Animated.View>
        ))}
      </View>
      <Text style={[styles.text, font(600), { color: c.text }]}>{texto}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  box: { width: 64, height: 64, alignItems: 'center', justifyContent: 'center', marginBottom: 20 },
  orbit: { position: 'absolute', width: 52, height: 52, alignItems: 'center' },
  firefly: { width: 12, height: 12, borderRadius: 6, shadowOpacity: 1, shadowRadius: 8, shadowOffset: { width: 0, height: 0 }, elevation: 8 },
  text: { fontSize: 15, letterSpacing: 0.3 },
});

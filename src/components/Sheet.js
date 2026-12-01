import React, { forwardRef, useCallback, useImperativeHandle, useMemo, useRef } from 'react';
import { Animated, PanResponder, StyleSheet, View } from 'react-native';
import { useTheme } from '../theme';

const Sheet = forwardRef(function Sheet({ snapPoints, onChange, accessory, children }, ref) {
  const { c, radius } = useTheme();
  const key = snapPoints.join(',');
  const alturaMax = snapPoints[snapPoints.length - 1];
  const posicoes = useMemo(() => snapPoints.map((p) => alturaMax - p), [key]);

  const translateY = useRef(new Animated.Value(posicoes[0])).current;
  const atual = useRef(posicoes[0]);
  const indice = useRef(0);

  const snapTo = useCallback(
    (i) => {
      const alvo = posicoes[Math.max(0, Math.min(i, posicoes.length - 1))];
      indice.current = i;
      atual.current = alvo;
      Animated.spring(translateY, {
        toValue: alvo,
        useNativeDriver: true,
        damping: 24,
        stiffness: 240,
        mass: 0.9,
      }).start();
      onChange && onChange(i);
    },
    [posicoes, onChange]
  );

  useImperativeHandle(ref, () => ({ snapTo, getIndex: () => indice.current }), [snapTo]);

  const pan = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dy) > 8 && Math.abs(g.dy) > Math.abs(g.dx),
        onPanResponderGrant: () => {
          translateY.stopAnimation((v) => {
            atual.current = v;
          });
        },
        onPanResponderMove: (_, g) => {
          const limiteBaixo = posicoes[0] + 40;
          translateY.setValue(Math.max(0, Math.min(limiteBaixo, atual.current + g.dy)));
        },
        onPanResponderRelease: (_, g) => {
          const projetado = atual.current + g.dy + g.vy * 140;
          let melhor = 0;
          posicoes.forEach((p, i) => {
            if (Math.abs(p - projetado) < Math.abs(posicoes[melhor] - projetado)) melhor = i;
          });
          snapTo(melhor);
        },
        onPanResponderTerminate: () => snapTo(indice.current),
      }),
    [posicoes, snapTo]
  );

  return (
    <Animated.View
      {...pan.panHandlers}
      style={[
        styles.sheet,
        {
          height: alturaMax,
          backgroundColor: c.surface,
          borderColor: c.line,
          borderTopLeftRadius: radius.xl,
          borderTopRightRadius: radius.xl,
          transform: [{ translateY }],
        },
      ]}
    >
      {accessory ? <View style={styles.accessory}>{accessory}</View> : null}
      <View style={styles.grabArea} accessibilityRole="adjustable" accessibilityLabel="Arraste para expandir">
        <View style={[styles.grab, { backgroundColor: c.line }]} />
      </View>
      {children}
    </Animated.View>
  );
});

export default Sheet;

const styles = StyleSheet.create({
  sheet: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 20,
    borderTopWidth: 1,
    shadowColor: '#000',
    shadowOpacity: 0.3,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: -4 },
    elevation: 16,
  },
  accessory: { position: 'absolute', top: -60, right: 16 },
  grabArea: { alignItems: 'center', paddingTop: 10, paddingBottom: 6 },
  grab: { width: 40, height: 5, borderRadius: 3 },
});

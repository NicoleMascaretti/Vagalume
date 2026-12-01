import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../theme';

const ToastContext = createContext({ toast: null, show: () => {} });

export function ToastProvider({ children }) {
  const [toast, setToast] = useState(null);
  const timer = useRef(null);

  const show = useCallback((t) => {
    clearTimeout(timer.current);
    setToast({ tone: 'neutro', ...t, key: Date.now() });
    timer.current = setTimeout(() => setToast(null), t.duracao ?? 3200);
  }, []);

  useEffect(() => () => clearTimeout(timer.current), []);

  return (
    <ToastContext.Provider value={{ toast, show }}>
      {children}
      <ToastHost />
    </ToastContext.Provider>
  );
}

export const useToast = () => useContext(ToastContext).show;

const ICONES = {
  livre: 'radio-button-on',
  alerta: 'alert-circle',
  neutro: 'notifications',
};

export function ToastHost({ offset = 68 }) {
  const { toast } = useContext(ToastContext);
  const { c, font, radius } = useTheme();
  const insets = useSafeAreaInsets();
  const anim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!toast) return;
    anim.setValue(0);
    Animated.spring(anim, { toValue: 1, useNativeDriver: true, damping: 18, stiffness: 200 }).start();
  }, [toast?.key]);

  if (!toast) return null;
  const cor = toast.tone === 'livre' ? c.glow : toast.tone === 'alerta' ? c.alert : c.sign;

  return (
    <Animated.View
      pointerEvents="none"
      accessibilityLiveRegion="polite"
      accessibilityRole="alert"
      style={[
        styles.toast,
        {
          top: insets.top + offset,
          backgroundColor: c.surface2,
          borderColor: c.line,
          borderRadius: radius.lg,
          opacity: anim,
          transform: [{ translateY: anim.interpolate({ inputRange: [0, 1], outputRange: [-16, 0] }) }],
        },
      ]}
    >
      <View style={[styles.icone, { backgroundColor: c.glowSoft }]}>
        <Ionicons name={toast.icone || ICONES[toast.tone] || ICONES.neutro} size={16} color={cor} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={[styles.titulo, font(600), { color: c.text }]}>{toast.titulo}</Text>
        {!!toast.mensagem && <Text style={[styles.msg, { color: c.muted }]}>{toast.mensagem}</Text>}
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  toast: {
    position: 'absolute',
    left: 16,
    right: 16,
    zIndex: 100,
    elevation: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderWidth: 1,
    shadowColor: '#000',
    shadowOpacity: 0.25,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
  },
  icone: { width: 30, height: 30, borderRadius: 9, alignItems: 'center', justifyContent: 'center' },
  titulo: { fontSize: 14 },
  msg: { fontSize: 12.5, marginTop: 2 },
});

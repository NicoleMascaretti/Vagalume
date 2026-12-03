import React from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useFonts, Sora_600SemiBold, Sora_700Bold, Sora_800ExtraBold } from '@expo-google-fonts/sora';

import { ThemeProvider } from './src/theme';
import { AuthProvider } from './src/contexts/AuthContext';
import { ToastProvider } from './src/components/Toast';
import FireflyLoader from './src/components/FireflyLoader';
import MapScreen from './src/screens/MapScreen';

export default function App() {
  const [fontesOk, erroFontes] = useFonts({ Sora_600SemiBold, Sora_700Bold, Sora_800ExtraBold });
  const pronto = fontesOk || !!erroFontes;

  return (
    <SafeAreaProvider>
      <ThemeProvider fontsOk={fontesOk && !erroFontes}>
        {pronto ? (
          <AuthProvider>
            <ToastProvider>
              <MapScreen />
            </ToastProvider>
          </AuthProvider>
        ) : (
          <FireflyLoader />
        )}
      </ThemeProvider>
    </SafeAreaProvider>
  );
}

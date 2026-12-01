import { Linking, Platform } from 'react-native';

export function distanciaM(a, b) {
  const R = 6371000;
  const rad = (x) => (x * Math.PI) / 180;
  const dLat = rad(b.latitude - a.latitude);
  const dLng = rad(b.longitude - a.longitude);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(rad(a.latitude)) * Math.cos(rad(b.latitude)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

export function formatarDistancia(m) {
  if (m == null) return null;
  if (m < 1000) return `${Math.round(m / 10) * 10} m`;
  return `${(m / 1000).toFixed(1).replace('.', ',')} km`;
}

export function minutosAPe(m) {
  if (m == null) return null;
  return Math.max(1, Math.round(m / 80));
}

export function formatarHa(desde, agora) {
  const s = Math.max(0, Math.round((agora - desde) / 1000));
  if (s < 3) return 'agora';
  if (s < 60) return `há ${s} s`;
  return `há ${Math.round(s / 60)} min`;
}

export function statusOcupacao(livres, total) {
  if (livres === 0) return 'lotado';
  if (livres / total <= 0.2) return 'quase';
  return 'ok';
}

export function abrirRota({ latitude, longitude }) {
  const url =
    Platform.OS === 'ios'
      ? `http://maps.apple.com/?daddr=${latitude},${longitude}&dirflg=d`
      : `https://www.google.com/maps/dir/?api=1&destination=${latitude},${longitude}&travelmode=driving`;
  return Linking.openURL(url);
}

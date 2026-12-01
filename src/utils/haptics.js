import * as Haptics from 'expo-haptics';

const seguro = (fn) => {
  try {
    const p = fn();
    if (p && p.catch) p.catch(() => {});
  } catch (e) {}
};

export const toque = () => seguro(() => Haptics.selectionAsync());
export const sucesso = () => seguro(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success));
export const aviso = () => seguro(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning));

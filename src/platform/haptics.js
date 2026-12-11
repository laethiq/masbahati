import { Capacitor } from '@capacitor/core';
import { Haptics, ImpactStyle } from '@capacitor/haptics';

/** 'tap' = short light buzz, 'complete' = a longer one. */
export function vibrate(kind) {
  if (Capacitor.isNativePlatform()) {
    const p = kind === 'tap' ? Haptics.impact({ style: ImpactStyle.Light }) : Haptics.vibrate({ duration: 180 });
    p.catch(() => {});
  } else if (navigator.vibrate) {
    navigator.vibrate(kind === 'tap' ? 12 : 180);
  }
}

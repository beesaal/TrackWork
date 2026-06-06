// src/capacitor.js
import { Capacitor } from '@capacitor/core';
import { StatusBar, Style } from '@capacitor/status-bar';
import { SplashScreen } from '@capacitor/splash-screen';
import { Keyboard } from '@capacitor/keyboard';
import { Haptics, ImpactStyle } from '@capacitor/haptics';

export const isNative = Capacitor.isNativePlatform();

export const initCapacitor = async () => {
  if (!isNative) return;

  try {
    // Configure Status Bar
    await StatusBar.setStyle({ style: Style.Light });
    await StatusBar.setBackgroundColor({ color: '#0f172a' });

    // Configure Keyboard
    await Keyboard.setResizeMode({ mode: 'body' });

    // Hide Splash Screen after app is ready
    await SplashScreen.hide();

    console.log('Capacitor initialized successfully');
  } catch (error) {
    console.error('Capacitor initialization error:', error);
  }
};

export const hapticImpact = async (style = ImpactStyle.Medium) => {
  if (!isNative) return;
  try {
    await Haptics.impact({ style });
  } catch (error) {
    console.error('Haptic error:', error);
  }
};

export const hapticNotification = async (type = 'success') => {
  if (!isNative) return;
  try {
    if (type === 'success') {
      await Haptics.notification({ type: 'success' });
    } else if (type === 'warning') {
      await Haptics.notification({ type: 'warning' });
    } else {
      await Haptics.notification({ type: 'error' });
    }
  } catch (error) {
    console.error('Haptic error:', error);
  }
};
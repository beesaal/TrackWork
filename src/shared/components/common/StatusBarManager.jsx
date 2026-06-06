import { useEffect } from 'react';
import { Capacitor } from '@capacitor/core';
import { StatusBar, Style } from '@capacitor/status-bar';

const StatusBarManager = () => {
  useEffect(() => {
    const configureStatusBar = async () => {
      if (Capacitor.isNativePlatform()) {
        try {
          // Set status bar style to dark content (light text on dark background)
          await StatusBar.setStyle({ style: Style.Light });
          
          // For Android, set background color to match app
          if (Capacitor.getPlatform() === 'android') {
            await StatusBar.setBackgroundColor({ color: '#0f172a' });
            // IMPORTANT: Let webview handle its own padding - don't overlay
            await StatusBar.setOverlaysWebView({ overlay: false });
          }
          
          // For iOS, show status bar
          if (Capacitor.getPlatform() === 'ios') {
            await StatusBar.show();
          }
          
          console.log('Status bar configured successfully');
        } catch (error) {
          console.error('Status bar configuration error:', error);
        }
      }
    };

    configureStatusBar();
  }, []);

  return null;
};

export default StatusBarManager;
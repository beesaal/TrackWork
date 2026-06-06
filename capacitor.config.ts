import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.trackwork.app',
  appName: 'TrackWork',
  webDir: 'dist',
  server: {
    // For production, use no server config (load from file system)
    // For development debugging on device, uncomment below:
    // url: 'http://192.168.1.100:5173',
    // cleartext: true
  },
  ios: {
    contentInset: 'always',
    allowsLinkPreview: true,
  },
  android: {
    allowMixedContent: true,
    captureInput: true,
  },
  plugins: {
    Camera: {
      permissions: ['camera', 'photos']
    },
    StatusBar: {
      style: 'DARK',
      backgroundColor: '#0f172a',
      overlaysWebView: false
    }
  }
};

export default config;
// src/core/notifications/ToastManager.jsx
import React from 'react';
import { Toaster } from 'react-hot-toast';
import { Capacitor } from '@capacitor/core';
import { TOAST_POSITIONS } from './types';

const ToastManager = () => {
  // Calculate top position based on platform
  const getTopPosition = () => {
    if (Capacitor.isNativePlatform()) {
      return 50;
    }
    return 20;
  };

  return (
    <Toaster
      position={TOAST_POSITIONS.TOP_RIGHT}
      toastOptions={{
        style: {
          background: '#1e293b',
          color: '#fff',
          zIndex: 9999,
          borderRadius: '12px',
          padding: '12px 16px',
        },
        success: {
          style: {
            background: '#10b981',
            color: '#fff',
          },
          iconTheme: {
            primary: '#fff',
            secondary: '#10b981',
          },
        },
        error: {
          style: {
            background: '#ef4444',
            color: '#fff',
          },
          duration: 5000,
        },
        loading: {
          style: {
            background: '#3b82f6',
            color: '#fff',
          },
        },
      }}
      containerStyle={{
        top: getTopPosition(),
        right: 16,
      }}
    />
  );
};

export default ToastManager;
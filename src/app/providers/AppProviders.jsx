// src/app/providers/AppProviders.jsx
import React from 'react';
import { AuthProvider } from '@/core/auth/AuthContext';
import { NotificationProvider } from '../../core/notifications/NotificationContext';
import { TaskProvider } from '../../core/tasks/TaskContext';
import { ExpiryProvider } from '../../core/expiry/ExpiryContext';
import { ChatProvider } from '../../core/chat/ChatContext';
import { ScheduleProvider } from '../../core/schedule/ScheduleContext';
import ToastManager from '../../core/notifications/ToastManager';

/**
 * Combined provider component
 * Wraps the app with all context providers in the correct order
 * 
 * Order matters for dependencies:
 * 1. AuthProvider - provides user info for all others
 * 2. NotificationProvider - uses AuthProvider for user info
 * 3. TaskProvider - uses AuthProvider and NotificationProvider
 * 4. ExpiryProvider - uses AuthProvider and NotificationProvider
 * 5. ChatProvider - uses AuthProvider and NotificationProvider
 * 6. ScheduleProvider - uses AuthProvider and NotificationProvider
 */
export const AppProviders = ({ children }) => {
  return (
    <AuthProvider>
      <NotificationProvider>
        <TaskProvider>
          <ExpiryProvider>
            <ChatProvider>
              <ScheduleProvider>
                <ToastManager />
                {children}
              </ScheduleProvider>
            </ChatProvider>
          </ExpiryProvider>
        </TaskProvider>
      </NotificationProvider>
    </AuthProvider>
  );
};

export default AppProviders;
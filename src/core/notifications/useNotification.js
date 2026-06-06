// src/core/notifications/useNotification.js
import { useCallback } from 'react';
import { notificationService } from './notificationService';

/**
 * Custom hook for easy notification access in components
 * 
 * Usage:
 * const { showSuccess, showError, showWarning, showInfo, showPromise } = useNotification();
 * showSuccess('Operation completed!');
 * showError(error, { context: 'login' });
 */
export const useNotification = () => {
  const showSuccess = useCallback((message, options) => {
    return notificationService.success(message, options);
  }, []);

  const showError = useCallback((error, context, options) => {
    return notificationService.error(error, context, options);
  }, []);

  const showWarning = useCallback((message, options) => {
    return notificationService.warning(message, options);
  }, []);

  const showInfo = useCallback((message, options) => {
    return notificationService.info(message, options);
  }, []);

  const showPromise = useCallback((promise, messages, options) => {
    return notificationService.promise(promise, messages, options);
  }, []);

  const showChatMessage = useCallback((senderName, message, onClick, options) => {
    return notificationService.chatMessage(senderName, message, onClick, options);
  }, []);

  const dismiss = useCallback((toastId) => {
    notificationService.dismiss(toastId);
  }, []);

  const dismissAll = useCallback(() => {
    notificationService.dismissAll();
  }, []);

  return {
    showSuccess,
    showError,
    showWarning,
    showInfo,
    showPromise,
    showChatMessage,
    dismiss,
    dismissAll,
  };
};

export default useNotification;
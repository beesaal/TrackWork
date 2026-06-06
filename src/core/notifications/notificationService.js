// src/core/notifications/notificationService.js
import toast from 'react-hot-toast';
import { NOTIFICATION_TYPES, TOAST_DURATIONS, TOAST_POSITIONS } from './types';
import { formatError, logError, shouldShowError } from '../../shared/utils/errorHandler';
/**
 * Centralized notification service
 * All toast notifications should go through this service
 */

class NotificationService {
  constructor() {
    this.activeToasts = new Map();
    this.defaultDuration = TOAST_DURATIONS.NORMAL;
    this.defaultPosition = TOAST_POSITIONS.TOP_RIGHT;
  }

  /**
   * Generate a unique ID for toast to prevent duplicates
   */
  generateToastId(message, type) {
    return `${type}_${message.substring(0, 50)}`.replace(/\s/g, '_');
  }

  /**
   * Show a success toast
   */
  success(message, options = {}) {
    const toastId = this.generateToastId(message, 'success');
    
    if (this.activeToasts.has(toastId)) {
      return toastId;
    }
    
    const toastInstance = toast.success(message, {
      id: toastId,
      duration: options.duration || this.defaultDuration,
      position: options.position || this.defaultPosition,
      icon: options.icon,
      style: options.style,
      ...options,
    });
    
    this.activeToasts.set(toastId, toastInstance);
    setTimeout(() => this.activeToasts.delete(toastId), (options.duration || this.defaultDuration) + 100);
    
    return toastId;
  }

  /**
   * Show an error toast
   */
  error(error, context = {}, options = {}) {
    const formatted = formatError(error, context);
    
    if (!formatted.shouldShow && !options.force) {
      logError(error, 'NotificationService');
      return null;
    }
    
    const toastId = this.generateToastId(formatted.message, 'error');
    
    if (this.activeToasts.has(toastId)) {
      return toastId;
    }
    
    const toastInstance = toast.error(formatted.message, {
      id: toastId,
      duration: options.duration || TOAST_DURATIONS.LONG,
      position: options.position || this.defaultPosition,
      ...options,
    });
    
    this.activeToasts.set(toastId, toastInstance);
    setTimeout(() => this.activeToasts.delete(toastId), (options.duration || TOAST_DURATIONS.LONG) + 100);
    
    return toastId;
  }

  /**
   * Show an info toast
   */
  info(message, options = {}) {
    const toastId = this.generateToastId(message, 'info');
    
    if (this.activeToasts.has(toastId)) {
      return toastId;
    }
    
    const toastInstance = toast(message, {
      id: toastId,
      duration: options.duration || this.defaultDuration,
      position: options.position || this.defaultPosition,
      icon: 'ℹ️',
      ...options,
    });
    
    this.activeToasts.set(toastId, toastInstance);
    setTimeout(() => this.activeToasts.delete(toastId), (options.duration || this.defaultDuration) + 100);
    
    return toastId;
  }

  /**
   * Show a warning toast
   */
  warning(message, options = {}) {
    const toastId = this.generateToastId(message, 'warning');
    
    if (this.activeToasts.has(toastId)) {
      return toastId;
    }
    
    const toastInstance = toast.custom((t) => (
      <div className={`${t.visible ? 'animate-enter' : 'animate-leave'} max-w-md w-full bg-amber-600 shadow-lg rounded-lg pointer-events-auto flex ring-1 ring-black ring-opacity-5`}>
        <div className="flex-1 w-0 p-4">
          <div className="flex items-start">
            <div className="flex-shrink-0 pt-0.5">
              <div className="w-8 h-8 rounded-full bg-amber-500 flex items-center justify-center">
                <span className="text-white text-sm font-bold">⚠️</span>
              </div>
            </div>
            <div className="ml-3 flex-1">
              <p className="text-sm font-medium text-white">
                {message}
              </p>
            </div>
          </div>
        </div>
        <div className="flex border-l border-amber-700">
          <button
            onClick={() => toast.dismiss(t.id)}
            className="w-full border border-transparent rounded-none rounded-r-lg p-4 flex items-center justify-center text-sm font-medium text-white hover:text-amber-200 focus:outline-none"
          >
            Dismiss
          </button>
        </div>
      </div>
    ), {
      id: toastId,
      duration: options.duration || TOAST_DURATIONS.LONG,
      position: options.position || this.defaultPosition,
    });
    
    this.activeToasts.set(toastId, toastInstance);
    setTimeout(() => this.activeToasts.delete(toastId), (options.duration || TOAST_DURATIONS.LONG) + 100);
    
    return toastId;
  }

  /**
   * Show a loading toast (promise wrapper)
   */
  promise(promise, messages, options = {}) {
    return toast.promise(promise, messages, {
      duration: options.duration || this.defaultDuration,
      position: options.position || this.defaultPosition,
      style: options.style,
      success: {
        duration: TOAST_DURATIONS.NORMAL,
        ...messages.success,
      },
      error: {
        duration: TOAST_DURATIONS.LONG,
        ...messages.error,
      },
      loading: messages.loading,
    });
  }

  /**
   * Show a custom toast
   */
  custom(component, options = {}) {
    return toast.custom(component, {
      duration: options.duration || this.defaultDuration,
      position: options.position || this.defaultPosition,
      ...options,
    });
  }

  /**
   * Dismiss a specific toast
   */
  dismiss(toastId) {
    if (toastId) {
      toast.dismiss(toastId);
      this.activeToasts.delete(toastId);
    }
  }

  /**
   * Dismiss all toasts
   */
  dismissAll() {
    toast.dismiss();
    this.activeToasts.clear();
  }

  /**
   * Show chat message notification (specialized)
   */
  chatMessage(senderName, message, onClick, options = {}) {
    const toastId = this.generateToastId(`${senderName}_${message.substring(0, 30)}`, 'chat');
    
    if (this.activeToasts.has(toastId)) {
      return toastId;
    }
    
    const toastInstance = toast.custom((t) => (
      <div className={`${t.visible ? 'animate-enter' : 'animate-leave'} max-w-md w-full bg-gray-800 shadow-lg rounded-lg pointer-events-auto flex ring-1 ring-black ring-opacity-5`}>
        <div className="flex-1 w-0 p-4">
          <div className="flex items-start">
            <div className="flex-shrink-0 pt-0.5">
              <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-500 to-purple-500 flex items-center justify-center">
                <span className="text-white text-sm font-bold">
                  {senderName?.[0] || 'M'}
                </span>
              </div>
            </div>
            <div className="ml-3 flex-1">
              <p className="text-sm font-medium text-white">
                {senderName || 'Someone'}
              </p>
              <p className="text-sm text-gray-300 line-clamp-2">
                {message}
              </p>
            </div>
          </div>
        </div>
        <div className="flex border-l border-gray-700">
          <button
            onClick={() => {
              toast.dismiss(t.id);
              if (onClick) onClick();
            }}
            className="w-full border border-transparent rounded-none rounded-r-lg p-4 flex items-center justify-center text-sm font-medium text-blue-400 hover:text-blue-300 focus:outline-none"
          >
            View
          </button>
        </div>
      </div>
    ), {
      id: toastId,
      duration: options.duration || TOAST_DURATIONS.LONG,
      position: options.position || TOAST_POSITIONS.TOP_RIGHT,
    });
    
    this.activeToasts.set(toastId, toastInstance);
    setTimeout(() => this.activeToasts.delete(toastId), (options.duration || TOAST_DURATIONS.LONG) + 100);
    
    return toastId;
  }
}

// Singleton instance
export const notificationService = new NotificationService();

// Convenience exports
export const showSuccess = (message, options) => notificationService.success(message, options);
export const showError = (error, context, options) => notificationService.error(error, context, options);
export const showInfo = (message, options) => notificationService.info(message, options);
export const showWarning = (message, options) => notificationService.warning(message, options);
export const showPromise = (promise, messages, options) => notificationService.promise(promise, messages, options);
export const showChatMessage = (senderName, message, onClick, options) => notificationService.chatMessage(senderName, message, onClick, options);
export const dismissToast = (id) => notificationService.dismiss(id);
export const dismissAllToasts = () => notificationService.dismissAll();
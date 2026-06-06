// src/shared/utils/errorHandler.js

/**
 * Centralized error handling utility
 * Maps Firebase and application errors to user-friendly messages
 * Prevents duplicate error toasts
 */

// Track recently shown errors to prevent duplicates (within 2 seconds)
const recentErrors = new Map();

const clearErrorAfterTimeout = (errorKey) => {
  setTimeout(() => {
    recentErrors.delete(errorKey);
  }, 2000);
};

/**
 * Get a user-friendly error message from various error types
 */
export const getFriendlyErrorMessage = (error, context = {}) => {
  // Handle string errors
  if (typeof error === 'string') {
    return error;
  }

  // Extract error code and message
  const errorCode = error?.code || error?.originalError?.code;
  const errorMessage = error?.message || error?.originalError?.message || '';

  // Firebase Auth Errors
  const authErrors = {
    'auth/user-not-found': 'No account found with this email address. Please sign up first.',
    'auth/wrong-password': 'Incorrect password. Please try again or reset your password.',
    'auth/invalid-credential': 'Invalid email or password. Please check your credentials and try again.',
    'auth/email-already-in-use': 'This email is already registered. Please use a different email or try logging in.',
    'auth/invalid-email': 'Please enter a valid email address (e.g., name@example.com).',
    'auth/weak-password': 'Password is too weak. Please use at least 6 characters with a mix of letters and numbers.',
    'auth/too-many-requests': 'Too many failed attempts. Please try again later or reset your password.',
    'auth/network-request-failed': 'Network error. Please check your internet connection and try again.',
    'auth/user-disabled': 'This account has been disabled. Please contact your administrator.',
    'auth/requires-recent-login': 'For security, please log out and log back in before changing your password.',
    'auth/popup-blocked': 'Pop-up was blocked. Please allow pop-ups for this site and try again.',
    'auth/operation-not-allowed': 'This sign-in method is not enabled. Please contact support.',
    'auth/argument-error': 'Invalid email or password format.',
  };

  // Custom Application Errors
  const appErrors = {
    'company/not-found': `Company "${context.companyName}" is not registered. Please check the company name or sign up first.`,
    'company/already-exists': `Company "${context.companyName}" already exists. Please use a different company name.`,
    'user/not-found-in-company': `You are not registered with "${context.companyName}". Please check your company name or contact your administrator.`,
    'user/not-active': 'Your account has been deactivated. Please contact your administrator for assistance.',
    'employee/email-exists': `An employee with email "${context.email}" already exists in your company.`,
    'employee/permission-denied': 'You don\'t have permission to create employees. Only administrators can do this.',
    'chat/not-found': 'Chat conversation not found. Please try again.',
    'chat/invalid-participant': 'Invalid chat participant selected.',
  };

  // Check auth errors
  if (errorCode && authErrors[errorCode]) {
    return authErrors[errorCode];
  }

  // Check app errors
  if (errorCode && appErrors[errorCode]) {
    return appErrors[errorCode];
  }

  // Check for error message patterns
  if (errorMessage.includes('permission-denied')) {
    return 'You don\'t have permission to perform this action.';
  }
  
  if (errorMessage.includes('unauthenticated')) {
    return 'Please log in to continue.';
  }
  
  if (errorMessage.includes('not-found')) {
    return 'The requested item was not found.';
  }
  
  if (errorMessage.includes('already-exists')) {
    return 'This item already exists.';
  }

  // Clean up Firebase-specific prefixes
  let cleanMessage = errorMessage;
  if (cleanMessage.includes('Firebase:')) {
    cleanMessage = cleanMessage.split('Firebase:')[1].trim();
  }
  if (cleanMessage.includes('auth/')) {
    const parts = cleanMessage.split(')');
    cleanMessage = parts[parts.length - 1]?.trim() || cleanMessage;
  }

  return cleanMessage || 'An unexpected error occurred. Please try again.';
};

/**
 * Check if an error should be shown (prevents duplicates)
 */
export const shouldShowError = (error, context = {}) => {
  const errorKey = `${error?.code || error?.message || 'unknown'}_${JSON.stringify(context)}`;
  
  if (recentErrors.has(errorKey)) {
    return false;
  }
  
  recentErrors.set(errorKey, Date.now());
  clearErrorAfterTimeout(errorKey);
  return true;
};

/**
 * Handle error with optional callback
 * Returns the friendly message without auto-toast (for manual control)
 */
export const formatError = (error, context = {}) => {
  const friendlyMessage = getFriendlyErrorMessage(error, context);
  return {
    message: friendlyMessage,
    originalError: error,
    shouldShow: shouldShowError(error, context)
  };
};

/**
 * Log error to console in development only
 */
export const logError = (error, context = '') => {
  if (import.meta.env.DEV) {
    console.error(`[${context}]`, error);
  }
};
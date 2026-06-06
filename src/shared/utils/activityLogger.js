// src/shared/utils/activityLogger.js
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '@/services/firebase/config';  // Changed from relative path
import { getCompanyActivityLogsRef } from './firestorePaths';

export const logActivity = async (companyName, userId, userName, action, type, metadata = {}) => {
  if (!companyName || !userId) return;
  
  try {
    const logsRef = getCompanyActivityLogsRef(companyName);
    await addDoc(logsRef, {
      userId,
      userName,
      action,
      type,
      metadata,
      timestamp: serverTimestamp()
    });
  } catch (error) {
    console.error('Error logging activity:', error);
  }
};
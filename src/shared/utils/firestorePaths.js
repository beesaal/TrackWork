// src/shared/utils/firestorePaths.js
import { collection, doc } from 'firebase/firestore';
import { db } from '../../services/firebase/config';

export const getCompanyPath = (companyName) => `companies/${companyName}`;

// Users
export const getCompanyUsersRef = (companyName) => 
  collection(db, getCompanyPath(companyName), 'users');
  
export const getCompanyUserDoc = (companyName, userId) => 
  doc(db, getCompanyPath(companyName), 'users', userId);

// Tasks
export const getCompanyTasksRef = (companyName) => 
  collection(db, getCompanyPath(companyName), 'tasks');
  
export const getCompanyTaskDoc = (companyName, taskId) => 
  doc(db, getCompanyPath(companyName), 'tasks', taskId);

// Submissions
export const getCompanySubmissionsRef = (companyName) => 
  collection(db, getCompanyPath(companyName), 'submissions');

// Expiry Products
export const getCompanyExpiryRef = (companyName) => 
  collection(db, getCompanyPath(companyName), 'expiryProducts');
  
export const getCompanyExpiryDoc = (companyName, productId) => 
  doc(db, getCompanyPath(companyName), 'expiryProducts', productId);

// Expiry Actions
export const getCompanyExpiryActionsRef = (companyName) => 
  collection(db, getCompanyPath(companyName), 'expiryActions');

// Notifications
export const getCompanyNotificationsRef = (companyName) => 
  collection(db, getCompanyPath(companyName), 'notifications');

// Chats
export const getCompanyChatsRef = (companyName) => 
  collection(db, getCompanyPath(companyName), 'chats');
  
export const getCompanyChatDoc = (companyName, chatId) => 
  doc(db, getCompanyPath(companyName), 'chats', chatId);
  
export const getCompanyMessagesRef = (companyName, chatId) => 
  collection(db, getCompanyPath(companyName), 'chats', chatId, 'messages');

// Activity Logs
export const getCompanyActivityLogsRef = (companyName) => 
  collection(db, getCompanyPath(companyName), 'activityLogs');

// Library
export const getCompanyLibraryRef = (companyName) => 
  collection(db, getCompanyPath(companyName), 'library');

// Shift Swap Requests
export const getCompanyShiftSwapsRef = (companyName) => 
  collection(db, getCompanyPath(companyName), 'shiftSwapRequests');

// Settings
export const getCompanySettingsRef = (companyName) => 
  collection(db, getCompanyPath(companyName), 'settings');
import React, { createContext, useContext, useState, useEffect, useRef, useCallback } from 'react';
import { collection, query, where, onSnapshot, updateDoc, doc, orderBy, addDoc, serverTimestamp, limit, writeBatch } from 'firebase/firestore';
import { db } from '@/services/firebase/config';
import { useAuth } from '@/core/auth/AuthContext';
import { getCompanyNotificationsRef } from '@/shared/utils/firestorePaths';
import { notificationService, showChatMessage } from './notificationService';


const NotificationContext = createContext();

export const useNotifications = () => {
  const context = useContext(NotificationContext);
  if (!context) {
    throw new Error('useNotifications must be used within NotificationProvider');
  }
  return context;
};

export const NotificationProvider = ({ children }) => {
  const { user, companyName } = useAuth();
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const shownToastIds = useRef(new Set());

  // Fetch notifications
  useEffect(() => {
    if (!companyName || !user) {
      setLoading(false);
      return;
    }

    const notificationsRef = getCompanyNotificationsRef(companyName);
    const q = query(
      notificationsRef,
      where('userId', '==', user.uid),
      orderBy('createdAt', 'desc'),
      limit(50)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const notifData = [];
      
      snapshot.docChanges().forEach((change) => {
        const notif = { id: change.doc.id, ...change.doc.data() };
        
        if (change.type === 'added') {
          notifData.unshift(notif);
          
          // Show toast for new unread chat messages
          if (!notif.read && notif.type === 'chat_message' && !shownToastIds.current.has(notif.id)) {
            shownToastIds.current.add(notif.id);
            
            showChatMessage(
              notif.senderName,
              notif.message,
              () => {
                // Navigate to messages - handled by callback
                window.dispatchEvent(new CustomEvent('navigate-to-messages', { detail: { chatId: notif.chatId } }));
              }
            );
          }
        } else {
          notifData.push(notif);
        }
      });
      
      // Add existing docs that weren't in changes
      snapshot.forEach((doc) => {
        const existingNotif = { id: doc.id, ...doc.data() };
        const exists = notifData.some(n => n.id === existingNotif.id);
        if (!exists) {
          notifData.push(existingNotif);
        }
      });
      
      // Sort by createdAt descending
      notifData.sort((a, b) => {
        const dateA = a.createdAt?.toDate ? a.createdAt.toDate() : new Date(a.createdAt || 0);
        const dateB = b.createdAt?.toDate ? b.createdAt.toDate() : new Date(b.createdAt || 0);
        return dateB - dateA;
      });
      
      setNotifications(notifData);
      setUnreadCount(notifData.filter(n => !n.read).length);
      setLoading(false);
    }, (error) => {
      console.error("Error fetching notifications:", error);
      setLoading(false);
    });

    return () => unsubscribe();
  }, [companyName, user]);

  // Listen for navigation events from toasts
  useEffect(() => {
    const handleNavigate = (event) => {
      if (event.detail?.chatId && window.location.pathname !== '/messages') {
        window.location.href = '/messages';
      }
    };
    
    window.addEventListener('navigate-to-messages', handleNavigate);
    return () => window.removeEventListener('navigate-to-messages', handleNavigate);
  }, []);

  const markAsRead = useCallback(async (notificationId) => {
    if (!companyName) return;
    
    try {
      const notifRef = doc(db, getCompanyNotificationsRef(companyName).path, notificationId);
      await updateDoc(notifRef, { read: true });
    } catch (error) {
      console.error("Error marking notification as read:", error);
    }
  }, [companyName]);

  const markAllAsRead = useCallback(async () => {
    if (!companyName) return;
    
    try {
      const unreadNotifications = notifications.filter(n => !n.read);
      if (unreadNotifications.length === 0) return;
      
      const batch = writeBatch(db);
      
      for (const notif of unreadNotifications) {
        const notifRef = doc(db, getCompanyNotificationsRef(companyName).path, notif.id);
        batch.update(notifRef, { read: true });
      }
      
      await batch.commit();
      notificationService.success('All notifications marked as read');
    } catch (error) {
      console.error("Error marking all as read:", error);
      notificationService.error(error, {}, { message: 'Failed to mark all as read' });
    }
  }, [companyName, notifications]);

  const sendChatNotification = useCallback(async (receiverId, senderName, message, chatId) => {
    if (!companyName || !receiverId || !user) return;
    
    try {
      const notificationsRef = getCompanyNotificationsRef(companyName);
      await addDoc(notificationsRef, {
        userId: receiverId,
        senderId: user.uid,
        senderName: senderName,
        type: 'chat_message',
        title: 'New Message',
        message: `${senderName}: ${message.substring(0, 50)}${message.length > 50 ? '...' : ''}`,
        chatId: chatId,
        read: false,
        createdAt: serverTimestamp()
      });
    } catch (error) {
      console.error("Error sending notification:", error);
    }
  }, [companyName, user]);

  const value = {
    notifications,
    unreadCount,
    loading,
    markAsRead,
    markAllAsRead,
    sendChatNotification
  };

  return (
    <NotificationContext.Provider value={value}>
      {children}
    </NotificationContext.Provider>
  );
};
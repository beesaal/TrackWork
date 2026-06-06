import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { 
  collection, query, where, onSnapshot, addDoc, updateDoc, 
  doc, orderBy, getDocs, setDoc, getDoc, increment,
  serverTimestamp, writeBatch
} from 'firebase/firestore';
import { db } from '@/services/firebase/config';
import { useAuth } from '@/core/auth/AuthContext';
import { useNotifications } from '@/core/notifications/NotificationContext';
import { getCompanyPath, getCompanyUserDoc } from '@/shared/utils/firestorePaths';
import { useNotification } from '@/core/notifications/useNotification';

const ChatContext = createContext();

export const useChat = () => {
  const context = useContext(ChatContext);
  if (!context) {
    throw new Error('useChat must be used within ChatProvider');
  }
  return context;
};

export const ChatProvider = ({ children }) => {
  const { user, companyName, userRole } = useAuth();
  const { sendChatNotification } = useNotifications();
  const { showError } = useNotification();
  
  const [chats, setChats] = useState([]);
  const [activeChat, setActiveChat] = useState(null);
  const [messages, setMessages] = useState([]);
  const [sendingMessage, setSendingMessage] = useState(false);
  const [unreadCounts, setUnreadCounts] = useState({});
  const [onlineUsers, setOnlineUsers] = useState({});
  const [loadingChats, setLoadingChats] = useState(true);
  const readMarkedRef = useRef(new Set());

  const getChatId = (userId1, userId2) => {
    return [userId1, userId2].sort().join('_');
  };

  // Track online status
  useEffect(() => {
    if (!user) return;
    
    const userStatusRef = doc(db, 'presence', user.uid);
    
    const setOnline = async () => {
      try {
        await setDoc(userStatusRef, {
          online: true,
          lastSeen: serverTimestamp(),
          userId: user.uid,
          companyName: companyName,
          userName: user.displayName || user.email?.split('@')[0] || 'User'
        }, { merge: true });
      } catch (error) {
        if (error.code !== 'permission-denied') {
          console.error("Error setting online status:", error);
        }
      }
    };
    
    setOnline();
    
    const setOffline = async () => {
      try {
        await setDoc(userStatusRef, {
          online: false,
          lastSeen: serverTimestamp()
        }, { merge: true });
      } catch (error) {
        if (error.code !== 'permission-denied') {
          console.error("Error setting offline status:", error);
        }
      }
    };
    
    window.addEventListener('beforeunload', setOffline);
    const interval = setInterval(async () => {
      if (user) {
        try {
          await setDoc(userStatusRef, {
            lastSeen: serverTimestamp()
          }, { merge: true });
        } catch (error) {
          // Silently handle
        }
      }
    }, 30000);
    
    return () => {
      window.removeEventListener('beforeunload', setOffline);
      clearInterval(interval);
      setOffline();
    };
  }, [user, companyName]);

  // Listen to online status of team members
  useEffect(() => {
    if (!companyName) return;
    
    const presenceRef = collection(db, 'presence');
    const q = query(presenceRef, where('companyName', '==', companyName));
    
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const online = {};
      const now = new Date();
      snapshot.forEach(doc => {
        const data = doc.data();
        if (data.online === true && data.userId !== user?.uid) {
          let isActive = true;
          
          if (data.lastSeen) {
            let lastSeen;
            if (data.lastSeen?.toDate) {
              lastSeen = data.lastSeen.toDate();
            } else if (typeof data.lastSeen === 'string') {
              lastSeen = new Date(data.lastSeen);
            } else if (data.lastSeen?.seconds) {
              lastSeen = new Date(data.lastSeen.seconds * 1000);
            } else {
              lastSeen = data.lastSeen;
            }
            
            if (lastSeen && (now - lastSeen) > 120000) {
              isActive = false;
            }
          }
          
          if (isActive) {
            online[data.userId] = true;
          }
        }
      });
      setOnlineUsers(online);
    }, (error) => {
      console.error("Error fetching online status:", error);
    });
    
    return () => unsubscribe();
  }, [companyName, user]);

  // Fetch all chats for current user
  useEffect(() => {
    if (!companyName || !user) {
      setLoadingChats(false);
      return;
    }
    
    const chatsRef = collection(db, getCompanyPath(companyName), 'chats');
    const q = query(chatsRef, where('participants', 'array-contains', user.uid));
    
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const chatsData = [];
      snapshot.forEach((doc) => {
        const data = doc.data();
        if (data.participants && Array.isArray(data.participants)) {
          chatsData.push({
            id: doc.id,
            ...data,
          });
        }
      });
      
      chatsData.sort((a, b) => {
        if (!a.updatedAt) return 1;
        if (!b.updatedAt) return -1;
        return new Date(b.updatedAt) - new Date(a.updatedAt);
      });
      
      setChats(chatsData);
      setLoadingChats(false);
      
      const newUnreadCounts = {};
      chatsData.forEach(chat => {
        newUnreadCounts[chat.id] = chat.unreadCounts?.[user.uid] || 0;
      });
      setUnreadCounts(newUnreadCounts);
    }, (error) => {
      console.error("Error fetching chats:", error);
      setLoadingChats(false);
    });
    
    return () => unsubscribe();
  }, [companyName, user]);

  // Mark messages as read
  const markMessagesAsRead = useCallback(async (chatId) => {
    if (!companyName || !user) return;
    
    try {
      const messagesRef = collection(db, getCompanyPath(companyName), 'chats', chatId, 'messages');
      const q = query(messagesRef, where('senderId', '!=', user.uid), where('read', '==', false));
      const snapshot = await getDocs(q);
      
      const batch = writeBatch(db);
      snapshot.forEach((docSnap) => {
        batch.update(docSnap.ref, { read: true, readAt: new Date().toISOString() });
      });
      
      await batch.commit();
      
      const chatRef = doc(db, getCompanyPath(companyName), 'chats', chatId);
      await updateDoc(chatRef, {
        [`unreadCounts.${user.uid}`]: 0
      });
      
      setUnreadCounts(prev => ({ ...prev, [chatId]: 0 }));
      
    } catch (error) {
      console.error("Error marking messages as read:", error);
    }
  }, [companyName, user]);

  // Fetch messages for active chat
  useEffect(() => {
    if (!activeChat || !companyName) {
      setMessages([]);
      return;
    }
    
    const messagesRef = collection(db, getCompanyPath(companyName), 'chats', activeChat.id, 'messages');
    const q = query(messagesRef, orderBy('timestamp', 'asc'));
    
    const unsubscribe = onSnapshot(q, async (snapshot) => {
      const messagesData = [];
      snapshot.forEach((doc) => {
        messagesData.push({ id: doc.id, ...doc.data() });
      });
      
      setMessages(messagesData);
      
      const hasUnreadMessages = messagesData.some(m => !m.read && m.senderId !== user?.uid);
      
      if (hasUnreadMessages && !readMarkedRef.current.has(activeChat.id)) {
        readMarkedRef.current.add(activeChat.id);
        await markMessagesAsRead(activeChat.id);
      }
    }, (error) => {
      console.error("Error fetching messages:", error);
    });
    
    return () => unsubscribe();
  }, [activeChat, companyName, user, markMessagesAsRead]);

  // Reset read marker when changing chats
  useEffect(() => {
    if (!activeChat) {
      readMarkedRef.current.clear();
    }
  }, [activeChat]);

  // Get or create a chat
  const getOrCreateChat = useCallback(async (otherUserId, otherUserName) => {
    if (!companyName || !user) {
      showError('Please log in');
      return null;
    }
    
    if (!otherUserId) {
      showError('Invalid user selected');
      return null;
    }
    
    const chatId = getChatId(user.uid, otherUserId);
    const chatRef = doc(db, getCompanyPath(companyName), 'chats', chatId);
    const chatDoc = await getDoc(chatRef);
    
    if (chatDoc.exists()) {
      const chatData = { id: chatDoc.id, ...chatDoc.data() };
      setActiveChat(chatData);
      readMarkedRef.current.delete(chatId);
      return chatData;
    }
    
    const [currentUserDoc, otherUserDoc] = await Promise.all([
      getDoc(getCompanyUserDoc(companyName, user.uid)).catch(() => null),
      getDoc(getCompanyUserDoc(companyName, otherUserId)).catch(() => null)
    ]);
    
    const currentUserData = currentUserDoc?.exists() ? currentUserDoc.data() : {
      name: user.displayName || user.email?.split('@')[0] || 'User',
      role: userRole || 'employee',
      email: user.email || ''
    };
    
    const otherUserData = otherUserDoc?.exists() ? otherUserDoc.data() : {
      name: otherUserName || 'User',
      role: 'employee',
      email: ''
    };
    
    const participants = [user.uid, otherUserId];
    const participantDetails = {
      [user.uid]: {
        name: currentUserData.name,
        role: currentUserData.role,
        email: currentUserData.email,
        avatar: user.photoURL || null
      },
      [otherUserId]: {
        name: otherUserData.name,
        role: otherUserData.role,
        email: otherUserData.email,
        avatar: null
      }
    };
    
    const newChat = {
      participants: participants,
      participantDetails: participantDetails,
      unreadCounts: {
        [user.uid]: 0,
        [otherUserId]: 0
      },
      lastMessage: '',
      lastMessageSenderId: '',
      lastMessageTime: null,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    
    await setDoc(chatRef, newChat);
    const newChatWithId = { id: chatId, ...newChat };
    setActiveChat(newChatWithId);
    return newChatWithId;
  }, [companyName, user, userRole, showError]);

  // Send a message
  const sendMessage = useCallback(async (chatId, text) => {
    if (!text.trim()) {
      showError('Message cannot be empty');
      return false;
    }
    if (!companyName || !user) {
      showError('Please log in');
      return false;
    }
    
    setSendingMessage(true);
    
    try {
      const chatRef = doc(db, getCompanyPath(companyName), 'chats', chatId);
      const chatDoc = await getDoc(chatRef);
      
      if (!chatDoc.exists()) {
        showError('Chat not found');
        return false;
      }
      
      const chatData = chatDoc.data();
      const otherParticipantId = chatData.participants?.find(p => p !== user.uid);
      
      if (!otherParticipantId) {
        showError('Invalid chat participants');
        return false;
      }
      
      const messagesRef = collection(db, getCompanyPath(companyName), 'chats', chatId, 'messages');
      await addDoc(messagesRef, {
        text: text.trim(),
        senderId: user.uid,
        senderName: user.displayName || user.email?.split('@')[0] || 'User',
        timestamp: new Date().toISOString(),
        read: false,
        readAt: null
      });
      
      await updateDoc(chatRef, {
        lastMessage: text.trim(),
        lastMessageSenderId: user.uid,
        lastMessageTime: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        [`unreadCounts.${otherParticipantId}`]: increment(1)
      });
      
      await sendChatNotification(
        otherParticipantId,
        user.displayName || user.email?.split('@')[0] || 'User',
        text,
        chatId
      );
      
      return true;
    } catch (error) {
      console.error("Error sending message:", error);
      showError('Failed to send message');
      return false;
    } finally {
      setSendingMessage(false);
    }
  }, [companyName, user, sendChatNotification, showError]);

  const getUnreadCount = useCallback((chatId) => {
    return unreadCounts[chatId] || 0;
  }, [unreadCounts]);

  const getTotalUnreadCount = useCallback(() => {
    return Object.values(unreadCounts).reduce((a, b) => a + b, 0);
  }, [unreadCounts]);

  const isUserOnline = useCallback((userId) => {
    return onlineUsers[userId] === true;
  }, [onlineUsers]);

  const value = {
    chats,
    activeChat,
    setActiveChat,
    messages,
    sendingMessage,
    loadingChats,
    getOrCreateChat,
    sendMessage,
    getUnreadCount,
    getTotalUnreadCount,
    isUserOnline,
    markMessagesAsRead
  };

  return (
    <ChatContext.Provider value={value}>
      {children}
    </ChatContext.Provider>
  );
};
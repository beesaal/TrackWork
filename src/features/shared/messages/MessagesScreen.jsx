// src/features/shared/messages/MessagesScreen.jsx
import React, { useState, useEffect } from 'react';
import ChatList from '@/shared/components/chat/ChatList';
import ChatWindow from '@/shared/components/chat/ChatWindow';

const MessagesScreen = () => {
  const [isMobileView, setIsMobileView] = useState(false);
  const [showChatList, setShowChatList] = useState(true);

  useEffect(() => {
    const checkMobile = () => {
      const isMobile = window.innerWidth < 1024;
      setIsMobileView(isMobile);
      if (isMobile) setShowChatList(true);
    };
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  const handleSelectChat = () => {
    if (isMobileView) setShowChatList(false);
  };

  const handleBackToList = () => {
    if (isMobileView) setShowChatList(true);
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-3xl font-bold gradient-text">Messages</h1>
        <p className="text-white/60 mt-1">Chat with your team</p>
      </div>
      <div className="glass-effect rounded-2xl overflow-hidden h-[calc(100dvh-200px)] min-h-[500px]">
        <div className="flex h-full">
          <div className={`${isMobileView && !showChatList ? 'hidden' : 'block'} w-full lg:w-80 border-r border-white/10 bg-white/5`}>
            <ChatList onCloseMobile={handleSelectChat} />
          </div>
          <div className={`${isMobileView && showChatList ? 'hidden' : 'block'} flex-1`}>
            <ChatWindow onCloseMobile={handleBackToList} />
          </div>
        </div>
      </div>
    </div>
  );
};

export default MessagesScreen;
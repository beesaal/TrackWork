import React, { useState, useRef, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Send, ArrowLeft, User, Phone, MoreVertical, Loader } from 'lucide-react';
import { useAuth } from '@/core/auth/AuthContext';
import { useChat } from '@/core/chat/ChatContext';

const ChatWindow = ({ onCloseMobile }) => {
  const { user } = useAuth();
  const { activeChat, messages, sendMessage, sendingMessage } = useChat();
  const [newMessage, setNewMessage] = useState('');
  const messagesEndRef = useRef(null);
  const messagesContainerRef = useRef(null);

  const otherParticipantId = activeChat?.participants?.find(p => p !== user?.uid);
  const otherParticipant = activeChat?.participantDetails?.[otherParticipantId] || {};
  const otherParticipantName = otherParticipant.name || 'Unknown User';

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const scrollToBottom = () => {
    setTimeout(() => {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, 100);
  };

  const handleSend = async (e) => {
    e.preventDefault();
    if (!newMessage.trim() || sendingMessage || !activeChat) return;
    
    const messageText = newMessage.trim();
    setNewMessage('');
    
    const success = await sendMessage(activeChat.id, messageText);
    if (!success) {
      setNewMessage(messageText);
    }
    scrollToBottom();
  };

  const formatTime = (timestamp) => {
    if (!timestamp) return '';
    const date = new Date(timestamp);
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  const formatDate = (timestamp) => {
    if (!timestamp) return '';
    const date = new Date(timestamp);
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);
    
    if (date.toDateString() === today.toDateString()) return 'Today';
    if (date.toDateString() === yesterday.toDateString()) return 'Yesterday';
    return date.toLocaleDateString();
  };

  const groupedMessages = () => {
    const groups = {};
    messages.forEach(msg => {
      const date = formatDate(msg.timestamp);
      if (!groups[date]) groups[date] = [];
      groups[date].push(msg);
    });
    return groups;
  };

  if (!activeChat) {
    return (
      <div className="h-full flex items-center justify-center">
        <div className="text-center">
          <div className="w-20 h-20 mx-auto mb-4 rounded-full bg-white/5 flex items-center justify-center">
            <User className="w-10 h-10 text-white/20" />
          </div>
          <p className="text-white/60">Select a chat to start messaging</p>
          <p className="text-sm text-white/40 mt-1">Click on a team member to start a conversation</p>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col">
      {/* Chat Header */}
      <div className="p-4 border-b border-white/10 bg-white/5 flex items-center gap-3">
        <button
          onClick={onCloseMobile}
          className="lg:hidden p-2 rounded-lg hover:bg-white/10 transition-colors"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        
        {/* Avatar */}
        <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-500 to-purple-500 flex items-center justify-center text-white font-semibold text-lg">
          {otherParticipantName.charAt(0).toUpperCase()}
        </div>
        
        {/* Member Info */}
        <div className="flex-1">
          <h3 className="font-semibold">{otherParticipantName}</h3>
          <p className="text-xs text-white/40">
            {otherParticipant.role === 'admin' ? 'Administrator' : 'Team Member'}
          </p>
        </div>
        
        {/* Action Buttons */}
        <div className="flex gap-2">
          <button className="p-2 rounded-lg hover:bg-white/10 transition-colors" title="Call">
            <Phone className="w-4 h-4 text-white/60" />
          </button>
          <button className="p-2 rounded-lg hover:bg-white/10 transition-colors" title="More">
            <MoreVertical className="w-4 h-4 text-white/60" />
          </button>
        </div>
      </div>

      {/* Messages Area */}
      <div 
        ref={messagesContainerRef}
        className="flex-1 overflow-y-auto p-4 space-y-4"
      >
        {Object.entries(groupedMessages()).map(([date, dateMessages]) => (
          <div key={date} className="space-y-3">
            <div className="flex justify-center">
              <span className="text-xs px-3 py-1 rounded-full bg-white/10 text-white/40">
                {date}
              </span>
            </div>
            {dateMessages.map((message, idx) => {
              const isOwn = message.senderId === user?.uid;
              return (
                <motion.div
                  key={message.id || idx}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: Math.min(idx * 0.05, 0.5) }}
                  className={`flex ${isOwn ? 'justify-end' : 'justify-start'}`}
                >
                  <div className={`max-w-[70%] ${isOwn ? 'items-end' : 'items-start'}`}>
                    {/* Sender Name */}
                    {!isOwn && (
                      <p className="text-xs text-white/40 mb-1 ml-2">
                        {message.senderName}
                      </p>
                    )}
                    
                    {/* Message Bubble */}
                    <div className={`rounded-2xl px-4 py-2 ${
                      isOwn 
                        ? 'bg-blue-600 text-white rounded-br-sm' 
                        : 'bg-white/10 text-white rounded-bl-sm'
                    }`}>
                      <p className="text-sm break-words whitespace-pre-wrap">{message.text}</p>
                    </div>
                    
                    {/* Timestamp & Read Status */}
                    <div className="flex items-center gap-1 mt-1">
                      <span className="text-xs text-white/40">
                        {formatTime(message.timestamp)}
                      </span>
                      {isOwn && message.read && (
                        <span className="text-xs text-emerald-400">✓✓ Read</span>
                      )}
                      {isOwn && !message.read && (
                        <span className="text-xs text-white/40">✓ Sent</span>
                      )}
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </div>
        ))}
        
        {/* Loading indicator while sending */}
        {sendingMessage && (
          <div className="flex justify-end">
            <div className="bg-white/10 rounded-2xl px-4 py-2">
              <div className="flex gap-1">
                <div className="w-2 h-2 bg-white/40 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                <div className="w-2 h-2 bg-white/40 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                <div className="w-2 h-2 bg-white/40 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
              </div>
            </div>
          </div>
        )}
        
        <div ref={messagesEndRef} />
      </div>

      {/* Message Input */}
      <form onSubmit={handleSend} className="p-4 border-t border-white/10 bg-white/5">
        <div className="flex gap-2">
          <input
            type="text"
            value={newMessage}
            onChange={(e) => setNewMessage(e.target.value)}
            placeholder={`Message ${otherParticipantName}...`}
            className="flex-1 px-4 py-2 bg-white/10 border border-white/20 rounded-lg focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 text-white placeholder-white/40 transition-all"
            disabled={sendingMessage}
          />
          <button
            type="submit"
            disabled={!newMessage.trim() || sendingMessage}
            className="px-5 py-2 bg-blue-600 hover:bg-blue-700 rounded-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
          >
            {sendingMessage ? (
              <Loader className="w-4 h-4 animate-spin" />
            ) : (
              <Send className="w-4 h-4" />
            )}
            <span className="hidden sm:inline">Send</span>
          </button>
        </div>
      </form>
    </div>
  );
};

export default ChatWindow;
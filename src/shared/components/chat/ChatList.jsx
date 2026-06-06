import React, { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import { MessageCircle, Users, Loader } from 'lucide-react';
import { collection, getDocs } from 'firebase/firestore';
import { db } from '@/services/firebase/config';
import { useAuth } from '@/core/auth/AuthContext';
import { useChat } from '@/core/chat/ChatContext';
import { useNotification } from '@/core/notifications/useNotification';
import { getCompanyUsersRef } from '@/shared/utils/firestorePaths';
import SearchBar from '@/shared/components/common/SearchBar';

const ChatList = ({ onCloseMobile }) => {
  const { user, companyName, userRole } = useAuth();
  const { chats, getOrCreateChat, isUserOnline, loadingChats } = useChat();
  const { showError } = useNotification();
  
  const [teamMembers, setTeamMembers] = useState([]);
  const [filteredMembers, setFilteredMembers] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loadingMembers, setLoadingMembers] = useState(true);

  const getChatForParticipant = useCallback((participantId) => {
    return chats.find(chat => chat.participants?.includes(participantId));
  }, [chats]);

  const getUnreadCountForMember = useCallback((memberId) => {
    const chat = getChatForParticipant(memberId);
    if (!chat) return 0;
    return chat.unreadCounts?.[user?.uid] || 0;
  }, [getChatForParticipant, user]);

  useEffect(() => {
    if (!companyName) return;
    
    let isMounted = true;
    
    const fetchMembers = async () => {
      try {
        setLoadingMembers(true);
        const usersRef = getCompanyUsersRef(companyName);
        const snapshot = await getDocs(usersRef);
        
        if (!isMounted) return;
        
        const members = snapshot.docs
          .map(doc => ({ id: doc.id, ...doc.data() }))
          .filter(m => m.id !== user?.uid)
          .sort((a, b) => (a.name || '').localeCompare(b.name || ''));
        
        setTeamMembers(members);
        setFilteredMembers(members);
      } catch (error) {
        console.error('Error fetching members:', error);
        if (isMounted) {
          setTeamMembers([]);
          setFilteredMembers([]);
        }
      } finally {
        if (isMounted) {
          setLoadingMembers(false);
        }
      }
    };
    
    fetchMembers();
    
    return () => {
      isMounted = false;
    };
  }, [companyName, user]);

  const handleSearch = useCallback((query) => {
    setSearchQuery(query);
    if (!query) {
      setFilteredMembers(teamMembers);
    } else {
      const filtered = teamMembers.filter(m =>
        m.name?.toLowerCase().includes(query.toLowerCase()) ||
        m.email?.toLowerCase().includes(query.toLowerCase())
      );
      setFilteredMembers(filtered);
    }
  }, [teamMembers]);

  const handleStartChat = useCallback(async (member) => {
    if (!member || !member.id) {
      showError('Invalid user selected');
      return;
    }
    
    try {
      await getOrCreateChat(member.id, member.name || member.email);
      if (onCloseMobile) onCloseMobile();
    } catch (error) {
      showError('Failed to start chat. Please try again.');
    }
  }, [getOrCreateChat, onCloseMobile, showError]);

  const formatTimestamp = useCallback((ts) => {
    if (!ts) return '';
    const date = new Date(ts);
    const now = new Date();
    const diff = Math.floor((now - date) / 60000);
    if (diff < 1) return 'Just now';
    if (diff < 60) return `${diff}m`;
    if (diff < 1440) return `${Math.floor(diff / 60)}h`;
    return `${Math.floor(diff / 1440)}d`;
  }, []);

  const getInitials = useCallback((name) => {
    if (!name) return 'U';
    return name.charAt(0).toUpperCase();
  }, []);

  const getRoleBadge = useCallback((role) => {
    return role === 'admin'
      ? 'bg-purple-500/20 text-purple-400'
      : 'bg-emerald-500/20 text-emerald-400';
  }, []);

  if (loadingMembers || loadingChats) {
    return (
      <div className="h-full flex items-center justify-center">
        <div className="text-center">
          <Loader className="w-8 h-8 text-blue-400 animate-spin mx-auto mb-3" />
          <p className="text-white/40 text-sm">Loading messages...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col">
      <div className="p-4 border-b border-white/10 bg-white/5">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-lg font-semibold flex items-center gap-2">
            <MessageCircle className="w-5 h-5 text-blue-400" />
            Messages
            {teamMembers.length > 0 && (
              <span className="text-xs text-white/40">({teamMembers.length})</span>
            )}
          </h2>
        </div>
        <SearchBar
          onSearch={handleSearch}
          placeholder="Search team members..."
          className="w-full"
        />
      </div>

      <div className="flex-1 overflow-y-auto">
        {filteredMembers.length === 0 ? (
          <div className="text-center py-12">
            <Users className="w-12 h-12 text-white/20 mx-auto mb-3" />
            <p className="text-white/60">No team members found</p>
            {userRole === 'admin' && (
              <p className="text-sm text-white/40 mt-1">Add employees in User Management</p>
            )}
          </div>
        ) : (
          <div className="divide-y divide-white/10">
            {filteredMembers.map((member, index) => {
              const unreadCount = getUnreadCountForMember(member.id);
              const existingChat = getChatForParticipant(member.id);
              const isOnline = isUserOnline(member.id);

              return (
                <motion.button
                  key={member.id}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: Math.min(index * 0.03, 0.5) }}
                  onClick={() => handleStartChat(member)}
                  className="w-full flex items-center gap-3 p-4 hover:bg-white/5 transition-all text-left relative group"
                >
                  <div className="relative flex-shrink-0">
                    <div className="w-12 h-12 rounded-full bg-gradient-to-br from-blue-500 to-purple-500 flex items-center justify-center text-white font-semibold text-lg">
                      {getInitials(member.name || member.email)}
                    </div>
                    {isOnline && (
                      <div className="absolute bottom-0 right-0 w-3.5 h-3.5 rounded-full bg-emerald-500 border-2 border-gray-900 animate-pulse" />
                    )}
                    {unreadCount > 0 && (
                      <div className="absolute -top-1 -right-1 min-w-[20px] h-5 rounded-full bg-red-500 text-white text-xs flex items-center justify-center px-1 shadow-lg ring-2 ring-gray-900">
                        {unreadCount > 9 ? '9+' : unreadCount}
                      </div>
                    )}
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between mb-1 flex-wrap gap-1">
                      <div className="flex items-center gap-2 min-w-0">
                        <p className="font-medium truncate">{member.name || 'Unknown'}</p>
                        <span className={`text-xs px-1.5 py-0.5 rounded-full flex-shrink-0 ${getRoleBadge(member.role)}`}>
                          {member.role === 'admin' ? 'Admin' : 'Member'}
                        </span>
                      </div>
                      {existingChat && existingChat.lastMessageTime && (
                        <span className="text-xs text-white/40 flex-shrink-0">
                          {formatTimestamp(existingChat.lastMessageTime)}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center justify-between">
                      <p className="text-sm text-white/60 truncate">
                        {existingChat?.lastMessage
                          ? `${existingChat.lastMessageSenderId === user?.uid ? 'You: ' : ''}${existingChat.lastMessage.substring(0, 40)}${existingChat.lastMessage.length > 40 ? '...' : ''}`
                          : 'Click to start chatting'}
                      </p>
                    </div>
                  </div>
                </motion.button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default ChatList;
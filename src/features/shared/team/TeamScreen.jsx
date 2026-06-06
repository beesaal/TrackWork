import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { collection, getDocs } from 'firebase/firestore';
import { db } from '@/services/firebase/config';
import { useAuth } from '@/core/auth/AuthContext';
import { useChat } from '@/core/chat/ChatContext';
import { getCompanyUsersRef } from '@/shared/utils/firestorePaths';
import { Users, Mail, Search, MessageCircle, X, Calendar } from 'lucide-react';
import SearchBar from '@/shared/components/common/SearchBar';
import LoadingSpinner from '@/shared/components/ui/LoadingSpinner';
import Button from '@/shared/components/ui/Button';

const TeamScreen = () => {
  const { companyName, user } = useAuth();
  const { getOrCreateChat } = useChat();
  const navigate = useNavigate();
  const [members, setMembers] = useState([]);
  const [filteredMembers, setFilteredMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedMember, setSelectedMember] = useState(null);

  useEffect(() => {
    if (companyName) {
      fetchMembers();
    }
  }, [companyName]);

  const fetchMembers = async () => {
    if (!companyName) {
      setLoading(false);
      return;
    }
    
    try {
      const usersRef = getCompanyUsersRef(companyName);
      const snapshot = await getDocs(usersRef);
      const membersData = snapshot.docs
        .map(doc => ({ id: doc.id, ...doc.data() }))
        .filter(m => m.id !== user?.uid);
      setMembers(membersData);
      setFilteredMembers(membersData);
    } catch (error) {
      console.error('Error fetching members:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = (query) => {
    if (!query) {
      setFilteredMembers(members);
    } else {
      const filtered = members.filter(m => 
        m.name?.toLowerCase().includes(query.toLowerCase()) || 
        m.email?.toLowerCase().includes(query.toLowerCase())
      );
      setFilteredMembers(filtered);
    }
  };

  const handleSendMessage = async (e, member) => {
    e.stopPropagation();
    await getOrCreateChat(member.id, member.name);
    navigate('/messages');
  };

  const getRoleBadge = (role) => {
    return role === 'admin' 
      ? 'bg-purple-500/20 text-purple-400' 
      : 'bg-emerald-500/20 text-emerald-400';
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-96">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold gradient-text">Team</h1>
          <p className="text-white/60 mt-1">Connect with team members</p>
        </div>
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/5">
          <Users className="w-4 h-4" />
          <span className="text-sm">{filteredMembers.length} members</span>
        </div>
      </div>

      <SearchBar onSearch={handleSearch} placeholder="Search team members..." />

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredMembers.map((member, idx) => (
          <motion.div
            key={member.id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: idx * 0.05 }}
            onClick={() => setSelectedMember(member)}
            className="glass-effect rounded-xl p-6 card-hover cursor-pointer relative group"
          >
            <button
              onClick={(e) => handleSendMessage(e, member)}
              className="absolute top-4 right-4 p-2 rounded-lg bg-blue-600/20 hover:bg-blue-600/30 transition-all opacity-0 group-hover:opacity-100"
              title="Send Message"
            >
              <MessageCircle className="w-4 h-4 text-blue-400" />
            </button>

            <div className="flex items-start justify-between mb-4">
              <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-blue-500 to-purple-500 flex items-center justify-center text-white text-xl font-bold">
                {member.name?.[0] || member.email?.[0] || 'U'}
              </div>
              <span className={`px-2 py-1 rounded-full text-xs font-medium ${getRoleBadge(member.role)}`}>
                {member.role || 'employee'}
              </span>
            </div>

            <h3 className="text-lg font-semibold">{member.name || 'Unknown'}</h3>
            
            <div className="space-y-2 text-sm mt-3">
              <div className="flex items-center gap-2 text-white/60">
                <Mail className="w-4 h-4" />
                <span className="truncate">{member.email}</span>
              </div>
            </div>

            <div className="mt-4 pt-3 border-t border-white/10">
              <div className="flex justify-between text-xs">
                <span className="text-white/40">Joined</span>
                <span className="text-white/60">
                  {member.createdAt ? new Date(member.createdAt).toLocaleDateString() : 'Recently'}
                </span>
              </div>
            </div>
          </motion.div>
        ))}
      </div>

      {/* Member Details Modal */}
      {selectedMember && (
        <>
          <div className="fixed inset-0 bg-black/80 z-50" onClick={() => setSelectedMember(null)} />
          <div className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-50 w-full max-w-md">
            <div className="glass-effect rounded-2xl overflow-hidden">
              <div className="bg-gradient-to-r from-blue-600/20 to-purple-600/20 p-6 text-center relative">
                <button
                  onClick={() => setSelectedMember(null)}
                  className="absolute top-4 right-4 text-white/60 hover:text-white"
                >
                  <X className="w-5 h-5" />
                </button>
                <div className="w-24 h-24 mx-auto rounded-full bg-gradient-to-br from-blue-500 to-purple-500 flex items-center justify-center text-white text-3xl font-bold">
                  {selectedMember.name?.[0] || selectedMember.email?.[0] || 'U'}
                </div>
                <h2 className="text-xl font-bold mt-3">{selectedMember.name}</h2>
                <p className="text-white/60">{selectedMember.role}</p>
                <Button
                  onClick={() => {
                    getOrCreateChat(selectedMember.id, selectedMember.name);
                    navigate('/messages');
                    setSelectedMember(null);
                  }}
                  className="mt-3 mx-auto"
                >
                  <MessageCircle className="w-4 h-4" />
                  Send Message
                </Button>
              </div>
              <div className="p-6 space-y-4">
                <div className="flex items-center gap-3">
                  <Mail className="w-5 h-5 text-white/60" />
                  <div>
                    <p className="text-xs text-white/40">Email</p>
                    <p>{selectedMember.email}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <Calendar className="w-5 h-5 text-white/60" />
                  <div>
                    <p className="text-xs text-white/40">Member Since</p>
                    <p>{selectedMember.createdAt ? new Date(selectedMember.createdAt).toLocaleDateString() : 'Recently'}</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default TeamScreen;
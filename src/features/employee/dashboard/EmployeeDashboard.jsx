import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/core/auth/AuthContext';
import { useTasks } from '@/core/tasks/TaskContext';
import { useChat } from '@/core/chat/ChatContext';
import { motion } from 'framer-motion';
import { CheckCircle, Clock, Eye, XCircle, Target, Award, ClipboardList, MessageCircle } from 'lucide-react';

const EmployeeDashboard = () => {
  const { user } = useAuth();
  const { tasks, loading } = useTasks();
  const { getTotalUnreadCount } = useChat();
  const navigate = useNavigate();
  const [totalUnreadMessages, setTotalUnreadMessages] = useState(0);

  const stats = {
    pending: tasks.filter(t => t.status === 'pending').length,
    submitted: tasks.filter(t => t.status === 'submitted').length,
    approved: tasks.filter(t => t.status === 'approved').length,
    rejected: tasks.filter(t => t.status === 'rejected').length,
    completionRate: tasks.length > 0 ? Math.round((tasks.filter(t => t.status === 'approved').length / tasks.length) * 100) : 0
  };

  // Get unread messages count
  useEffect(() => {
    const updateUnreadCount = () => {
      const total = getTotalUnreadCount();
      setTotalUnreadMessages(total);
    };
    updateUnreadCount();
    const interval = setInterval(updateUnreadCount, 3000);
    return () => clearInterval(interval);
  }, [getTotalUnreadCount]);

  const statCards = [
    { title: 'Pending', value: stats.pending, icon: Clock, color: 'from-blue-500 to-cyan-500', bgColor: 'bg-blue-500/10', borderColor: 'border-blue-500/30', onClick: () => navigate('/tasks') },
    { title: 'Under Review', value: stats.submitted, icon: Eye, color: 'from-purple-500 to-pink-500', bgColor: 'bg-purple-500/10', borderColor: 'border-purple-500/30', onClick: () => navigate('/tasks') },
    { title: 'Approved', value: stats.approved, icon: CheckCircle, color: 'from-emerald-500 to-teal-500', bgColor: 'bg-emerald-500/10', borderColor: 'border-emerald-500/30', onClick: () => navigate('/tasks') },
    { title: 'Needs Revision', value: stats.rejected, icon: XCircle, color: 'from-red-500 to-orange-500', bgColor: 'bg-red-500/10', borderColor: 'border-red-500/30', onClick: () => navigate('/tasks') },
  ];

  if (loading) {
    return (
      <div className="flex justify-center items-center h-96">
        <div className="w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-fade-in pb-8">
      {/* Welcome Section - Fixed Layout */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-blue-600/20 via-purple-600/20 to-pink-600/20 p-6 md:p-8">
        {/* Chat Icon Button */}
        <button
          onClick={() => navigate('/messages')}
          className="absolute top-4 right-4 z-20 p-2 rounded-lg bg-white/10 hover:bg-white/20 transition-all duration-200 backdrop-blur-sm"
          title="Messages"
        >
          <MessageCircle className="w-5 h-5 text-white" />
          {totalUnreadMessages > 0 && (
            <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] bg-red-500 rounded-full text-[10px] flex items-center justify-center px-1">
              {totalUnreadMessages > 9 ? '9+' : totalUnreadMessages}
            </span>
          )}
        </button>

        <div className="relative z-10">
          <h1 className="text-2xl md:text-3xl font-bold">
            Welcome back,{' '}
            <span className="gradient-text">
              {user?.displayName?.split(' ')[0] || 'Employee'}!
            </span>
          </h1>
          <p className="text-white/60 mt-2 text-sm md:text-base">
            Here's your task summary.
          </p>
          
          {/* Stats Summary Chips */}
          <div className="flex flex-wrap gap-3 mt-4">
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-500/20">
              <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <span className="text-xs md:text-sm text-emerald-400">
                {stats.approved} completed
              </span>
            </div>
            {stats.submitted > 0 && (
              <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-purple-500/20">
                <div className="w-2 h-2 rounded-full bg-purple-400 animate-pulse" />
                <span className="text-xs md:text-sm text-purple-400">
                  {stats.submitted} under review
                </span>
              </div>
            )}
            {stats.pending > 0 && (
              <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-blue-500/20">
                <div className="w-2 h-2 rounded-full bg-blue-400" />
                <span className="text-xs md:text-sm text-blue-400">
                  {stats.pending} pending
                </span>
              </div>
            )}
            {stats.rejected > 0 && (
              <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-red-500/20">
                <div className="w-2 h-2 rounded-full bg-red-400" />
                <span className="text-xs md:text-sm text-red-400">
                  {stats.rejected} need revision
                </span>
              </div>
            )}
          </div>
        </div>
        
        {/* Decorative Elements */}
        <div className="absolute top-0 right-0 w-32 h-32 bg-blue-500/10 rounded-full blur-2xl" />
        <div className="absolute bottom-0 left-0 w-40 h-40 bg-purple-500/10 rounded-full blur-2xl" />
      </div>

      {/* Stats Cards Grid - Fixed Layout */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6">
        {statCards.map((stat, idx) => (
          <motion.div
            key={stat.title}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: idx * 0.1 }}
            onClick={stat.onClick}
            className={`${stat.bgColor} backdrop-blur-sm rounded-xl p-5 card-hover cursor-pointer border ${stat.borderColor} hover:scale-105 transition-all duration-300`}
          >
            <div className="flex items-center justify-between mb-3">
              <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${stat.color} flex items-center justify-center shadow-lg`}>
                <stat.icon className="w-5 h-5 text-white" />
              </div>
              <span className="text-3xl md:text-4xl font-bold text-white">{stat.value}</span>
            </div>
            <p className="text-white/70 text-sm md:text-base font-medium">{stat.title}</p>
          </motion.div>
        ))}
      </div>

      {/* Progress Card - Fixed Layout */}
      {tasks.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          onClick={() => navigate('/tasks')}
          className="glass-effect rounded-xl p-5 md:p-6 bg-gradient-to-r from-amber-500/10 to-orange-500/10 cursor-pointer hover:scale-[1.01] transition-all duration-300"
        >
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-amber-500/20 flex items-center justify-center flex-shrink-0">
              <Award className="w-6 h-6 text-amber-400" />
            </div>
            <div className="flex-1">
              <h4 className="font-semibold text-lg">Great Progress!</h4>
              <p className="text-sm text-white/60">
                You've completed {stats.approved} out of {tasks.length} tasks.
                {stats.submitted > 0 && ` ${stats.submitted} ${stats.submitted === 1 ? 'task is' : 'tasks are'} under review.`}
                {stats.pending > 0 && ` ${stats.pending} ${stats.pending === 1 ? 'task' : 'tasks'} waiting.`}
              </p>
            </div>
            <div className="flex items-center gap-3 flex-shrink-0">
              <div className="relative w-16 h-16">
                <svg className="w-16 h-16 transform -rotate-90">
                  <circle
                    cx="32"
                    cy="32"
                    r="28"
                    stroke="currentColor"
                    strokeWidth="4"
                    fill="none"
                    className="text-white/10"
                  />
                  <circle
                    cx="32"
                    cy="32"
                    r="28"
                    stroke="currentColor"
                    strokeWidth="4"
                    fill="none"
                    strokeDasharray={`${2 * Math.PI * 28}`}
                    strokeDashoffset={`${2 * Math.PI * 28 * (1 - stats.completionRate / 100)}`}
                    className="text-amber-400"
                  />
                </svg>
                <span className="absolute inset-0 flex items-center justify-center text-sm font-bold text-amber-400">
                  {stats.completionRate}%
                </span>
              </div>
              <span className="text-white/60 text-sm hidden sm:inline">Completion Rate</span>
            </div>
          </div>
          
          {/* Progress Bar for Mobile */}
          <div className="mt-4 sm:hidden">
            <div className="flex justify-between text-xs text-white/60 mb-1">
              <span>Progress</span>
              <span>{stats.completionRate}%</span>
            </div>
            <div className="w-full h-2 bg-white/10 rounded-full overflow-hidden">
              <div 
                className="h-full bg-gradient-to-r from-amber-500 to-orange-500 rounded-full transition-all duration-500"
                style={{ width: `${stats.completionRate}%` }}
              />
            </div>
          </div>
        </motion.div>
      )}

      {/* Empty State - When no tasks */}
      {tasks.length === 0 && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center py-12 glass-effect rounded-xl"
        >
          <div className="w-20 h-20 mx-auto mb-4 rounded-full bg-white/5 flex items-center justify-center">
            <ClipboardList className="w-10 h-10 text-white/20" />
          </div>
          <h3 className="text-lg font-semibold text-white mb-2">No tasks yet</h3>
          <p className="text-white/60 text-sm">
            When your admin assigns tasks, they'll appear here.
          </p>
        </motion.div>
      )}
    </div>
  );
};

export default EmployeeDashboard;
import { getCompanyUsersRef } from '@/shared/utils/firestorePaths';
import { collection, getDocs, query, where } from 'firebase/firestore';
import { db } from '@/services/firebase/config';
import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/core/auth/AuthContext';
import { useTasks } from '@/core/tasks/TaskContext';
import { useChat } from '@/core/chat/ChatContext';
import { Users, ClipboardList, CheckCircle, Clock, Plus, Activity, MessageCircle, TrendingUp, AlertCircle } from 'lucide-react';
import { LineChart, Line, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import CreateTaskWizard from '@/shared/components/tasks/CreateTaskWizard';
import PendingReviews from '@/shared/components/admin/PendingReviews';

const AdminDashboard = () => {
  const { user, companyName } = useAuth();
  const { tasks, stats, loading } = useTasks();
  const { getTotalUnreadCount } = useChat();
  const navigate = useNavigate();
  const [showCreateTaskModal, setShowCreateTaskModal] = useState(false);
  const [activeTab, setActiveTab] = useState('overview');
  const [employees, setEmployees] = useState([]);
  const [totalUnreadMessages, setTotalUnreadMessages] = useState(0);

  useEffect(() => {
    if (companyName) {
      const fetchEmployees = async () => {
        const usersRef = getCompanyUsersRef(companyName);
        const q = query(usersRef, where('role', '==', 'employee'));
        const snapshot = await getDocs(q);
        setEmployees(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
      };
      fetchEmployees();
    }
  }, [companyName]);

  // Get unread messages count from ChatContext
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
    { title: 'Total Users', value: employees.length + 1, icon: Users, color: 'from-blue-500 to-cyan-500', bgColor: 'bg-blue-500/10', borderColor: 'border-blue-500/30' },
    { title: 'Total Tasks', value: tasks.length, icon: ClipboardList, color: 'from-purple-500 to-pink-500', bgColor: 'bg-purple-500/10', borderColor: 'border-purple-500/30' },
    { title: 'Completed', value: stats.approved, icon: CheckCircle, color: 'from-emerald-500 to-teal-500', bgColor: 'bg-emerald-500/10', borderColor: 'border-emerald-500/30' },
    { title: 'Pending Review', value: stats.submitted, icon: Clock, color: 'from-amber-500 to-orange-500', bgColor: 'bg-amber-500/10', borderColor: 'border-amber-500/30' },
  ];

  const chartData = [
    { name: 'Mon', tasks: 12, completed: 8 },
    { name: 'Tue', tasks: 15, completed: 10 },
    { name: 'Wed', tasks: 18, completed: 14 },
    { name: 'Thu', tasks: 14, completed: 11 },
    { name: 'Fri', tasks: 20, completed: 16 },
    { name: 'Sat', tasks: 8, completed: 6 },
    { name: 'Sun', tasks: 5, completed: 4 },
  ];

  const pieData = [
    { name: 'Completed', value: stats.approved, color: '#10b981' },
    { name: 'Pending', value: stats.pending, color: '#f59e0b' },
    { name: 'Under Review', value: stats.submitted, color: '#8b5cf6' },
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
      {/* Header Section - Fixed Layout */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold gradient-text">Dashboard</h1>
          <p className="text-white/60 mt-1 text-sm md:text-base">
            Welcome back, {user?.displayName || 'Admin'}!
          </p>
        </div>
        <div className="flex items-center gap-3">
          {/* Messages Bell Icon */}
          <button
            onClick={() => navigate('/messages')}
            className="relative p-2 glass-effect rounded-lg hover:bg-white/10 transition-colors"
            title="Messages"
          >
            <MessageCircle className="w-5 h-5" />
            {totalUnreadMessages > 0 && (
              <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] bg-red-500 rounded-full text-[10px] flex items-center justify-center px-1">
                {totalUnreadMessages > 9 ? '9+' : totalUnreadMessages}
              </span>
            )}
          </button>
          
          {/* Create Task Button */}
          <button
            onClick={() => setShowCreateTaskModal(true)}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 rounded-lg flex items-center gap-2 transition-colors text-sm md:text-base"
          >
            <Plus className="w-4 h-4 md:w-5 md:h-5" />
            <span className="hidden sm:inline">Create Task</span>
          </button>
        </div>
      </div>

      {/* Stats Grid - Fixed Layout */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6">
        {statCards.map((stat, idx) => (
          <motion.div
            key={stat.title}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: idx * 0.1 }}
            className={`${stat.bgColor} backdrop-blur-sm rounded-xl p-5 card-hover border ${stat.borderColor}`}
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

      {/* Tabs - Fixed Layout */}
      <div className="border-b border-white/10">
        <div className="flex gap-6">
          <button
            onClick={() => setActiveTab('overview')}
            className={`pb-3 px-1 transition-all duration-200 text-sm md:text-base ${
              activeTab === 'overview' 
                ? 'text-white border-b-2 border-blue-500' 
                : 'text-white/60 hover:text-white/80'
            }`}
          >
            Overview
          </button>
          <button
            onClick={() => setActiveTab('pending')}
            className={`pb-3 px-1 transition-all duration-200 text-sm md:text-base ${
              activeTab === 'pending' 
                ? 'text-white border-b-2 border-blue-500' 
                : 'text-white/60 hover:text-white/80'
            }`}
          >
            Pending Reviews
            {stats.submitted > 0 && (
              <span className="ml-2 px-1.5 py-0.5 text-xs rounded-full bg-amber-500/20 text-amber-400">
                {stats.submitted}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* Overview Tab Content */}
      {activeTab === 'overview' && (
        <>
          {/* Charts Row - Fixed Layout */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
              className="glass-effect rounded-xl p-4 md:p-6"
            >
              <h3 className="font-semibold mb-4 text-white/90">Weekly Activity</h3>
              <div className="h-64 md:h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={chartData}>
                    <defs>
                      <linearGradient id="colorTasks" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.8}/>
                        <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                      </linearGradient>
                      <linearGradient id="colorCompleted" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#10b981" stopOpacity={0.8}/>
                        <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#ffffff10" />
                    <XAxis dataKey="name" stroke="#ffffff60" tick={{ fontSize: 12 }} />
                    <YAxis stroke="#ffffff60" tick={{ fontSize: 12 }} />
                    <Tooltip 
                      contentStyle={{ background: '#1e293b', border: 'none', borderRadius: '8px', color: '#fff' }}
                      labelStyle={{ color: '#fff' }}
                    />
                    <Area type="monotone" dataKey="tasks" stroke="#3b82f6" fill="url(#colorTasks)" name="Tasks Assigned" />
                    <Area type="monotone" dataKey="completed" stroke="#10b981" fill="url(#colorCompleted)" name="Tasks Completed" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4 }}
              className="glass-effect rounded-xl p-4 md:p-6"
            >
              <h3 className="font-semibold mb-4 text-white/90">Task Distribution</h3>
              <div className="h-64 md:h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={pieData}
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={90}
                      paddingAngle={5}
                      dataKey="value"
                      label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                      labelLine={false}
                    >
                      {pieData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip 
                      contentStyle={{ background: '#1e293b', border: 'none', borderRadius: '8px' }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="flex flex-wrap justify-center gap-4 mt-4">
                {pieData.map((item) => (
                  <div key={item.name} className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded-full" style={{ background: item.color }} />
                    <span className="text-sm text-white/60">
                      {item.name} ({item.value})
                    </span>
                  </div>
                ))}
              </div>
            </motion.div>
          </div>

          {/* Recent Activity - Fixed Layout */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5 }}
            className="glass-effect rounded-xl overflow-hidden"
          >
            <div className="p-5 md:p-6 border-b border-white/10">
              <h3 className="font-semibold text-white/90 flex items-center gap-2">
                <Activity className="w-5 h-5 text-blue-400" />
                Recent Activity
              </h3>
            </div>
            <div className="divide-y divide-white/10">
              {tasks.slice(0, 5).length === 0 ? (
                <div className="p-8 text-center text-white/40">
                  <Activity className="w-12 h-12 mx-auto mb-3 opacity-50" />
                  <p>No recent activity</p>
                </div>
              ) : (
                tasks.slice(0, 5).map((task) => (
                  <div key={task.id} className="p-4 md:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-white/5 transition-colors">
                    <div className="flex-1">
                      <p className="font-medium text-white/90">{task.title}</p>
                      <p className="text-xs text-white/40 mt-1">
                        Created {new Date(task.createdAt).toLocaleDateString()}
                      </p>
                    </div>
                    <span className={`text-xs px-3 py-1.5 rounded-full text-center w-fit ${
                      task.status === 'approved' ? 'bg-emerald-500/20 text-emerald-400' : 
                      task.status === 'submitted' ? 'bg-purple-500/20 text-purple-400' : 
                      task.status === 'rejected' ? 'bg-red-500/20 text-red-400' :
                      'bg-amber-500/20 text-amber-400'
                    }`}>
                      {task.status === 'approved' ? '✓ Approved' : 
                       task.status === 'submitted' ? '⏳ Under Review' : 
                       task.status === 'rejected' ? '✗ Needs Revision' :
                       '○ Pending'}
                    </span>
                  </div>
                ))
              )}
            </div>
          </motion.div>
        </>
      )}

      {/* Pending Reviews Tab Content */}
      {activeTab === 'pending' && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <PendingReviews />
        </motion.div>
      )}

      {/* Create Task Modal */}
      <CreateTaskWizard
        isOpen={showCreateTaskModal}
        onClose={() => setShowCreateTaskModal(false)}
        employees={employees}
        onTaskCreated={() => {
          setShowCreateTaskModal(false);
        }}
      />
    </div>
  );
};

export default AdminDashboard;
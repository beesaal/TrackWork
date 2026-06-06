import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { collection, query, orderBy, limit, getDocs } from 'firebase/firestore';
import { db } from '@/services/firebase/config';
import { useAuth } from '@/core/auth/AuthContext';
import { getCompanyActivityLogsRef } from '@/shared/utils/firestorePaths';
import { Activity, User, ClipboardList, Settings, Download } from 'lucide-react';
import SearchBar from '@/shared/components/common/SearchBar';

const ActivityLog = () => {
  const { companyName } = useAuth();
  const [logs, setLogs] = useState([]);
  const [filteredLogs, setFilteredLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');

  useEffect(() => {
    if (companyName) {
      fetchLogs();
    }
  }, [companyName]);

  const fetchLogs = async () => {
    if (!companyName) {
      setLoading(false);
      return;
    }
    try {
      const logsRef = getCompanyActivityLogsRef(companyName);
      const q = query(logsRef, orderBy('timestamp', 'desc'), limit(100));
      const snapshot = await getDocs(q);
      const logData = snapshot.docs.map(doc => {
        const data = doc.data();
        let timestamp = data.timestamp;
        if (timestamp && typeof timestamp.toDate === 'function') {
          timestamp = timestamp.toDate();
        } else if (timestamp && typeof timestamp === 'string') {
          timestamp = new Date(timestamp);
        }
        return {
          id: doc.id,
          ...data,
          timestamp: timestamp || new Date()
        };
      });
      setLogs(logData);
      setFilteredLogs(logData);
    } catch (error) {
      console.error('Error fetching logs:', error);
      setLogs([]);
      setFilteredLogs([]);
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = (queryText) => {
    if (!queryText) {
      setFilteredLogs(logs);
    } else {
      const filtered = logs.filter(log =>
        log.userName?.toLowerCase().includes(queryText.toLowerCase()) ||
        log.action?.toLowerCase().includes(queryText.toLowerCase())
      );
      setFilteredLogs(filtered);
    }
  };

  const getActivityIcon = (type) => {
    switch (type) {
      case 'user': return <User className="w-4 h-4" />;
      case 'task': return <ClipboardList className="w-4 h-4" />;
      case 'system': return <Settings className="w-4 h-4" />;
      default: return <Activity className="w-4 h-4" />;
    }
  };

  const getActivityColor = (type) => {
    switch (type) {
      case 'user': return 'text-blue-400 bg-blue-500/10';
      case 'task': return 'text-emerald-400 bg-emerald-500/10';
      case 'system': return 'text-purple-400 bg-purple-500/10';
      default: return 'text-amber-400 bg-amber-500/10';
    }
  };

  const formatTimestamp = (timestamp) => {
    if (!timestamp) return 'N/A';
    if (timestamp instanceof Date) {
      return timestamp.toLocaleString();
    }
    return new Date(timestamp).toLocaleString();
  };

  const handleExportCSV = () => {
    const escapeCSV = (value) => {
      if (value === undefined || value === null) return '';
      const stringValue = String(value);
      if (stringValue.includes(',') || stringValue.includes('"') || stringValue.includes('\n')) {
        return `"${stringValue.replace(/"/g, '""')}"`;
      }
      return stringValue;
    };
    
    const headers = ['User', 'Action', 'Timestamp'];
    const rows = logs.map(log => [
      escapeCSV(log.userName),
      escapeCSV(log.action),
      escapeCSV(formatTimestamp(log.timestamp))
    ].join(','));
    
    const csvContent = [headers.join(','), ...rows].join('\n');
    const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `activity_log_${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-96">
        <div className="w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold gradient-text">Activity Log</h1>
          <p className="text-white/60 mt-1">Track all system activities</p>
        </div>
        <button
          onClick={handleExportCSV}
          className="px-4 py-2 glass-effect rounded-lg flex items-center gap-2 hover:bg-white/10 transition-colors"
        >
          <Download className="w-4 h-4" />
          Export
        </button>
      </div>

      <div className="flex flex-col sm:flex-row gap-4">
        <SearchBar onSearch={handleSearch} placeholder="Search activities..." className="flex-1" />
        <div className="flex gap-2">
          {['all', 'user', 'task', 'system'].map(f => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`px-4 py-2 rounded-lg capitalize transition-all ${
                filter === f
                  ? 'bg-blue-600 text-white'
                  : 'glass-effect hover:bg-white/10'
              }`}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-3">
        {filteredLogs.filter(log => filter === 'all' || log.type === filter).map((log, idx) => (
          <motion.div
            key={log.id}
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: idx * 0.05 }}
            className="glass-effect rounded-xl p-4 hover:bg-white/5 transition-colors"
          >
            <div className="flex justify-between items-start flex-wrap gap-3">
              <div className="flex gap-3">
                <div className={`p-2 rounded-lg ${getActivityColor(log.type)}`}>
                  {getActivityIcon(log.type)}
                </div>
                <div>
                  <p className="font-medium">{log.userName || 'System'}</p>
                  <p className="text-sm text-white/60">{log.action}</p>
                  {log.metadata && Object.keys(log.metadata).length > 0 && (
                    <p className="text-xs text-white/40 mt-1">
                      {Object.entries(log.metadata).map(([key, val]) => `${key}: ${val}`).join(' • ')}
                    </p>
                  )}
                </div>
              </div>
              <div className="text-right">
                <p className="text-xs text-white/40">
                  {formatTimestamp(log.timestamp)}
                </p>
              </div>
            </div>
          </motion.div>
        ))}
        
        {filteredLogs.length === 0 && (
          <div className="text-center py-12">
            <Activity className="w-12 h-12 text-white/20 mx-auto mb-3" />
            <p className="text-white/60">No activity logs found</p>
            <p className="text-sm text-white/40 mt-1">Activities will appear here as users perform actions</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default ActivityLog;
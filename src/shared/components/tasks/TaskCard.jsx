import React from 'react';
import { motion } from 'framer-motion';
import { Calendar, Clock, AlertCircle, CheckCircle, Eye, XCircle } from 'lucide-react';

const TaskCard = ({ task, onClick, showSubmitButton = false, onSubmit }) => {
  // Early return if task is undefined
  if (!task) return null;
  const getStatusIcon = () => {
    switch (task?.status) {
      case 'approved':
        return <CheckCircle className="w-4 h-4 text-emerald-400" />;
      case 'submitted':
        return <Eye className="w-4 h-4 text-purple-400" />;
      case 'rejected':
        return <XCircle className="w-4 h-4 text-red-400" />;
      default:
        return <Clock className="w-4 h-4 text-blue-400" />;
    }
  };

  const getStatusText = () => {
    switch (task?.status) {
      case 'approved':
        return 'Approved';
      case 'submitted':
        return 'Under Review';
      case 'rejected':
        return 'Needs Revision';
      default:
        return 'Pending';
    }
  };

  return (
    <motion.div
      whileHover={{ scale: 1.01 }}
      onClick={onClick}
      className="glass-effect rounded-xl p-4 cursor-pointer hover:bg-white/5 transition-all"
    >
      <div className="flex justify-between items-start">
        <div>
          <h3 className="font-semibold">{task.title}</h3>
          {task.category === 'expiry_action' && (
            <span className="text-xs bg-purple-500/20 text-purple-400 px-2 py-0.5 rounded-full inline-flex items-center gap-1 mt-1">
              <AlertCircle className="w-3 h-3" />
              Expiry Action
            </span>
          )}
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs text-white/60">{getStatusText()}</span>
          {getStatusIcon()}
        </div>
      </div>
      
      {task.dueDate && (
        <div className="flex items-center gap-2 mt-3 text-xs text-white/40">
          <Calendar className="w-3 h-3" />
          <span>Due: {new Date(task.dueDate).toLocaleDateString()}</span>
        </div>
      )}
      
      {showSubmitButton && task.status !== 'submitted' && task.status !== 'approved' && (
        <button
          onClick={(e) => {
            e.stopPropagation();
            if (onSubmit) onSubmit();
          }}
          className="mt-3 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 rounded-lg text-sm transition-colors"
        >
          Submit Task
        </button>
      )}
    </motion.div>
  );
};

export default TaskCard;
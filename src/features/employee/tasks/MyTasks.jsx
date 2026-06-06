import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { useTasks } from '@/core/tasks/TaskContext';
import { Clock, CheckCircle, Eye, Target, AlertTriangle, XCircle } from 'lucide-react';
import TaskSubmissionModal from '@/shared/components/tasks/TaskSubmissionModal';
import { TASK_STATUS } from '@/shared/constants/taskConstants';

const MyTasks = ({ isAdmin = false }) => {
  const { tasks, loading } = useTasks();
  const [selectedTask, setSelectedTask] = useState(null);

  const activeTasks = tasks.filter(t => t.status === TASK_STATUS.PENDING || t.status === TASK_STATUS.REJECTED);
  const submittedTasks = tasks.filter(t => t.status === TASK_STATUS.SUBMITTED);
  const approvedTasks = tasks.filter(t => t.status === TASK_STATUS.APPROVED);

  const getStatusBadge = (status) => {
    const styles = {
      [TASK_STATUS.PENDING]: 'bg-blue-500/20 text-blue-400',
      [TASK_STATUS.SUBMITTED]: 'bg-purple-500/20 text-purple-400',
      [TASK_STATUS.APPROVED]: 'bg-emerald-500/20 text-emerald-400',
      [TASK_STATUS.REJECTED]: 'bg-red-500/20 text-red-400'
    };
    const labels = {
      [TASK_STATUS.PENDING]: 'Pending',
      [TASK_STATUS.SUBMITTED]: 'Under Review',
      [TASK_STATUS.APPROVED]: 'Approved',
      [TASK_STATUS.REJECTED]: 'Needs Revision'
    };
    return <span className={`text-xs px-2 py-0.5 rounded-full ${styles[status]}`}>{labels[status]}</span>;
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
      <div>
        <h1 className="text-3xl font-bold gradient-text">{isAdmin ? 'All Tasks' : 'My Tasks'}</h1>
        <p className="text-white/60 mt-1">{isAdmin ? 'Manage all tasks' : 'Track and complete your assignments'}</p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="glass-effect rounded-xl p-4 text-center">
          <p className="text-2xl font-bold text-blue-400">{activeTasks.length}</p>
          <p className="text-sm text-white/60">Active</p>
        </div>
        <div className="glass-effect rounded-xl p-4 text-center">
          <p className="text-2xl font-bold text-purple-400">{submittedTasks.length}</p>
          <p className="text-sm text-white/60">Under Review</p>
        </div>
        <div className="glass-effect rounded-xl p-4 text-center">
          <p className="text-2xl font-bold text-emerald-400">{approvedTasks.length}</p>
          <p className="text-sm text-white/60">Approved</p>
        </div>
        <div className="glass-effect rounded-xl p-4 text-center">
          <p className="text-2xl font-bold text-red-400">{tasks.filter(t => t.status === TASK_STATUS.REJECTED).length}</p>
          <p className="text-sm text-white/60">Needs Revision</p>
        </div>
      </div>

      {/* Active Tasks */}
      {activeTasks.length > 0 && (
        <div>
          <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
            <Clock className="w-5 h-5 text-blue-400" />
            Active Tasks ({activeTasks.length})
          </h2>
          <div className="space-y-3">
            {activeTasks.map(task => (
              <motion.div key={task.id} className="glass-effect rounded-xl p-5">
                <div className="flex justify-between items-start">
                  <div>
                    <h3 className="font-semibold">{task.title}</h3>
                    {task.category === 'expiry_action' && (
                      <span className="text-xs bg-purple-500/20 text-purple-400 px-2 py-0.5 rounded-full inline-flex items-center gap-1 mt-1">
                        <AlertTriangle className="w-3 h-3" />
                        Expiry Action
                      </span>
                    )}
                    {task.description && (
                      <p className="text-sm text-white/60 mt-2">{task.description.substring(0, 100)}</p>
                    )}
                  </div>
                  {getStatusBadge(task.status)}
                </div>
                <button 
                  onClick={() => setSelectedTask(task)} 
                  className="mt-3 px-4 py-2 bg-blue-600 hover:bg-blue-700 rounded-lg text-sm transition-colors"
                >
                  Submit Task
                </button>
              </motion.div>
            ))}
          </div>
        </div>
      )}

      {/* Submitted Tasks */}
      {submittedTasks.length > 0 && (
        <div>
          <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
            <Eye className="w-5 h-5 text-purple-400" />
            Under Review ({submittedTasks.length})
          </h2>
          <div className="space-y-3">
            {submittedTasks.map(task => (
              <div key={task.id} className="glass-effect rounded-xl p-5">
                <div className="flex justify-between">
                  <h3 className="font-semibold">{task.title}</h3>
                  {getStatusBadge(task.status)}
                </div>
                <p className="text-sm text-purple-400 mt-2">⏳ Awaiting admin approval</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Approved Tasks */}
      {approvedTasks.length > 0 && (
        <div>
          <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
            <CheckCircle className="w-5 h-5 text-emerald-400" />
            Completed ({approvedTasks.length})
          </h2>
          <div className="space-y-3">
            {approvedTasks.slice(0, 5).map(task => (
              <div key={task.id} className="glass-effect rounded-xl p-5">
                <div className="flex justify-between">
                  <h3 className="font-semibold">{task.title}</h3>
                  {getStatusBadge(task.status)}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Empty State */}
      {activeTasks.length === 0 && submittedTasks.length === 0 && approvedTasks.length === 0 && (
        <div className="text-center py-12 glass-effect rounded-xl">
          <Target className="w-12 h-12 text-white/20 mx-auto mb-3" />
          <p className="text-white/60">No active tasks</p>
          <p className="text-sm text-white/40 mt-1">You're all caught up!</p>
        </div>
      )}

      {/* Task Submission Modal */}
      {selectedTask && (
        <TaskSubmissionModal
          isOpen={!!selectedTask}
          onClose={() => setSelectedTask(null)}
          task={selectedTask}
          onSubmitted={() => setSelectedTask(null)}
        />
      )}
    </div>
  );
};

export default MyTasks;
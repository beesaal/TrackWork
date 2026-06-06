import React from 'react';
import { motion } from 'framer-motion';
import { useTasks } from '@/core/tasks/TaskContext';
import { Check, X, Eye } from 'lucide-react';
import toast from 'react-hot-toast';

const PendingReviews = () => {
  const { pendingSubmissions, reviewSubmission } = useTasks();

  const handleReview = async (submission, decision) => {
    try {
      await reviewSubmission(submission.id, submission.taskId, decision);
      toast.success(`Task ${decision === 'approve' ? 'approved' : 'rejected'}`);
    } catch (error) {
      console.error('Review error:', error);
      toast.error('Failed to review task');
    }
  };

  if (pendingSubmissions.length === 0) {
    return (
      <div className="text-center py-12 glass-effect rounded-xl">
        <Eye className="w-12 h-12 text-white/20 mx-auto mb-3" />
        <p className="text-white/60">No pending submissions to review</p>
        <p className="text-sm text-white/40 mt-1">When employees submit tasks, they'll appear here</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <h3 className="text-lg font-semibold mb-4">Tasks Awaiting Review ({pendingSubmissions.length})</h3>
      {pendingSubmissions.map((submission, idx) => (
        <motion.div
          key={submission.id}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: idx * 0.05 }}
          className="glass-effect rounded-xl p-5"
        >
          <div className="flex justify-between items-start">
            <div>
              <h4 className="font-semibold">{submission.taskTitle}</h4>
              <p className="text-sm text-white/60 mt-1">
                Submitted by: {submission.submittedByName}
              </p>
              <p className="text-xs text-white/40 mt-1">
                Submitted: {new Date(submission.submittedAt).toLocaleString()}
              </p>
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => handleReview(submission, 'approve')}
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 rounded-lg flex items-center gap-2 transition-colors"
              >
                <Check className="w-4 h-4" />
                Approve
              </button>
              <button
                onClick={() => handleReview(submission, 'reject')}
                className="px-4 py-2 bg-red-600 hover:bg-red-700 rounded-lg flex items-center gap-2 transition-colors"
              >
                <X className="w-4 h-4" />
                Reject
              </button>
            </div>
          </div>

          {/* Show submission details based on verification types */}
          {submission.verificationTypes && submission.verificationTypes.length > 0 && (
            <div className="mt-4 pt-3 border-t border-white/10">
              <p className="text-xs text-white/40 mb-2">Submission Details:</p>
              <div className="space-y-2">
                {submission.verificationTypes.includes('photo') && submission.files && (
                  <div className="flex gap-2 flex-wrap">
                    {submission.files.slice(0, 3).map((file, i) => (
                      <a
                        key={i}
                        href={file.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs text-blue-400 hover:underline"
                      >
                        📷 Photo {i + 1}
                      </a>
                    ))}
                    {submission.files.length > 3 && (
                      <span className="text-xs text-white/40">+{submission.files.length - 3} more</span>
                    )}
                  </div>
                )}
                {submission.verificationTypes.includes('text') && submission.response?.text && (
                  <p className="text-sm text-white/80 bg-white/5 p-2 rounded">
                    {submission.response.text.text}
                  </p>
                )}
                {submission.verificationTypes.includes('numeric') && submission.response?.numeric && (
                  <p className="text-sm text-white/80">
                    📊 Value: {submission.response.numeric.value}
                  </p>
                )}
                {submission.verificationTypes.includes('yes_no') && submission.response?.yes_no && (
                  <p className="text-sm text-white/80">
                    ✅ Completed: {submission.response.yes_no.completed ? 'Yes' : 'No'}
                  </p>
                )}
              </div>
            </div>
          )}
        </motion.div>
      ))}
    </div>
  );
};

export default PendingReviews;
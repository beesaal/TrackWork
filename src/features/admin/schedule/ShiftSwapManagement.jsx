import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Check, X, Clock, UserCheck, RefreshCw } from 'lucide-react';
import { useSchedule } from '@/core/schedule/ScheduleContext';
import ConfirmationModal from '@/shared/components/common/ConfirmationModal';

const ShiftSwapManagement = () => {
  const { shiftSwaps, approveShiftSwap, rejectShiftSwap } = useSchedule();
  const [selectedSwap, setSelectedSwap] = useState(null);
  const [action, setAction] = useState(null);
  const [showConfirmModal, setShowConfirmModal] = useState(false);

  const pendingSwaps = shiftSwaps.filter(s => s.status === 'pending');
  const processedSwaps = shiftSwaps.filter(s => s.status !== 'pending');

  const handleAction = async () => {
    if (action === 'approve') {
      await approveShiftSwap(selectedSwap.id);
    } else {
      await rejectShiftSwap(selectedSwap.id);
    }
    setShowConfirmModal(false);
    setSelectedSwap(null);
    setAction(null);
  };

  const SwapCard = ({ swap, isPending = true }) => (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="glass-effect rounded-xl p-5"
    >
      <div className="flex flex-col md:flex-row gap-4">
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-3">
            <span className={`px-2 py-1 rounded-full text-xs ${
              swap.status === 'pending' ? 'bg-yellow-500/20 text-yellow-400' :
              swap.status === 'approved' ? 'bg-green-500/20 text-green-400' :
              'bg-red-500/20 text-red-400'
            }`}>
              {swap.status.toUpperCase()}
            </span>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* From Employee */}
            <div className="p-3 bg-blue-500/10 rounded-lg">
              <p className="text-sm text-blue-400 mb-2">Requested by:</p>
              <p className="font-semibold">{swap.fromEmployeeName}</p>
              <p className="text-sm text-white/60 mt-1">Shift: {swap.fromShiftDetails?.date}</p>
              <p className="text-xs text-white/40">{swap.fromShiftDetails?.startTime} - {swap.fromShiftDetails?.endTime}</p>
              {swap.fromShiftDetails?.position && (
                <p className="text-xs text-white/40 mt-1">{swap.fromShiftDetails.position}</p>
              )}
            </div>
            
            {/* To Employee */}
            <div className="p-3 bg-purple-500/10 rounded-lg">
              <p className="text-sm text-purple-400 mb-2">Swap with:</p>
              <p className="font-semibold">{swap.toEmployeeName}</p>
              <p className="text-sm text-white/60 mt-1">Shift: {swap.toShiftDetails?.date}</p>
              <p className="text-xs text-white/40">{swap.toShiftDetails?.startTime} - {swap.toShiftDetails?.endTime}</p>
              {swap.toShiftDetails?.position && (
                <p className="text-xs text-white/40 mt-1">{swap.toShiftDetails.position}</p>
              )}
            </div>
          </div>
          
          {swap.reason && (
            <div className="mt-3 p-2 bg-white/5 rounded-lg">
              <p className="text-xs text-white/40 mb-1">Reason:</p>
              <p className="text-sm text-white/80">{swap.reason}</p>
            </div>
          )}
          
          <p className="text-xs text-white/40 mt-3">
            Requested: {new Date(swap.createdAt).toLocaleString()}
          </p>
        </div>
        
        {isPending && (
          <div className="flex gap-2">
            <button
              onClick={() => {
                setSelectedSwap(swap);
                setAction('approve');
                setShowConfirmModal(true);
              }}
              className="px-4 py-2 bg-green-600 rounded-lg hover:bg-green-700 transition-colors flex items-center gap-2"
            >
              <Check className="w-4 h-4" />
              Approve
            </button>
            <button
              onClick={() => {
                setSelectedSwap(swap);
                setAction('reject');
                setShowConfirmModal(true);
              }}
              className="px-4 py-2 bg-red-600 rounded-lg hover:bg-red-700 transition-colors flex items-center gap-2"
            >
              <X className="w-4 h-4" />
              Reject
            </button>
          </div>
        )}
      </div>
    </motion.div>
  );

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold gradient-text">Shift Swap Requests</h2>
        <p className="text-white/60 mt-1">Review and manage employee shift swap requests</p>
      </div>

      {/* Pending Requests */}
      <div>
        <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
          <Clock className="w-5 h-5 text-yellow-400" />
          Pending Requests ({pendingSwaps.length})
        </h3>
        {pendingSwaps.length === 0 ? (
          <div className="text-center py-8 glass-effect rounded-xl">
            <UserCheck className="w-12 h-12 text-white/20 mx-auto mb-3" />
            <p className="text-white/60">No pending swap requests</p>
          </div>
        ) : (
          <div className="space-y-4">
            {pendingSwaps.map(swap => <SwapCard key={swap.id} swap={swap} isPending={true} />)}
          </div>
        )}
      </div>

      {/* Processed Requests */}
      {processedSwaps.length > 0 && (
        <div>
          <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
            <RefreshCw className="w-5 h-5 text-green-400" />
            Processed Requests ({processedSwaps.length})
          </h3>
          <div className="space-y-4">
            {processedSwaps.map(swap => <SwapCard key={swap.id} swap={swap} isPending={false} />)}
          </div>
        </div>
      )}

      <ConfirmationModal
        isOpen={showConfirmModal}
        onClose={() => {
          setShowConfirmModal(false);
          setSelectedSwap(null);
          setAction(null);
        }}
        onConfirm={handleAction}
        title={action === 'approve' ? 'Approve Shift Swap' : 'Reject Shift Swap'}
        message={action === 'approve' 
          ? `Approve swap request from ${selectedSwap?.fromEmployeeName} with ${selectedSwap?.toEmployeeName}?`
          : `Reject swap request from ${selectedSwap?.fromEmployeeName}?`
        }
        confirmText={action === 'approve' ? 'Approve' : 'Reject'}
        type={action === 'approve' ? 'info' : 'danger'}
      />
    </div>
  );
};

export default ShiftSwapManagement;
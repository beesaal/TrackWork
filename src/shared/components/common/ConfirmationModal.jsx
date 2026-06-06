import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { AlertTriangle, X } from 'lucide-react';

const ConfirmationModal = ({ isOpen, onClose, onConfirm, title, message, confirmText = "Confirm", cancelText = "Cancel", type = "danger" }) => {
  const colors = { danger: 'bg-red-600 hover:bg-red-700', warning: 'bg-amber-600', info: 'bg-blue-600' };
  return (
    <AnimatePresence>
      {isOpen && (<>
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 bg-black/80 z-50" onClick={onClose} />
        <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }}
          className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-50 w-96 max-w-[90vw]">
          <div className="glass-effect rounded-2xl p-6">
            <div className="flex justify-between items-start mb-4">
              <div className="flex items-center gap-3"><AlertTriangle className="w-6 h-6 text-amber-400" /><h3 className="text-xl font-semibold">{title}</h3></div>
              <button onClick={onClose} className="text-white/60 hover:text-white"><X className="w-5 h-5" /></button>
            </div>
            <p className="text-white/70 mb-6">{message}</p>
            <div className="flex gap-3">
              <button onClick={onClose} className="flex-1 px-4 py-2 bg-white/10 hover:bg-white/20 rounded-lg">{cancelText}</button>
              <button onClick={onConfirm} className={`flex-1 px-4 py-2 ${colors[type]} rounded-lg`}>{confirmText}</button>
            </div>
          </div>
        </motion.div>
      </>)}
    </AnimatePresence>
  );
};

export default ConfirmationModal;
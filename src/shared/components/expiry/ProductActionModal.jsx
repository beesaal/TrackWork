import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { X, ShoppingCart, Trash2, DollarSign, RefreshCw } from 'lucide-react';
import toast from 'react-hot-toast';

const ProductActionModal = ({ isOpen, onClose, product, onConfirm, isEmployee = false }) => {
  const [decision, setDecision] = useState('');
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(false);

  const actions = [
    { id: 'keep', label: 'Keep on Sale', icon: ShoppingCart, color: 'emerald', description: 'Product is still good to sell' },
    { id: 'remove', label: 'Remove', icon: Trash2, color: 'red', description: 'Product is expired or damaged' },
    { id: 'discount', label: 'Apply Discount', icon: DollarSign, color: 'amber', description: 'Mark down for quick sale' },
    { id: 'return', label: 'Return to Vendor', icon: RefreshCw, color: 'purple', description: 'Send back to supplier' },
  ];

  const handleSubmit = async () => {
    if (!decision) {
      toast.error('Please select an action');
      return;
    }
    setLoading(true);
    try {
      await onConfirm(product.id, decision, notes);
      toast.success(`Action submitted: ${decision}`);
      onClose();
      setDecision('');
      setNotes('');
    } catch (error) {
      console.error('Action error:', error);
      toast.error('Failed to submit action');
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80">
      <motion.div 
        initial={{ scale: 0.95, opacity: 0 }} 
        animate={{ scale: 1, opacity: 1 }} 
        className="relative w-full max-w-md glass-effect rounded-2xl p-6"
      >
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-xl font-semibold">
            {isEmployee ? 'Take Action' : 'Review Product'}
          </h3>
          <button onClick={onClose} className="text-white/60 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>
        
        <div className="mb-4 p-3 bg-white/5 rounded-lg">
          <p className="text-sm text-white/60">Product:</p>
          <p className="font-semibold">{product?.productName}</p>
          <p className="text-xs text-white/40 mt-1">
            Expires: {product?.expiryDate}
          </p>
        </div>
        
        <div className="space-y-4">
          <div>
            <label className="block text-sm text-white/70 mb-2">
              Decision *
            </label>
            <div className="grid grid-cols-2 gap-3">
              {actions.map(action => (
                <button
                  key={action.id}
                  onClick={() => setDecision(action.id)}
                  className={`p-3 rounded-lg border-2 transition-all text-center ${
                    decision === action.id 
                      ? `border-${action.color}-500 bg-${action.color}-500/10 text-${action.color}-400` 
                      : 'border-white/20 hover:border-white/40 text-white/80'
                  }`}
                >
                  <action.icon className="w-6 h-6 mx-auto mb-2" />
                  <span className="text-sm font-medium">{action.label}</span>
                  <p className="text-xs mt-1 opacity-70">{action.description}</p>
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-sm text-white/70 mb-2">
              Notes (Optional)
            </label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows="3"
              placeholder="Add notes about this action..."
              className="w-full px-4 py-2 bg-white/10 border border-white/20 rounded-lg text-white resize-none focus:outline-none focus:border-blue-500"
            />
          </div>

          {(decision === 'discount' || decision === 'return') && (
            <div className="p-2 rounded-lg bg-amber-500/10 text-amber-400 text-sm text-center">
              ⚠️ This action requires admin approval
            </div>
          )}

          <div className="flex gap-3 pt-4">
            <button
              onClick={onClose}
              className="flex-1 px-4 py-2 bg-white/10 hover:bg-white/20 rounded-lg transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={handleSubmit}
              disabled={loading || !decision}
              className="flex-1 px-4 py-2 bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors disabled:opacity-50"
            >
              {loading ? 'Submitting...' : 'Confirm'}
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
};

export default ProductActionModal;
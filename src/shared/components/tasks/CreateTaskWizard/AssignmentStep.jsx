import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { useTasks } from '@/core/tasks/TaskContext';

const AssignmentStep = ({ data, setData, employees, onBack, onClose, onTaskCreated }) => {
  const { createTask } = useTasks();
  const [loading, setLoading] = useState(false);

  const handleSubmit = async () => {
    setLoading(true);
    const assignedTo = data.assignToAll ? employees.map(e => e.id) : data.assignedTo;
    await createTask({ ...data, assignedTo, assignedToNames: assignedTo.map(id => employees.find(e => e.id === id)?.name || 'Unknown') });
    setLoading(false);
    onTaskCreated();
    onClose();
  };

  return (
    <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="space-y-5">
      <div>
        <label className="block text-sm text-white/70 mb-3">Assign To *</label>
        <label className="flex items-center gap-3 p-3 rounded-lg bg-white/5 mb-3">
          <input type="checkbox" checked={data.assignToAll} onChange={(e) => setData({ ...data, assignToAll: e.target.checked, assignedTo: [] })} className="w-4 h-4" />
          <span>Assign to all employees ({employees.length})</span>
        </label>
        {!data.assignToAll && (
          <div className="space-y-2 max-h-60 overflow-y-auto border border-white/10 rounded-lg p-3">
            {employees.map(emp => (
              <label key={emp.id} className="flex items-center gap-3 p-2 rounded-lg hover:bg-white/5">
                <input 
                  type="checkbox" 
                  checked={data.assignedTo.includes(emp.id)} 
                  onChange={(e) => {
                    if (e.target.checked) setData({ ...data, assignedTo: [...data.assignedTo, emp.id] });
                    else setData({ ...data, assignedTo: data.assignedTo.filter(id => id !== emp.id) });
                  }} 
                  className="w-4 h-4" 
                />
                <div>
                  <p className="font-medium">{emp.name}</p>
                  <p className="text-xs text-white/40">{emp.email}</p>
                </div>
              </label>
            ))}
          </div>
        )}
        {employees.length === 0 && <div className="text-center py-4 text-amber-400 text-sm border border-amber-500/20 rounded-lg bg-amber-500/5">⚠️ No employees added yet</div>}
      </div>
      <div className="flex gap-3 pt-4">
        <button onClick={onBack} className="flex-1 py-2 bg-white/10 rounded-lg">← Back</button>
        <button onClick={handleSubmit} disabled={loading || (!data.assignToAll && data.assignedTo.length === 0 && employees.length > 0)} className="flex-1 py-2 bg-emerald-600 rounded-lg disabled:opacity-50">
          {loading ? 'Creating...' : '✓ Create Task'}
        </button>
      </div>
    </motion.div>
  );
};

export default AssignmentStep;
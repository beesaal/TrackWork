import React from 'react';
import { motion } from 'framer-motion';

const BasicInfoStep = ({ data, setData, onNext }) => {
  const priorities = [{ id: 'low', label: 'Low' }, { id: 'medium', label: 'Medium' }, { id: 'high', label: 'High' }, { id: 'urgent', label: 'Urgent' }];

  return (<motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="space-y-5"><div><label className="block text-sm text-white/70 mb-2">Task Title *</label><input type="text" value={data.title} onChange={(e) => setData({ ...data, title: e.target.value })} className="w-full px-4 py-2 bg-white/10 border border-white/20 rounded-lg text-white" placeholder="Enter task title" autoFocus /></div>
    <div><label className="block text-sm text-white/70 mb-2">Description</label><textarea value={data.description} onChange={(e) => setData({ ...data, description: e.target.value })} rows="3" className="w-full px-4 py-2 bg-white/10 border border-white/20 rounded-lg text-white resize-none" placeholder="Detailed description" /></div>
    <div className="grid grid-cols-2 gap-4"><div><label className="block text-sm text-white/70 mb-2">Priority</label><select value={data.priority} onChange={(e) => setData({ ...data, priority: e.target.value })} className="w-full px-4 py-2 bg-white/10 border border-white/20 rounded-lg text-white">{priorities.map(p => <option key={p.id} value={p.id}>{p.label}</option>)}</select></div>
      <div><label className="block text-sm text-white/70 mb-2">Due Date</label><input type="date" value={data.dueDate} onChange={(e) => setData({ ...data, dueDate: e.target.value })} className="w-full px-4 py-2 bg-white/10 border border-white/20 rounded-lg text-white" /></div></div>
    <button onClick={onNext} disabled={!data.title.trim()} className="w-full py-2 bg-blue-600 rounded-lg disabled:opacity-50">Next →</button>
  </motion.div>);
};

export default BasicInfoStep;
import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Calendar, Clock, Trash2, Edit2, ChevronLeft, ChevronRight, Plus, X, MapPin, Upload } from 'lucide-react';
import { useAuth } from '@/core/auth/AuthContext';
import { useSchedule } from '@/core/schedule/ScheduleContext';
import { format, addWeeks, subWeeks, startOfWeek, endOfWeek, eachDayOfInterval } from 'date-fns';
import { POSITIONS, LOCATIONS } from '@/shared/utils/scheduleUtils';
import toast from 'react-hot-toast';
import BulkScheduleCreator from './BulkScheduleCreator';

const AdminScheduleManager = () => {
  const { companyName } = useAuth();
  const { schedules, employees, createSchedule, updateSchedule, deleteSchedule } = useSchedule();
  const [currentWeek, setCurrentWeek] = useState(new Date());
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showBulkCreator, setShowBulkCreator] = useState(false);
  const [editingShift, setEditingShift] = useState(null);
  const [formData, setFormData] = useState({
    employeeId: '',
    employeeName: '',
    date: '',
    startTime: '09:00',
    endTime: '17:00',
    position: '',
    location: '',
    notes: ''
  });

  const weekStart = startOfWeek(currentWeek, { weekStartsOn: 1 });
  const weekEnd = endOfWeek(currentWeek, { weekStartsOn: 1 });
  const weekDays = eachDayOfInterval({ start: weekStart, end: weekEnd });

  const getShiftsForDay = (date) => {
    const dateStr = format(date, 'yyyy-MM-dd');
    return schedules.filter(s => s.date === dateStr);
  };

  const checkConflict = (employeeId, date, startTime, endTime, excludeShiftId = null) => {
    const existingShifts = schedules.filter(s => 
      s.employeeId === employeeId && 
      s.date === date &&
      s.id !== excludeShiftId
    );
    
    for (const shift of existingShifts) {
      const newStart = startTime;
      const newEnd = endTime;
      const existingStart = shift.startTime;
      const existingEnd = shift.endTime;
      
      // Check if times overlap
      if ((newStart >= existingStart && newStart < existingEnd) ||
          (newEnd > existingStart && newEnd <= existingEnd) ||
          (newStart <= existingStart && newEnd >= existingEnd)) {
        return {
          conflict: true,
          shift: shift
        };
      }
    }
    
    return { conflict: false };
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.employeeId || !formData.date || !formData.startTime || !formData.endTime) {
      toast.error('Please fill all required fields');
      return;
    }

    // Check for conflicts
    const conflict = checkConflict(
      formData.employeeId, 
      formData.date, 
      formData.startTime, 
      formData.endTime,
      editingShift?.id
    );
    
    if (conflict.conflict) {
      toast.error(
        `⚠️ Conflict: ${conflict.shift.employeeName} already has a shift ` +
        `${conflict.shift.startTime} - ${conflict.shift.endTime} on this day`
      );
      return;
    }

    const selectedEmp = employees.find(e => e.id === formData.employeeId);
    if (!selectedEmp) {
      toast.error('Employee not found');
      return;
    }
    
    const scheduleData = {
      employeeId: formData.employeeId,
      employeeName: selectedEmp.name || selectedEmp.email?.split('@')[0] || 'Employee',
      date: formData.date,
      startTime: formData.startTime,
      endTime: formData.endTime,
      position: formData.position,
      location: formData.location,
      notes: formData.notes
    };

    if (editingShift) {
      await updateSchedule(editingShift.id, scheduleData);
    } else {
      await createSchedule(scheduleData);
    }

    setShowCreateModal(false);
    setEditingShift(null);
    setFormData({
      employeeId: '',
      employeeName: '',
      date: '',
      startTime: '09:00',
      endTime: '17:00',
      position: '',
      location: '',
      notes: ''
    });
  };

  const handleEdit = (shift) => {
    setEditingShift(shift);
    setFormData({
      employeeId: shift.employeeId,
      employeeName: shift.employeeName,
      date: shift.date,
      startTime: shift.startTime,
      endTime: shift.endTime,
      position: shift.position || '',
      location: shift.location || '',
      notes: shift.notes || ''
    });
    setShowCreateModal(true);
  };

  const handleDelete = async (shift) => {
    if (window.confirm(`Delete shift for ${shift.employeeName} on ${shift.date}?`)) {
      await deleteSchedule(shift.id);
    }
  };

  const previousWeek = () => setCurrentWeek(subWeeks(currentWeek, 1));
  const nextWeek = () => setCurrentWeek(addWeeks(currentWeek, 1));

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center flex-wrap gap-4">
        <div>
          <h2 className="text-2xl font-bold gradient-text">Schedule Manager</h2>
          <p className="text-white/60 mt-1">Create and manage employee shifts</p>
        </div>
        <div className="flex gap-3">
          <button
            onClick={() => setShowBulkCreator(true)}
            className="px-4 py-2 bg-green-600 rounded-lg flex items-center gap-2 hover:bg-green-700 transition-colors"
          >
            <Upload className="w-4 h-4" />
            Bulk Create
          </button>
          <button
            onClick={() => {
              setEditingShift(null);
              setFormData({
                employeeId: '',
                employeeName: '',
                date: format(new Date(), 'yyyy-MM-dd'),
                startTime: '09:00',
                endTime: '17:00',
                position: '',
                location: '',
                notes: ''
              });
              setShowCreateModal(true);
            }}
            className="px-4 py-2 bg-blue-600 rounded-lg flex items-center gap-2 hover:bg-blue-700 transition-colors"
          >
            <Plus className="w-4 h-4" />
            Add Shift
          </button>
        </div>
      </div>

      <div className="flex justify-between items-center glass-effect rounded-xl p-4">
        <button onClick={previousWeek} className="p-2 hover:bg-white/10 rounded-lg transition-colors">
          <ChevronLeft className="w-5 h-5" />
        </button>
        <div className="text-center">
          <p className="font-semibold">
            {format(weekStart, 'MMM d')} - {format(weekEnd, 'MMM d, yyyy')}
          </p>
        </div>
        <button onClick={nextWeek} className="p-2 hover:bg-white/10 rounded-lg transition-colors">
          <ChevronRight className="w-5 h-5" />
        </button>
      </div>

      {/* Schedule Grid - Fixed Layout */}
      <div className="overflow-x-auto">
        <div className="min-w-[1000px]">
          <div className="grid grid-cols-7 gap-3">
            {weekDays.map((day, idx) => (
              <div key={idx} className="glass-effect rounded-xl overflow-hidden">
                <div className="p-3 border-b border-white/10 text-center bg-white/5">
                  <p className="font-semibold">{format(day, 'EEE')}</p>
                  <p className="text-sm text-white/60">{format(day, 'MMM d')}</p>
                </div>
                <div className="p-2 min-h-[300px]">
                  {getShiftsForDay(day).map((shift) => (
                    <motion.div
                      key={shift.id}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      className="bg-blue-600/20 rounded-lg p-2 mb-2 text-sm group hover:bg-blue-600/30 transition-colors"
                    >
                      <p className="font-medium truncate">{shift.employeeName}</p>
                      <p className="text-xs text-white/60">
                        {shift.startTime} - {shift.endTime}
                      </p>
                      {shift.position && (
                        <p className="text-xs text-blue-400 mt-1">{shift.position}</p>
                      )}
                      {shift.location && (
                        <p className="text-xs text-white/40 mt-1 flex items-center gap-1">
                          <MapPin className="w-3 h-3" /> {shift.location}
                        </p>
                      )}
                      <div className="flex gap-1 mt-2 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button
                          onClick={() => handleEdit(shift)}
                          className="p-1 hover:bg-white/10 rounded flex-1 text-center text-xs"
                        >
                          <Edit2 className="w-3 h-3 inline mr-1" /> Edit
                        </button>
                        <button
                          onClick={() => handleDelete(shift)}
                          className="p-1 hover:bg-red-500/20 rounded flex-1 text-center text-xs text-red-400"
                        >
                          <Trash2 className="w-3 h-3 inline mr-1" /> Delete
                        </button>
                      </div>
                    </motion.div>
                  ))}
                  {getShiftsForDay(day).length === 0 && (
                    <p className="text-xs text-white/40 text-center py-4">No shifts</p>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Create/Edit Modal */}
      <AnimatePresence>
        {showCreateModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80"
            onClick={() => setShowCreateModal(false)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="relative w-full max-w-md"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="glass-effect rounded-2xl p-6">
                <div className="flex justify-between items-center mb-4">
                  <h3 className="text-xl font-semibold">
                    {editingShift ? 'Edit Shift' : 'Create New Shift'}
                  </h3>
                  <button onClick={() => setShowCreateModal(false)} className="text-white/60 hover:text-white">
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <form onSubmit={handleSubmit} className="space-y-4">
                  <div>
                    <label className="block text-sm text-white/70 mb-1">Employee *</label>
                    <select
                      value={formData.employeeId}
                      onChange={(e) => {
                        const emp = employees.find(emp => emp.id === e.target.value);
                        setFormData({ 
                          ...formData, 
                          employeeId: e.target.value,
                          employeeName: emp?.name || ''
                        });
                      }}
                      className="w-full px-4 py-2 bg-white/10 border border-white/20 rounded-lg text-white"
                      required
                    >
                      <option value="">Select employee</option>
                      {employees.map(emp => (
                        <option key={emp.id} value={emp.id}>{emp.name} ({emp.email})</option>
                      ))}
                    </select>
                    {employees.length === 0 && (
                      <p className="text-xs text-yellow-400 mt-1">No employees found. Add employees in User Management first.</p>
                    )}
                  </div>

                  <div>
                    <label className="block text-sm text-white/70 mb-1">Date *</label>
                    <input
                      type="date"
                      value={formData.date}
                      onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                      className="w-full px-4 py-2 bg-white/10 border border-white/20 rounded-lg text-white"
                      required
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm text-white/70 mb-1">Start Time *</label>
                      <input
                        type="time"
                        value={formData.startTime}
                        onChange={(e) => setFormData({ ...formData, startTime: e.target.value })}
                        className="w-full px-4 py-2 bg-white/10 border border-white/20 rounded-lg text-white"
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-sm text-white/70 mb-1">End Time *</label>
                      <input
                        type="time"
                        value={formData.endTime}
                        onChange={(e) => setFormData({ ...formData, endTime: e.target.value })}
                        className="w-full px-4 py-2 bg-white/10 border border-white/20 rounded-lg text-white"
                        required
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm text-white/70 mb-1">Position</label>
                    <select
                      value={formData.position}
                      onChange={(e) => setFormData({ ...formData, position: e.target.value })}
                      className="w-full px-4 py-2 bg-white/10 border border-white/20 rounded-lg text-white"
                    >
                      <option value="">Select position</option>
                      {POSITIONS.map(pos => (
                        <option key={pos} value={pos}>{pos}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm text-white/70 mb-1">Location</label>
                    <select
                      value={formData.location}
                      onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                      className="w-full px-4 py-2 bg-white/10 border border-white/20 rounded-lg text-white"
                    >
                      <option value="">Select location</option>
                      {LOCATIONS.map(loc => (
                        <option key={loc} value={loc}>{loc}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm text-white/70 mb-1">Notes</label>
                    <textarea
                      value={formData.notes}
                      onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                      rows="2"
                      className="w-full px-4 py-2 bg-white/10 border border-white/20 rounded-lg text-white resize-none"
                      placeholder="Additional instructions..."
                    />
                  </div>

                  <div className="flex gap-3 pt-4">
                    <button
                      type="button"
                      onClick={() => setShowCreateModal(false)}
                      className="flex-1 px-4 py-2 bg-white/10 rounded-lg hover:bg-white/20"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="flex-1 px-4 py-2 bg-blue-600 rounded-lg hover:bg-blue-700"
                    >
                      {editingShift ? 'Update' : 'Create'} Shift
                    </button>
                  </div>
                </form>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {showBulkCreator && <BulkScheduleCreator onClose={() => setShowBulkCreator(false)} />}
    </div>
  );
};

export default AdminScheduleManager;
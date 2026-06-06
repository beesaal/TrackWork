import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Upload, Calendar, Clock } from 'lucide-react';
import { useSchedule } from '@/core/schedule/ScheduleContext';
import { useAuth } from '@/core/auth/AuthContext';
import { format, addDays, eachDayOfInterval } from 'date-fns';
import toast from 'react-hot-toast';

const BulkScheduleCreator = ({ onClose }) => {
  const { companyName } = useAuth();
  const { employees, createSchedule } = useSchedule();
  const [startDate, setStartDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [endDate, setEndDate] = useState(format(addDays(new Date(), 6), 'yyyy-MM-dd'));
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('17:00');
  const [selectedEmployees, setSelectedEmployees] = useState([]);
  const [loading, setLoading] = useState(false);

  const dateRange = eachDayOfInterval({
    start: new Date(startDate),
    end: new Date(endDate)
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (selectedEmployees.length === 0) {
      toast.error('Please select at least one employee');
      return;
    }

    setLoading(true);
    try {
      for (const employee of selectedEmployees) {
        for (const date of dateRange) {
          await createSchedule({
            employeeId: employee.id,
            employeeName: employee.name,
            date: format(date, 'yyyy-MM-dd'),
            startTime,
            endTime,
            status: 'scheduled'
          });
        }
      }
      toast.success(`Created shifts for ${selectedEmployees.length} employees`);
      onClose();
    } catch (error) {
      console.error('Bulk create error:', error);
      toast.error('Failed to create shifts');
    } finally {
      setLoading(false);
    }
  };

  const toggleEmployee = (employee) => {
    if (selectedEmployees.find(e => e.id === employee.id)) {
      setSelectedEmployees(selectedEmployees.filter(e => e.id !== employee.id));
    } else {
      setSelectedEmployees([...selectedEmployees, employee]);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80">
      <motion.div
        initial={{ scale: 0.95, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        className="relative w-full max-w-md glass-effect rounded-2xl"
      >
        <div className="flex justify-between items-center p-6 border-b border-white/10">
          <h3 className="text-xl font-semibold">Bulk Schedule Creator</h3>
          <button onClick={onClose} className="text-white/60 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="block text-sm text-white/70 mb-1">Start Date</label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-full px-4 py-2 bg-white/10 border border-white/20 rounded-lg text-white"
              required
            />
          </div>

          <div>
            <label className="block text-sm text-white/70 mb-1">End Date</label>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="w-full px-4 py-2 bg-white/10 border border-white/20 rounded-lg text-white"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm text-white/70 mb-1">Start Time</label>
              <input
                type="time"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                className="w-full px-4 py-2 bg-white/10 border border-white/20 rounded-lg text-white"
                required
              />
            </div>
            <div>
              <label className="block text-sm text-white/70 mb-1">End Time</label>
              <input
                type="time"
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                className="w-full px-4 py-2 bg-white/10 border border-white/20 rounded-lg text-white"
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-sm text-white/70 mb-2">Select Employees</label>
            <div className="space-y-2 max-h-48 overflow-y-auto border border-white/20 rounded-lg p-3">
              {employees.map(emp => (
                <label key={emp.id} className="flex items-center gap-3 p-2 rounded-lg hover:bg-white/5">
                  <input
                    type="checkbox"
                    checked={selectedEmployees.some(e => e.id === emp.id)}
                    onChange={() => toggleEmployee(emp)}
                    className="w-4 h-4"
                  />
                  <div>
                    <p className="font-medium">{emp.name}</p>
                    <p className="text-xs text-white/40">{emp.email}</p>
                  </div>
                </label>
              ))}
              {employees.length === 0 && (
                <p className="text-center text-white/40 py-4">No employees found</p>
              )}
            </div>
          </div>

          <div className="text-sm text-white/40 bg-white/5 p-3 rounded-lg">
            <p>📅 Will create shifts for:</p>
            <p className="ml-4">• {selectedEmployees.length} employee(s)</p>
            <p className="ml-4">• {dateRange.length} day(s)</p>
            <p className="ml-4 font-semibold mt-1">
              Total shifts: {selectedEmployees.length * dateRange.length}
            </p>
          </div>

          <div className="flex gap-3 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-4 py-2 bg-white/10 rounded-lg hover:bg-white/20"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading || selectedEmployees.length === 0}
              className="flex-1 px-4 py-2 bg-blue-600 rounded-lg hover:bg-blue-700 disabled:opacity-50"
            >
              {loading ? 'Creating...' : 'Create Shifts'}
            </button>
          </div>
        </form>
      </motion.div>
    </div>
  );
};

export default BulkScheduleCreator;
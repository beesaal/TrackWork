import React, { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import { Calendar, Clock, MapPin, RefreshCw, ChevronLeft, ChevronRight, Send, X, Loader } from 'lucide-react';
import { useAuth } from '@/core/auth/AuthContext';
import { useSchedule } from '@/core/schedule/ScheduleContext';
import { format, addWeeks, subWeeks, startOfWeek, endOfWeek, eachDayOfInterval, parseISO, isAfter, isBefore, isToday } from 'date-fns';
import { collection, query, where, getDocs, orderBy } from 'firebase/firestore';
import { db } from '@/services/firebase/config';
import { getCompanyPath } from '@/shared/utils/firestorePaths';
import toast from 'react-hot-toast';


const EmployeeScheduleView = () => {
  const { user, companyName } = useAuth();
  const { schedules, employees, requestShiftSwap } = useSchedule();
  const [currentWeek, setCurrentWeek] = useState(new Date());
  const [showSwapModal, setShowSwapModal] = useState(false);
  const [selectedShift, setSelectedShift] = useState(null);
  const [selectedTargetEmployee, setSelectedTargetEmployee] = useState(null);
  const [selectedTargetShift, setSelectedTargetShift] = useState(null);
  const [swapReason, setSwapReason] = useState('');
  const [step, setStep] = useState(1);
  const [employeeShifts, setEmployeeShifts] = useState({});
  const [loadingShifts, setLoadingShifts] = useState(false);

  const weekStart = startOfWeek(currentWeek, { weekStartsOn: 1 });
  const weekEnd = endOfWeek(currentWeek, { weekStartsOn: 1 });
  const weekDays = eachDayOfInterval({ start: weekStart, end: weekEnd });

  // Get current user's shifts
  const myShifts = schedules.filter(s => s.employeeId === user?.uid);
  const myShiftsThisWeek = myShifts.filter(s => {
    const shiftDate = parseISO(s.date);
    return shiftDate >= weekStart && shiftDate <= weekEnd;
  });

  // Get shifts for a specific day
  const getShiftsForDay = (date) => {
    const dateStr = format(date, 'yyyy-MM-dd');
    return myShifts.filter(s => s.date === dateStr);
  };

  // Get other employees (excluding current user)
  const otherEmployees = employees.filter(e => e.id !== user?.uid);
  
  // Fetch shifts for a specific employee
  const fetchEmployeeShifts = useCallback(async (employeeId) => {
    if (!companyName) return [];
    
    try {
      const schedulesRef = collection(db, getCompanyPath(companyName), 'schedules');
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      
      // Get ALL shifts for this employee
      const allShiftsQuery = query(schedulesRef, where('employeeId', '==', employeeId));
      const allShiftsSnapshot = await getDocs(allShiftsQuery);
      const allShifts = allShiftsSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      
      // Filter future shifts
      const futureShifts = allShifts.filter(shift => {
        const shiftDate = parseISO(shift.date);
        return isAfter(shiftDate, today) || isToday(shiftDate);
      });
      
      // Sort by date
      futureShifts.sort((a, b) => a.date.localeCompare(b.date));
      
      return futureShifts;
    } catch (error) {
      console.error('Error fetching employee shifts:', error);
      return [];
    }
  }, [companyName]);

  // When an employee is selected, fetch their shifts (fixed dependency)
  useEffect(() => {
    if (!selectedTargetEmployee || step !== 3) return;

    const loadShifts = async () => {
      // Check if we already have shifts for this employee
      if (employeeShifts[selectedTargetEmployee.id]) return;
      
      setLoadingShifts(true);
      const shifts = await fetchEmployeeShifts(selectedTargetEmployee.id);
      setEmployeeShifts(prev => ({ ...prev, [selectedTargetEmployee.id]: shifts }));
      setLoadingShifts(false);
    };

    loadShifts();
  }, [selectedTargetEmployee, step, employeeShifts, fetchEmployeeShifts]);

  const handleSwapClick = (shift) => {
    setSelectedShift(shift);
    setStep(1);
    setShowSwapModal(true);
  };

  const resetModal = () => {
    setShowSwapModal(false);
    setSelectedShift(null);
    setSelectedTargetEmployee(null);
    setSelectedTargetShift(null);
    setSwapReason('');
    setStep(1);
  };

  const handleRequestSwap = async () => {
    if (!selectedShift || !selectedTargetEmployee || !selectedTargetShift) {
      toast.error('Please complete all steps');
      return;
    }
    
    if (!swapReason.trim()) {
      toast.error('Please provide a reason for the swap request');
      return;
    }
    
    await requestShiftSwap(
      selectedShift,
      selectedTargetEmployee.id,
      selectedTargetEmployee.name,
      selectedTargetShift,
      swapReason
    );
    
    resetModal();
  };

  const previousWeek = () => setCurrentWeek(subWeeks(currentWeek, 1));
  const nextWeek = () => setCurrentWeek(addWeeks(currentWeek, 1));

  // Get shifts for the selected employee (cached)
  const getSelectedEmployeeShifts = () => {
    if (!selectedTargetEmployee) return [];
    return employeeShifts[selectedTargetEmployee.id] || [];
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold gradient-text">My Schedule</h2>
        <p className="text-white/60 mt-1">View and manage your upcoming shifts</p>
      </div>

      {/* Week Navigation */}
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

      {/* Weekly Schedule Grid */}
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
                  {getShiftsForDay(day).map((shift) => {
                    const isPastShift = parseISO(shift.date) < new Date();
                    return (
                      <div key={shift.id} className="bg-blue-600/20 rounded-lg p-3 mb-2 border border-blue-500/30">
                        <p className="text-sm font-medium">{shift.startTime} - {shift.endTime}</p>
                        {shift.position && (
                          <p className="text-xs text-blue-400 mt-1">{shift.position}</p>
                        )}
                        {shift.location && (
                          <p className="text-xs text-white/40 mt-1 flex items-center gap-1">
                            <MapPin className="w-3 h-3" /> {shift.location}
                          </p>
                        )}
                        
                        {/* Swap Button - Only show for future shifts */}
                        {!isPastShift && (
                          <button
                            onClick={() => handleSwapClick(shift)}
                            className="mt-3 w-full py-1.5 bg-purple-600/50 hover:bg-purple-600 rounded-lg text-xs transition-colors flex items-center justify-center gap-1"
                          >
                            <RefreshCw className="w-3 h-3" />
                            Request Swap
                          </button>
                        )}
                        
                        {isPastShift && (
                          <p className="mt-2 text-xs text-white/40 text-center">Past shift</p>
                        )}
                      </div>
                    );
                  })}
                  {getShiftsForDay(day).length === 0 && (
                    <p className="text-xs text-white/40 text-center py-4">No shift</p>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* No Shifts Message */}
      {myShiftsThisWeek.length === 0 && (
        <div className="text-center py-12 glass-effect rounded-xl">
          <Calendar className="w-12 h-12 text-white/20 mx-auto mb-3" />
          <p className="text-white/60">No shifts scheduled this week</p>
          <p className="text-sm text-white/40 mt-1">Check back later for updates</p>
        </div>
      )}

      {/* Shift Swap Wizard Modal - Same as original but with fixed logic */}
      {showSwapModal && (
        <>
          <div className="fixed inset-0 bg-black/80 z-50" onClick={resetModal} />
          <div className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-50 w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="glass-effect rounded-2xl p-6">
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-xl font-semibold">Request Shift Swap</h3>
                <button onClick={resetModal} className="text-white/60 hover:text-white">
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Selected Shift Display */}
              {selectedShift && (
                <div className="mb-4 p-3 bg-blue-500/10 rounded-lg border border-blue-500/30">
                  <p className="text-xs text-blue-400 mb-1">Your Selected Shift:</p>
                  <p className="font-medium">{selectedShift.date}</p>
                  <p className="text-sm text-white/60">{selectedShift.startTime} - {selectedShift.endTime}</p>
                  {selectedShift.position && (
                    <p className="text-xs text-white/40 mt-1">{selectedShift.position}</p>
                  )}
                </div>
              )}

              {/* Step Progress */}
              <div className="flex items-center justify-between mb-6">
                {[1, 2, 3, 4].map((s) => (
                  <React.Fragment key={s}>
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                      step >= s ? 'bg-purple-600 text-white' : 'bg-white/20 text-white/40'
                    }`}>
                      {s}
                    </div>
                    {s < 4 && <div className={`flex-1 h-1 mx-2 rounded-full ${step > s ? 'bg-purple-600' : 'bg-white/20'}`} />}
                  </React.Fragment>
                ))}
              </div>

              {/* Step 1: Confirm Shift */}
              {step === 1 && (
                <div>
                  <p className="text-sm text-white/60 mb-4">
                    You've selected to swap this shift:
                  </p>
                  <div className="p-3 bg-blue-500/10 rounded-lg mb-4">
                    <p className="font-medium">{selectedShift.date}</p>
                    <p className="text-sm text-white/60">{selectedShift.startTime} - {selectedShift.endTime}</p>
                    {selectedShift.position && (
                      <p className="text-xs text-white/40 mt-1">{selectedShift.position}</p>
                    )}
                  </div>
                  <button
                    onClick={() => setStep(2)}
                    className="w-full py-2 bg-purple-600 rounded-lg hover:bg-purple-700 transition-colors"
                  >
                    Continue →
                  </button>
                </div>
              )}

              {/* Step 2: Select Employee to swap with */}
              {step === 2 && (
                <div>
                  <p className="text-sm text-white/60 mb-4">Select the employee you want to swap with:</p>
                  <div className="space-y-2 max-h-64 overflow-y-auto">
                    {otherEmployees.length === 0 ? (
                      <p className="text-center text-white/40 py-4">No other employees found</p>
                    ) : (
                      otherEmployees.map(emp => (
                        <button
                          key={emp.id}
                          onClick={() => {
                            setSelectedTargetEmployee(emp);
                            setStep(3);
                          }}
                          className="w-full p-3 rounded-lg text-left bg-white/5 hover:bg-white/10 transition-all flex items-center gap-3"
                        >
                          <div className="w-10 h-10 rounded-full bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center text-white font-semibold">
                            {emp.name?.[0] || emp.email?.[0]}
                          </div>
                          <div>
                            <p className="font-medium">{emp.name}</p>
                            <p className="text-xs text-white/40">{emp.email}</p>
                          </div>
                        </button>
                      ))
                    )}
                  </div>
                  <button
                    onClick={() => setStep(1)}
                    className="w-full mt-4 py-2 bg-white/10 rounded-lg hover:bg-white/20 transition-colors"
                  >
                    ← Back
                  </button>
                </div>
              )}

              {/* Step 3: Select Target Shift from that employee */}
              {step === 3 && selectedTargetEmployee && (
                <div>
                  <p className="text-sm text-white/60 mb-4">
                    Select a shift from <span className="text-purple-400">{selectedTargetEmployee.name}</span> to swap with:
                  </p>
                  
                  {loadingShifts ? (
                    <div className="flex justify-center py-8">
                      <Loader className="w-6 h-6 text-purple-400 animate-spin" />
                    </div>
                  ) : (
                    <div className="space-y-2 max-h-64 overflow-y-auto">
                      {getSelectedEmployeeShifts().length === 0 ? (
                        <div className="text-center py-8">
                          <p className="text-white/60">No upcoming shifts found for {selectedTargetEmployee.name}</p>
                          <p className="text-xs text-white/40 mt-2">They may not have any future shifts scheduled</p>
                        </div>
                      ) : (
                        getSelectedEmployeeShifts().map(shift => (
                          <button
                            key={shift.id}
                            onClick={() => {
                              setSelectedTargetShift(shift);
                              setStep(4);
                            }}
                            className={`w-full p-3 rounded-lg text-left transition-all ${
                              selectedTargetShift?.id === shift.id
                                ? 'bg-purple-600/20 border border-purple-500'
                                : 'bg-white/5 hover:bg-white/10'
                            }`}
                          >
                            <p className="font-medium">{shift.date}</p>
                            <p className="text-sm text-white/60">{shift.startTime} - {shift.endTime}</p>
                            {shift.position && (
                              <p className="text-xs text-white/40 mt-1">{shift.position}</p>
                            )}
                            {shift.location && (
                              <p className="text-xs text-white/40 mt-1 flex items-center gap-1">
                                <MapPin className="w-3 h-3" /> {shift.location}
                              </p>
                            )}
                          </button>
                        ))
                      )}
                    </div>
                  )}
                  
                  <button
                    onClick={() => setStep(2)}
                    className="w-full mt-4 py-2 bg-white/10 rounded-lg hover:bg-white/20 transition-colors"
                  >
                    ← Back
                  </button>
                </div>
              )}

              {/* Step 4: Reason & Submit */}
              {step === 4 && (
                <div>
                  <p className="text-sm text-white/60 mb-4">Provide a reason for the swap request:</p>
                  <textarea
                    value={swapReason}
                    onChange={(e) => setSwapReason(e.target.value)}
                    rows="4"
                    placeholder="e.g., I have a doctor's appointment, family emergency, need to cover another shift, etc..."
                    className="w-full px-4 py-2 bg-white/10 border border-white/20 rounded-lg text-white resize-none mb-4"
                  />
                  
                  {/* Summary */}
                  <div className="p-3 bg-white/5 rounded-lg mb-4">
                    <p className="text-xs text-white/40 mb-2">Swap Summary:</p>
                    <div className="space-y-2 text-sm">
                      <div className="flex items-center justify-between">
                        <span className="text-blue-400">Your shift:</span>
                        <span>{selectedShift?.date} ({selectedShift?.startTime}-{selectedShift?.endTime})</span>
                      </div>
                      <div className="flex items-center justify-center">
                        <RefreshCw className="w-4 h-4 text-purple-400" />
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-purple-400">{selectedTargetEmployee?.name}'s shift:</span>
                        <span>{selectedTargetShift?.date} ({selectedTargetShift?.startTime}-{selectedTargetShift?.endTime})</span>
                      </div>
                    </div>
                  </div>
                  
                  <div className="flex gap-3">
                    <button
                      onClick={() => setStep(3)}
                      className="flex-1 px-4 py-2 bg-white/10 rounded-lg hover:bg-white/20"
                    >
                      Back
                    </button>
                    <button
                      onClick={handleRequestSwap}
                      disabled={!swapReason.trim()}
                      className="flex-1 px-4 py-2 bg-purple-600 rounded-lg hover:bg-purple-700 disabled:opacity-50 flex items-center justify-center gap-2"
                    >
                      <Send className="w-4 h-4" />
                      Send Swap Request
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default EmployeeScheduleView;
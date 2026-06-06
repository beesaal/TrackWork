import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { collection, query, where, onSnapshot, addDoc, updateDoc, deleteDoc, doc, orderBy, getDocs, getDoc, writeBatch } from 'firebase/firestore';
import { db } from '@/services/firebase/config';
import { useAuth } from '@/core/auth/AuthContext';
import { getCompanyPath } from '@/shared/utils/firestorePaths';
import { useNotification } from '@/core/notifications/useNotification';
import { logError } from '@/shared/utils/errorHandler';

const ScheduleContext = createContext();

export const useSchedule = () => {
  const context = useContext(ScheduleContext);
  if (!context) {
    throw new Error('useSchedule must be used within ScheduleProvider');
  }
  return context;
};

export const ScheduleProvider = ({ children }) => {
  const { user, companyName, userRole } = useAuth();
  const { showSuccess, showError } = useNotification();
  
  const [schedules, setSchedules] = useState([]);
  const [shiftSwaps, setShiftSwaps] = useState([]);
  const [loading, setLoading] = useState(true);
  const [employees, setEmployees] = useState([]);

  // Fetch all employees
  useEffect(() => {
    if (!companyName) return;

    const fetchEmployees = async () => {
      try {
        const usersRef = collection(db, getCompanyPath(companyName), 'users');
        const q = query(usersRef, where('role', '==', 'employee'));
        const snapshot = await getDocs(q);
        const employeesList = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        setEmployees(employeesList);
      } catch (error) {
        logError(error, 'FetchEmployees');
        setEmployees([]);
      }
    };
    
    fetchEmployees();
  }, [companyName]);

  // Fetch schedules for current user
  useEffect(() => {
    if (!companyName) {
      setLoading(false);
      return;
    }

    const schedulesRef = collection(db, getCompanyPath(companyName), 'schedules');
    
    let q;
    if (userRole === 'admin') {
      q = query(schedulesRef, orderBy('date', 'desc'));
    } else {
      q = query(schedulesRef, where('employeeId', '==', user?.uid), orderBy('date', 'desc'));
    }
    
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const schedulesData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setSchedules(schedulesData);
      setLoading(false);
    }, (error) => {
      logError(error, 'FetchSchedules');
      if (error.code === 'failed-precondition' && error.message.includes('index')) {
        const fallbackQuery = userRole === 'admin' 
          ? schedulesRef
          : query(schedulesRef, where('employeeId', '==', user?.uid));
        
        const fallbackUnsubscribe = onSnapshot(fallbackQuery, (snapshot) => {
          const schedulesData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
          schedulesData.sort((a, b) => new Date(b.date) - new Date(a.date));
          setSchedules(schedulesData);
          setLoading(false);
        });
        return () => fallbackUnsubscribe();
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, [companyName, userRole, user]);

  // Fetch shift swap requests
  useEffect(() => {
    if (!companyName) return;

    const swapsRef = collection(db, getCompanyPath(companyName), 'shiftSwapRequests');
    let q;
    
    if (userRole === 'admin') {
      q = query(swapsRef, orderBy('createdAt', 'desc'));
    } else {
      q = query(swapsRef, where('fromEmployeeId', '==', user?.uid), orderBy('createdAt', 'desc'));
    }
    
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const swapsData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setShiftSwaps(swapsData);
    }, (error) => {
      logError(error, 'FetchShiftSwaps');
      setShiftSwaps([]);
    });

    return () => unsubscribe();
  }, [companyName, userRole, user]);

  // Create schedule
  const createSchedule = useCallback(async (scheduleData) => {
    if (!companyName) {
      showError('Company not found');
      return;
    }
    
    try {
      const schedulesRef = collection(db, getCompanyPath(companyName), 'schedules');
      const newSchedule = {
        ...scheduleData,
        status: 'scheduled',
        createdBy: user?.uid,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };
      const docRef = await addDoc(schedulesRef, newSchedule);
      showSuccess(`Shift scheduled for ${scheduleData.employeeName}`);
      return docRef.id;
    } catch (error) {
      logError(error, 'CreateSchedule');
      showError(error, {}, { message: 'Failed to create schedule' });
      throw error;
    }
  }, [companyName, user, showSuccess, showError]);

  // Update schedule
  const updateSchedule = useCallback(async (scheduleId, updates) => {
    if (!companyName) return;
    
    try {
      const scheduleRef = doc(db, getCompanyPath(companyName), 'schedules', scheduleId);
      await updateDoc(scheduleRef, {
        ...updates,
        updatedAt: new Date().toISOString()
      });
      showSuccess('Schedule updated');
    } catch (error) {
      logError(error, 'UpdateSchedule');
      showError(error, {}, { message: 'Failed to update schedule' });
    }
  }, [companyName, showSuccess, showError]);

  // Delete schedule
  const deleteSchedule = useCallback(async (scheduleId) => {
    if (!companyName) return;
    
    try {
      const scheduleRef = doc(db, getCompanyPath(companyName), 'schedules', scheduleId);
      await deleteDoc(scheduleRef);
      showSuccess('Shift deleted');
    } catch (error) {
      logError(error, 'DeleteSchedule');
      showError(error, {}, { message: 'Failed to delete shift' });
    }
  }, [companyName, showSuccess, showError]);

  // Request shift swap
  const requestShiftSwap = useCallback(async (fromShift, toEmployeeId, toEmployeeName, toShift, reason) => {
    if (!companyName) {
      showError('Company not found');
      return;
    }
    
    try {
      const swapsRef = collection(db, getCompanyPath(companyName), 'shiftSwapRequests');
      
      const swapRequest = {
        fromEmployeeId: user?.uid,
        fromEmployeeName: user?.displayName || user?.email?.split('@')[0] || 'Employee',
        toEmployeeId: toEmployeeId,
        toEmployeeName: toEmployeeName,
        fromShiftId: fromShift.id,
        fromShiftDetails: {
          date: fromShift.date,
          startTime: fromShift.startTime,
          endTime: fromShift.endTime,
          position: fromShift.position || '',
          location: fromShift.location || ''
        },
        toShiftId: toShift.id,
        toShiftDetails: {
          date: toShift.date,
          startTime: toShift.startTime,
          endTime: toShift.endTime,
          position: toShift.position || '',
          location: toShift.location || ''
        },
        reason: reason,
        status: 'pending',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };
      
      const docRef = await addDoc(swapsRef, swapRequest);
      showSuccess(`Swap request sent to ${toEmployeeName}. Waiting for admin approval.`);
      return docRef.id;
    } catch (error) {
      logError(error, 'RequestShiftSwap');
      showError(error, {}, { message: 'Failed to request swap' });
      throw error;
    }
  }, [companyName, user, showSuccess, showError]);

  // Approve shift swap
  const approveShiftSwap = useCallback(async (swapId) => {
    if (!companyName) return;
    
    try {
      const swapRef = doc(db, getCompanyPath(companyName), 'shiftSwapRequests', swapId);
      const swapSnap = await getDoc(swapRef);
      
      if (!swapSnap.exists()) {
        showError('Swap request not found');
        return;
      }
      
      const swapData = swapSnap.data();
      
      if (swapData.status !== 'pending') {
        showError('This swap request has already been processed');
        return;
      }
      
      const fromShiftRef = doc(db, getCompanyPath(companyName), 'schedules', swapData.fromShiftId);
      const toShiftRef = doc(db, getCompanyPath(companyName), 'schedules', swapData.toShiftId);
      
      const fromShiftSnap = await getDoc(fromShiftRef);
      const toShiftSnap = await getDoc(toShiftRef);
      
      if (!fromShiftSnap.exists() || !toShiftSnap.exists()) {
        showError('One of the shifts no longer exists');
        return;
      }
      
      const batch = writeBatch(db);
      
      batch.update(fromShiftRef, {
        employeeId: swapData.toEmployeeId,
        employeeName: swapData.toEmployeeName,
        swappedFrom: swapData.fromEmployeeId,
        swappedAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      });
      
      batch.update(toShiftRef, {
        employeeId: swapData.fromEmployeeId,
        employeeName: swapData.fromEmployeeName,
        swappedFrom: swapData.toEmployeeId,
        swappedAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      });
      
      batch.update(swapRef, {
        status: 'approved',
        approvedBy: user?.uid,
        approvedByName: user?.displayName || 'Admin',
        processedAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      });
      
      await batch.commit();
      
      showSuccess('Shift swap approved!');
      
    } catch (error) {
      logError(error, 'ApproveShiftSwap');
      showError(error, {}, { message: 'Failed to approve swap' });
    }
  }, [companyName, user, showSuccess, showError]);

  // Reject shift swap
  const rejectShiftSwap = useCallback(async (swapId) => {
    if (!companyName) return;
    
    try {
      const swapRef = doc(db, getCompanyPath(companyName), 'shiftSwapRequests', swapId);
      const swapSnap = await getDoc(swapRef);
      
      if (!swapSnap.exists()) {
        showError('Swap request not found');
        return;
      }
      
      await updateDoc(swapRef, {
        status: 'rejected',
        rejectedBy: user?.uid,
        rejectedByName: user?.displayName || 'Admin',
        processedAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      });
      
      showSuccess('Shift swap rejected');
    } catch (error) {
      logError(error, 'RejectShiftSwap');
      showError(error, {}, { message: 'Failed to reject swap' });
    }
  }, [companyName, user, showSuccess, showError]);

  const value = {
    schedules,
    shiftSwaps,
    employees,
    loading,
    createSchedule,
    updateSchedule,
    deleteSchedule,
    requestShiftSwap,
    approveShiftSwap,
    rejectShiftSwap
  };

  return (
    <ScheduleContext.Provider value={value}>
      {children}
    </ScheduleContext.Provider>
  );
};
// src/core/tasks/TaskContext.jsx
import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { collection, query, where, onSnapshot, addDoc, updateDoc, deleteDoc, doc, orderBy } from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { db, storage } from '@/services/firebase/config';
import { useAuth } from '@/core/auth/AuthContext';
import { getCompanyTasksRef, getCompanySubmissionsRef } from '@/shared/utils/firestorePaths';
import { useNotification } from '@/core/notifications/useNotification';
import { TASK_STATUS } from '@/shared/constants/taskConstants';
import { logError } from '@/shared/utils/errorHandler';

const TaskContext = createContext();

export const useTasks = () => {
  const context = useContext(TaskContext);
  if (!context) {
    throw new Error('useTasks must be used within TaskProvider');
  }
  return context;
};

export const TaskProvider = ({ children }) => {
  const { user, userRole, companyName } = useAuth();
  const { showSuccess, showError } = useNotification();
  const [tasks, setTasks] = useState([]);
  const [pendingSubmissions, setPendingSubmissions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({ pending: 0, approved: 0, submitted: 0 });

  // Wait for user to be loaded before setting up listeners
  useEffect(() => {
    // Don't set up listeners if user is null (not authenticated yet)
    if (!user) {
      setLoading(false);
      return;
    }
    
    if (!companyName) {
      setLoading(false);
      return;
    }

    const tasksRef = getCompanyTasksRef(companyName);
    const tasksQuery = userRole === 'admin' 
      ? query(tasksRef, orderBy('createdAt', 'desc'))
      : query(tasksRef, where('assignedTo', 'array-contains', user.uid), orderBy('createdAt', 'desc'));

    const unsubscribeTasks = onSnapshot(tasksQuery, (snapshot) => {
      const taskData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setTasks(taskData);
      
      if (userRole === 'admin') {
        setStats({
          submitted: taskData.filter(t => t.status === TASK_STATUS.SUBMITTED).length,
          approved: taskData.filter(t => t.status === TASK_STATUS.APPROVED).length,
          pending: taskData.filter(t => t.status === TASK_STATUS.PENDING).length
        });
      }
      setLoading(false);
    }, (error) => {
      logError(error, 'TaskListener');
      setLoading(false);
    });

    const submissionsRef = getCompanySubmissionsRef(companyName);
    const submissionsQuery = userRole === 'admin'
      ? query(submissionsRef, where('status', '==', TASK_STATUS.SUBMITTED), orderBy('submittedAt', 'desc'))
      : query(submissionsRef, where('submittedBy', '==', user.uid), orderBy('submittedAt', 'desc'));

    const unsubscribeSubmissions = onSnapshot(submissionsQuery, (snapshot) => {
      setPendingSubmissions(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    }, (error) => {
      logError(error, 'SubmissionsListener');
    });

    return () => {
      unsubscribeTasks();
      unsubscribeSubmissions();
    };
  }, [companyName, userRole, user?.uid, user]); // Added user to dependencies

  const createTask = useCallback(async (taskData) => {
    if (!user) {
      showError('Please log in to create tasks');
      throw new Error('User not authenticated');
    }
    
    try {
      const tasksRef = getCompanyTasksRef(companyName);
      const docRef = await addDoc(tasksRef, {
        ...taskData,
        createdBy: user.uid,
        createdAt: new Date().toISOString(),
        status: TASK_STATUS.PENDING,
        updatedAt: new Date().toISOString()
      });
      showSuccess('Task created successfully');
      return docRef.id;
    } catch (error) {
      logError(error, 'CreateTask');
      showError(error);
      throw error;
    }
  }, [companyName, user, showSuccess, showError]);

  const updateTask = useCallback(async (taskId, updates) => {
    if (!user) {
      showError('Please log in to update tasks');
      throw new Error('User not authenticated');
    }
    
    try {
      const taskRef = doc(db, getCompanyTasksRef(companyName).path, taskId);
      await updateDoc(taskRef, { ...updates, updatedAt: new Date().toISOString() });
      showSuccess('Task updated');
    } catch (error) {
      logError(error, 'UpdateTask');
      showError(error);
      throw error;
    }
  }, [companyName, showSuccess, showError]);

  const deleteTask = useCallback(async (taskId) => {
    if (!user) {
      showError('Please log in to delete tasks');
      throw new Error('User not authenticated');
    }
    
    try {
      const taskRef = doc(db, getCompanyTasksRef(companyName).path, taskId);
      await deleteDoc(taskRef);
      showSuccess('Task deleted');
    } catch (error) {
      logError(error, 'DeleteTask');
      showError(error);
      throw error;
    }
  }, [companyName, showSuccess, showError]);

  const submitTask = useCallback(async (taskId, submissionData, files = []) => {
    if (!user) {
      showError('Please log in to submit tasks');
      throw new Error('User not authenticated');
    }
    
    if (!companyName) {
      showError('Company not found');
      throw new Error('Company not found');
    }
    
    try {
      const uploadedFiles = [];
      for (const file of files) {
        if (!file) continue;
        
        const fileName = `${Date.now()}_${file.name || 'photo.jpg'}`;
        const fileRef = ref(storage, `companies/${companyName}/tasks/${taskId}/${fileName}`);
        await uploadBytes(fileRef, file);
        const downloadURL = await getDownloadURL(fileRef);
        
        uploadedFiles.push({
          url: downloadURL,
          name: file.name || 'photo.jpg',
          type: file.type || 'image/jpeg'
        });
      }
      
      const submissionsRef = collection(db, 'companies', companyName, 'submissions');
      
      const submissionDoc = {
        taskId: taskId,
        taskTitle: submissionData.taskTitle,
        submittedBy: user.uid,
        submittedByName: user.displayName || user.email || 'User',
        submittedAt: new Date().toISOString(),
        status: 'submitted',
        verificationTypes: submissionData.verificationTypes || [],
        response: submissionData.response || {},
        files: uploadedFiles,
        createdAt: new Date().toISOString()
      };
      
      await addDoc(submissionsRef, submissionDoc);
      
      const taskRef = doc(db, 'companies', companyName, 'tasks', taskId);
      await updateDoc(taskRef, { 
        status: 'submitted',
        lastSubmissionAt: new Date().toISOString()
      });
      
      showSuccess('Task submitted for review!');
    } catch (error) {
      logError(error, 'SubmitTask');
      showError(error);
      throw error;
    }
  }, [companyName, user, showSuccess, showError]);

  const reviewSubmission = useCallback(async (submissionId, taskId, decision, feedback = '') => {
    if (!user) {
      showError('Please log in to review submissions');
      throw new Error('User not authenticated');
    }
    
    try {
      const newStatus = decision === 'approve' ? TASK_STATUS.APPROVED : TASK_STATUS.REJECTED;
      
      const submissionRef = doc(db, getCompanySubmissionsRef(companyName).path, submissionId);
      await updateDoc(submissionRef, { 
        status: newStatus, 
        reviewedBy: user.uid, 
        reviewedAt: new Date().toISOString(), 
        feedback 
      });
      
      const taskRef = doc(db, getCompanyTasksRef(companyName).path, taskId);
      await updateDoc(taskRef, { status: newStatus, reviewFeedback: feedback });
      
      showSuccess(`Task ${decision === 'approve' ? 'approved' : 'rejected'}`);
    } catch (error) {
      logError(error, 'ReviewSubmission');
      showError(error);
      throw error;
    }
  }, [companyName, user, showSuccess, showError]);

  const value = {
    tasks,
    pendingSubmissions,
    stats,
    loading,
    createTask,
    updateTask,
    deleteTask,
    submitTask,
    reviewSubmission
  };

  return (
    <TaskContext.Provider value={value}>
      {children}
    </TaskContext.Provider>
  );
};
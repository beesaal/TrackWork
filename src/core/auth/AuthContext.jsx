import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { 
  createUserWithEmailAndPassword, 
  signInWithEmailAndPassword, 
  signOut, 
  onAuthStateChanged,
  updateProfile,
  updatePassword,
  GoogleAuthProvider,
  signInWithRedirect,
  getRedirectResult,
  reauthenticateWithCredential,
  EmailAuthProvider
} from 'firebase/auth';
import { doc, setDoc, getDoc, updateDoc } from 'firebase/firestore';
import { auth, db } from '@/services/firebase/config';
import { getCompanyUserDoc } from '@/shared/utils/firestorePaths';
import { useNotification } from '@/core/notifications/useNotification';
import { formatError, logError } from '@/shared/utils/errorHandler';


const AuthContext = createContext();

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
};

export const AuthProvider = ({ children }) => {
  const { showSuccess, showError } = useNotification();
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [userRole, setUserRole] = useState(null);
  const [companyName, setCompanyName] = useState(null);
  const [isRedirectProcessing, setIsRedirectProcessing] = useState(false);

  const normalizeCompanyName = (name) => {
    if (!name) return '';
    return name.toLowerCase().trim().replace(/[^a-z0-9]/g, '');
  };

  // Handle redirect result after Google sign-in
  useEffect(() => {
    const handleRedirectResult = async () => {
      if (isRedirectProcessing) return;
      
      try {
        const result = await getRedirectResult(auth);
        if (result) {
          setIsRedirectProcessing(true);
          const pendingCompany = localStorage.getItem('pending_google_company');
          const pendingAction = localStorage.getItem('pending_google_action');
          
          if (pendingCompany && pendingAction) {
            localStorage.removeItem('pending_google_company');
            localStorage.removeItem('pending_google_action');
            
            if (pendingAction === 'login') {
              const userDoc = await getDoc(getCompanyUserDoc(pendingCompany, result.user.uid));
              if (!userDoc.exists()) {
                await auth.signOut();
                showError({ code: 'user/not-found-in-company' }, { companyName: pendingCompany });
                window.location.href = '/login';
                setIsRedirectProcessing(false);
                return;
              }
              const userData = userDoc.data();
              localStorage.setItem('trackwork_company', pendingCompany);
              localStorage.setItem('trackwork_role', userData.role);
              setCompanyName(pendingCompany);
              setUserRole(userData.role);
              setUser(result.user);
              showSuccess(`Welcome back, ${userData.name || 'User'}!`);
              window.location.replace(userData.role === 'admin' ? '/admin' : '/employee');
            } 
            else if (pendingAction === 'signup') {
              const displayCompanyName = pendingCompany.toUpperCase();
              
              const companyDoc = await getDoc(doc(db, 'companies', pendingCompany));
              if (!companyDoc.exists()) {
                await setDoc(doc(db, 'companies', pendingCompany), {
                  name: displayCompanyName,
                  normalizedName: pendingCompany,
                  createdAt: new Date().toISOString(),
                  createdBy: result.user.uid,
                  settings: { allowFileUploads: true }
                });
              }
              
              const userDocRef = getCompanyUserDoc(pendingCompany, result.user.uid);
              const userDoc = await getDoc(userDocRef);
              
              if (!userDoc.exists()) {
                await setDoc(userDocRef, {
                  uid: result.user.uid,
                  name: result.user.displayName || result.user.email?.split('@')[0] || 'User',
                  email: result.user.email,
                  role: 'admin',
                  companyName: pendingCompany,
                  createdAt: new Date().toISOString(),
                  status: 'active',
                  avatar: result.user.photoURL || null,
                  theme: 'dark'
                });
              }
              
              localStorage.setItem('trackwork_company', pendingCompany);
              localStorage.setItem('trackwork_role', 'admin');
              setCompanyName(pendingCompany);
              setUserRole('admin');
              setUser(result.user);
              showSuccess(`Welcome! Company "${displayCompanyName}" created.`);
              window.location.replace('/admin');
            }
          }
          setIsRedirectProcessing(false);
        }
      } catch (error) {
        logError(error, 'AuthRedirectResult');
        setIsRedirectProcessing(false);
        localStorage.removeItem('pending_google_company');
        localStorage.removeItem('pending_google_action');
        
        if (window.location.search) {
          window.location.href = '/login';
        } else {
          showError(error);
        }
      }
    };
    
    handleRedirectResult();
  }, []);

  // Listen for auth state changes
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setLoading(true);
      
      if (firebaseUser) {
        setUser(firebaseUser);
        let storedCompany = localStorage.getItem('trackwork_company');
        let storedRole = localStorage.getItem('trackwork_role');
        
        if (storedCompany && storedRole) {
          try {
            const userDocRef = getCompanyUserDoc(storedCompany, firebaseUser.uid);
            const userDoc = await getDoc(userDocRef);
            
            if (userDoc.exists()) {
              const userData = userDoc.data();
              if (userData.role === storedRole) {
                setCompanyName(storedCompany);
                setUserRole(storedRole);
                setLoading(false);
                return;
              }
            } else {
              const newUserData = {
                uid: firebaseUser.uid,
                name: firebaseUser.displayName || firebaseUser.email?.split('@')[0] || 'User',
                email: firebaseUser.email,
                role: storedRole,
                companyName: storedCompany,
                createdAt: new Date().toISOString(),
                status: 'active',
                theme: 'dark'
              };
              await setDoc(userDocRef, newUserData);
              setCompanyName(storedCompany);
              setUserRole(storedRole);
              setLoading(false);
              return;
            }
          } catch (error) {
            logError(error, 'AuthStateChange');
          }
        }
        
        setUser(firebaseUser);
        setLoading(false);
      } else {
        setUser(null);
        setUserRole(null);
        setCompanyName(null);
        localStorage.removeItem('trackwork_company');
        localStorage.removeItem('trackwork_role');
        setLoading(false);
      }
    });

    return () => unsubscribe();
  }, []);

  const signup = useCallback(async (email, password, name, inputCompanyName) => {
    try {
      const normalizedCompanyName = normalizeCompanyName(inputCompanyName);
      const displayCompanyName = inputCompanyName.trim().toUpperCase();
      
      const existingCompany = await getDoc(doc(db, 'companies', normalizedCompanyName));
      if (existingCompany.exists()) {
        showError({ code: 'company/already-exists' }, { companyName: displayCompanyName });
        throw new Error('Company already exists');
      }
      
      const userCredential = await createUserWithEmailAndPassword(auth, email, password);
      const firebaseUser = userCredential.user;
      await updateProfile(firebaseUser, { displayName: name });
      
      await setDoc(doc(db, 'companies', normalizedCompanyName), {
        name: displayCompanyName,
        normalizedName: normalizedCompanyName,
        createdAt: new Date().toISOString(),
        createdBy: firebaseUser.uid,
        settings: { allowFileUploads: true }
      });
      
      const userDocRef = getCompanyUserDoc(normalizedCompanyName, firebaseUser.uid);
      await setDoc(userDocRef, {
        uid: firebaseUser.uid,
        name: name,
        email: email,
        role: 'admin',
        companyName: normalizedCompanyName,
        createdAt: new Date().toISOString(),
        status: 'active',
        theme: 'dark'
      });
      
      await new Promise(resolve => setTimeout(resolve, 500));
      
      localStorage.setItem('trackwork_company', normalizedCompanyName);
      localStorage.setItem('trackwork_role', 'admin');
      setCompanyName(normalizedCompanyName);
      setUserRole('admin');
      
      showSuccess(`Welcome ${name}! Company "${displayCompanyName}" created.`);
      return { user: firebaseUser, role: 'admin', companyName: normalizedCompanyName };
    } catch (error) {
      logError(error, 'Signup');
      showError(error, { companyName: inputCompanyName, email });
      throw error;
    }
  }, [showError, showSuccess]);

  const login = useCallback(async (email, password, inputCompanyName) => {
    try {
      const normalizedInputCompany = normalizeCompanyName(inputCompanyName);
      
      const companyDoc = await getDoc(doc(db, 'companies', normalizedInputCompany));
      if (!companyDoc.exists()) {
        showError({ code: 'company/not-found' }, { companyName: inputCompanyName });
        throw new Error('Company not found');
      }
      
      const userCredential = await signInWithEmailAndPassword(auth, email, password);
      const firebaseUser = userCredential.user;
      
      await new Promise(resolve => setTimeout(resolve, 500));
      
      const userDocRef = getCompanyUserDoc(normalizedInputCompany, firebaseUser.uid);
      const userDoc = await getDoc(userDocRef);
      
      if (!userDoc.exists()) {
        await auth.signOut();
        showError({ code: 'user/not-found-in-company' }, { companyName: inputCompanyName });
        throw new Error('User not found in company');
      }
      
      const userData = userDoc.data();
      
      if (userData.status !== 'active') {
        await signOut(auth);
        showError({ code: 'user/not-active' });
        throw new Error('Account not active');
      }
      
      localStorage.setItem('trackwork_company', normalizedInputCompany);
      localStorage.setItem('trackwork_role', userData.role);
      setCompanyName(normalizedInputCompany);
      setUserRole(userData.role);
      
      showSuccess(`Welcome back, ${userData.name || 'User'}!`);
      return { user: firebaseUser, role: userData.role, companyName: normalizedInputCompany };
      
    } catch (error) {
      logError(error, 'Login');
      showError(error, { companyName: inputCompanyName, email });
      throw error;
    }
  }, [showError, showSuccess]);

  const signInWithGoogle = useCallback(async (inputCompanyName) => {
    try {
      const normalizedInputCompany = normalizeCompanyName(inputCompanyName);
      
      const companyDoc = await getDoc(doc(db, 'companies', normalizedInputCompany));
      if (!companyDoc.exists()) {
        showError({ code: 'company/not-found' }, { companyName: inputCompanyName });
        throw new Error('Company not found');
      }
      
      localStorage.setItem('pending_google_company', normalizedInputCompany);
      localStorage.setItem('pending_google_action', 'login');
      
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: 'select_account' });
      
      await signInWithRedirect(auth, provider);
      return new Promise(() => {});
    } catch (error) {
      logError(error, 'GoogleSignIn');
      localStorage.removeItem('pending_google_company');
      localStorage.removeItem('pending_google_action');
      showError(error, { companyName: inputCompanyName });
      throw error;
    }
  }, [showError]);

  const signUpWithGoogle = useCallback(async (inputCompanyName) => {
    try {
      const normalizedCompanyName = normalizeCompanyName(inputCompanyName);
      const displayCompanyName = inputCompanyName.trim().toUpperCase();
      
      const companyDoc = await getDoc(doc(db, 'companies', normalizedCompanyName));
      if (companyDoc.exists()) {
        showError({ code: 'company/already-exists' }, { companyName: displayCompanyName });
        throw new Error('Company already exists');
      }
      
      localStorage.setItem('pending_google_company', normalizedCompanyName);
      localStorage.setItem('pending_google_action', 'signup');
      
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: 'select_account' });
      
      await signInWithRedirect(auth, provider);
      return new Promise(() => {});
    } catch (error) {
      logError(error, 'GoogleSignUp');
      localStorage.removeItem('pending_google_company');
      localStorage.removeItem('pending_google_action');
      showError(error, { companyName: inputCompanyName });
      throw error;
    }
  }, [showError]);

  const logout = useCallback(async () => {
    try {
      await signOut(auth);
      localStorage.removeItem('trackwork_company');
      localStorage.removeItem('trackwork_role');
      localStorage.removeItem('pending_google_company');
      localStorage.removeItem('pending_google_action');
      if (user) {
        localStorage.removeItem(`trackwork_theme_${user.uid}`);
      }
      setCompanyName(null);
      setUserRole(null);
      setUser(null);
      showSuccess('Logged out successfully');
    } catch (error) {
      logError(error, 'Logout');
      showError(error);
    }
  }, [user, showError, showSuccess]);

  const createEmployee = useCallback(async (email, password, name) => {
    try {
      const idToken = await user.getIdToken();
      
      const response = await fetch('https://us-central1-trackwork-saas.cloudfunctions.net/createEmployee', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${idToken}`
        },
        body: JSON.stringify({
          email,
          password,
          name,
          companyName: companyName
        })
      });
      
      if (!response.ok) {
        const error = await response.json();
        if (error.error && error.error.includes('already-exists')) {
          showError({ code: 'employee/email-exists' }, { email });
          throw new Error('Email already exists');
        }
        if (error.error && error.error.includes('permission-denied')) {
          showError({ code: 'employee/permission-denied' });
          throw new Error('Permission denied');
        }
        showError(error.error || 'Failed to create employee');
        throw new Error(error.error || 'Failed to create employee');
      }
      
      const result = await response.json();
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      showSuccess(`Employee ${name} created successfully!`);
      return result;
      
    } catch (error) {
      logError(error, 'CreateEmployee');
      throw error;
    }
  }, [user, companyName, showError, showSuccess]);

  const updateUserProfile = useCallback(async (updates) => {
    try {
      if (companyName) {
        const userCompanyRef = getCompanyUserDoc(companyName, user.uid);
        await setDoc(userCompanyRef, updates, { merge: true });
      }
      if (updates.name && user) {
        await updateProfile(user, { displayName: updates.name });
      }
      showSuccess('Profile updated successfully');
      return true;
    } catch (error) {
      logError(error, 'UpdateProfile');
      showError(error);
      throw error;
    }
  }, [user, companyName, showError, showSuccess]);

  const updateUserPassword = useCallback(async (currentPassword, newPassword) => {
    if (!user) {
      showError('No user is currently logged in. Please log in again.');
      throw new Error('No user logged in');
    }
    
    if (!user.email) {
      showError('User email not found. Please log in again.');
      throw new Error('User email not found');
    }
    
    try {
      const credential = EmailAuthProvider.credential(user.email, currentPassword);
      await reauthenticateWithCredential(user, credential);
      await updatePassword(user, newPassword);
      showSuccess('Password updated successfully');
      return true;
    } catch (error) {
      logError(error, 'UpdatePassword');
      showError(error);
      throw error;
    }
  }, [user, showError, showSuccess]);

  const updateUserTheme = useCallback(async (theme) => {
    if (!companyName || !user) return false;
    
    try {
      const userRef = getCompanyUserDoc(companyName, user.uid);
      await updateDoc(userRef, { theme: theme });
      localStorage.setItem(`trackwork_theme_${user.uid}`, theme);
      showSuccess(`Theme updated to ${theme}`);
      return true;
    } catch (error) {
      logError(error, 'UpdateTheme');
      showError(error);
      return false;
    }
  }, [user, companyName, showError, showSuccess]);

  const getUserTheme = useCallback(() => {
    if (!user) return 'dark';
    return localStorage.getItem(`trackwork_theme_${user.uid}`) || 'dark';
  }, [user]);

  const loadUserTheme = useCallback(async () => {
    if (!companyName || !user) return 'dark';
    
    try {
      const userDoc = await getDoc(getCompanyUserDoc(companyName, user.uid));
      if (userDoc.exists()) {
        const userData = userDoc.data();
        const theme = userData.theme || 'dark';
        localStorage.setItem(`trackwork_theme_${user.uid}`, theme);
        return theme;
      }
    } catch (error) {
      logError(error, 'LoadTheme');
    }
    return 'dark';
  }, [user, companyName]);

  const value = {
    user,
    userRole,
    companyName,
    loading,
    signup,
    login,
    signInWithGoogle,
    signUpWithGoogle,
    logout,
    createEmployee,
    updateUserProfile,
    updateUserPassword,
    updateUserTheme,
    getUserTheme,
    loadUserTheme,
    isAdmin: userRole === 'admin',
    isEmployee: userRole === 'employee'
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};
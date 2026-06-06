import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { Capacitor } from '@capacitor/core';
import { useAuth } from '@/core/auth/AuthContext';
import { PageLoader } from '@/shared/components/ui/LoadingSpinner';
import Sidebar from '@/shared/components/layout/Sidebar';
import StatusBarManager from '@/shared/components/common/StatusBarManager';
import LoginScreen from '@/features/auth/LoginScreen';
import SignupScreen from '@/features/auth/SignupScreen';
import AdminDashboard from '@/features/admin/dashboard/AdminDashboard';
import UserManagement from '@/features/admin/users/UserManagement';
import ActivityLog from '@/features/admin/activity/ActivityLog';
import EmployeeDashboard from '@/features/employee/dashboard/EmployeeDashboard';
import MyTasks from '@/features/employee/tasks/MyTasks';
import LibraryScreen from '@/features/shared/library/LibraryScreen';
import SettingsScreen from '@/features/shared/settings/SettingsScreen';
import TeamScreen from '@/features/shared/team/TeamScreen';
import ExpiryProductsScreen from '@/features/shared/expiry/ExpiryProductsScreen';
import MessagesScreen from '@/features/shared/messages/MessagesScreen';
import AdminScheduleManager from '@/features/admin/schedule/AdminScheduleManager';
import EmployeeScheduleView from '@/features/employee/schedule/EmployeeScheduleView';
import ShiftSwapManagement from '@/features/admin/schedule/ShiftSwapManagement';

// ... rest of the file remains the same
// Component to handle auth redirects
const AuthRedirectHandler = ({ children }) => {
  const { loading, user } = useAuth();
  const [isHandlingRedirect, setIsHandlingRedirect] = React.useState(true);

  React.useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const hasAuthCode = urlParams.has('code') || urlParams.has('authuser');
    const hasRedirectFragment = window.location.hash?.includes('access_token');
    
    if ((hasAuthCode || hasRedirectFragment) && !user && !loading) {
      const timeout = setTimeout(() => {
        setIsHandlingRedirect(false);
      }, 2000);
      return () => clearTimeout(timeout);
    } else {
      if ((hasAuthCode || hasRedirectFragment) && user) {
        window.history.replaceState({}, document.title, window.location.pathname);
      }
      setIsHandlingRedirect(false);
    }
  }, [loading, user]);

  if (isHandlingRedirect && (window.location.search.includes('code') || window.location.hash.includes('access_token'))) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-gray-950 via-gray-900 to-black">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-white/60 text-lg">Completing sign in...</p>
          <p className="text-white/40 text-sm mt-2">Please wait</p>
        </div>
      </div>
    );
  }

  return children;
};

const ProtectedRoute = ({ children, allowedRoles }) => {
  const { user, userRole, loading } = useAuth();
  if (loading) return <PageLoader />;
  if (!user) return <Navigate to="/login" />;
  if (allowedRoles && !allowedRoles.includes(userRole)) {
    return <Navigate to={userRole === 'admin' ? '/admin' : '/employee'} />;
  }
  return children;
};

const AppLayout = ({ children }) => {
  const [isMobile, setIsMobile] = React.useState(false);
  const [statusBarHeight, setStatusBarHeight] = React.useState(0);
  
  React.useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 1024);
    };
    checkMobile();
    window.addEventListener('resize', checkMobile);
    
    const getStatusBarHeight = () => {
      if (Capacitor.isNativePlatform()) {
        const computedStyle = window.getComputedStyle(document.documentElement);
        const safeAreaTop = computedStyle.getPropertyValue('--sat');
        let height = parseInt(safeAreaTop) || 25;
        height = Math.min(height, 45);
        setStatusBarHeight(height);
      } else {
        setStatusBarHeight(0);
      }
    };
    
    getStatusBarHeight();
    window.addEventListener('resize', getStatusBarHeight);
    
    return () => {
      window.removeEventListener('resize', checkMobile);
      window.removeEventListener('resize', getStatusBarHeight);
    };
  }, []);
  
  const mobileTopPadding = statusBarHeight + 60;
  
  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-950 via-gray-900 to-black">
      <Sidebar />
      <main className="lg:ml-72">
        {isMobile && (
          <div className="w-full" style={{ height: `${mobileTopPadding}px` }} />
        )}
        <div className="p-4 md:p-6 lg:p-8">
          <div className="max-w-7xl mx-auto">{children}</div>
        </div>
      </main>
    </div>
  );
};

function AppRoutes() {
  const { userRole } = useAuth();
  return (
    <Routes>
      <Route path="/login" element={<LoginScreen />} />
      <Route path="/signup" element={<SignupScreen />} />
      
      <Route path="/admin" element={<ProtectedRoute allowedRoles={['admin']}><AppLayout><AdminDashboard /></AppLayout></ProtectedRoute>} />
      <Route path="/admin/users" element={<ProtectedRoute allowedRoles={['admin']}><AppLayout><UserManagement /></AppLayout></ProtectedRoute>} />
      <Route path="/admin/activity" element={<ProtectedRoute allowedRoles={['admin']}><AppLayout><ActivityLog /></AppLayout></ProtectedRoute>} />
      <Route path="/admin/schedule" element={<ProtectedRoute allowedRoles={['admin']}><AppLayout><AdminScheduleManager /></AppLayout></ProtectedRoute>} />
      <Route path="/admin/shift-swaps" element={<ProtectedRoute allowedRoles={['admin']}><AppLayout><ShiftSwapManagement /></AppLayout></ProtectedRoute>} />
      
      <Route path="/employee" element={<ProtectedRoute allowedRoles={['employee']}><AppLayout><EmployeeDashboard /></AppLayout></ProtectedRoute>} />
      <Route path="/my-schedule" element={<ProtectedRoute allowedRoles={['employee']}><AppLayout><EmployeeScheduleView /></AppLayout></ProtectedRoute>} />
      
      <Route path="/tasks" element={<ProtectedRoute allowedRoles={['admin', 'employee']}><AppLayout><MyTasks isAdmin={userRole === 'admin'} /></AppLayout></ProtectedRoute>} />
      <Route path="/team" element={<ProtectedRoute allowedRoles={['admin', 'employee']}><AppLayout><TeamScreen /></AppLayout></ProtectedRoute>} />
      <Route path="/messages" element={<ProtectedRoute allowedRoles={['admin', 'employee']}><AppLayout><MessagesScreen /></AppLayout></ProtectedRoute>} />
      <Route path="/library" element={<ProtectedRoute allowedRoles={['admin', 'employee']}><AppLayout><LibraryScreen /></AppLayout></ProtectedRoute>} />
      <Route path="/settings" element={<ProtectedRoute allowedRoles={['admin', 'employee']}><AppLayout><SettingsScreen /></AppLayout></ProtectedRoute>} />
      <Route path="/expiry" element={<ProtectedRoute allowedRoles={['admin', 'employee']}><AppLayout><ExpiryProductsScreen /></AppLayout></ProtectedRoute>} />
      
      <Route path="*" element={<Navigate to={userRole === 'admin' ? '/admin' : '/employee'} />} />
    </Routes>
  );
}

function App() {
  return (
    <>
      <StatusBarManager />
      <AuthRedirectHandler>
        <AppRoutes />
      </AuthRedirectHandler>
    </>
  );
}

export default App;
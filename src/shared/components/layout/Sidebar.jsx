import React, { useState, useEffect } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '@/core/auth/AuthContext';
import { useChat } from '@/core/chat/ChatContext';
import { motion, AnimatePresence } from 'framer-motion';
import { db } from '@/services/firebase/config';
import { collection, query, where, getDocs, getDoc } from 'firebase/firestore';
import { getCompanyUsersRef, getCompanyPath, getCompanyUserDoc } from '../../utils/firestorePaths';
import { 
  LayoutDashboard, Users, Library, Settings, LogOut, Menu, X, 
  ClipboardList, Activity, Package, MessageCircle, PlusCircle, AlertTriangle,
  Calendar, RefreshCw, ChevronDown
} from 'lucide-react';
import CreateTaskWizard from '../tasks/CreateTaskWizard';
import { Capacitor } from '@capacitor/core';

const Sidebar = () => {
  const { user, userRole, companyName, logout, loadUserTheme } = useAuth();
  const { getTotalUnreadCount } = useChat();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [showCreateTaskModal, setShowCreateTaskModal] = useState(false);
  const [employees, setEmployees] = useState([]);
  const [totalUnreadMessages, setTotalUnreadMessages] = useState(0);
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const [menuButtonTop, setMenuButtonTop] = useState(20);
  const navigate = useNavigate();

  // Apply user's saved theme on component mount
  useEffect(() => {
    const applyUserTheme = async () => {
      if (user && companyName) {
        try {
          const userTheme = await loadUserTheme();
          const htmlElement = document.documentElement;
          htmlElement.classList.remove('light', 'dark');
          
          if (userTheme === 'light') {
            htmlElement.classList.add('light');
          } else if (userTheme === 'dark') {
            htmlElement.classList.add('dark');
          } else if (userTheme === 'system') {
            const systemPrefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
            htmlElement.classList.add(systemPrefersDark ? 'dark' : 'light');
          }
        } catch (error) {
          console.error("Error applying user theme:", error);
        }
      }
    };
    
    applyUserTheme();
  }, [user, companyName, loadUserTheme]);

  // Get status bar height for proper positioning
  useEffect(() => {
    const getStatusBarAndPosition = () => {
      if (Capacitor.isNativePlatform()) {
        const computedStyle = getComputedStyle(document.documentElement);
        let safeAreaTopValue = parseInt(computedStyle.getPropertyValue('--sat')) || 0;
        
        if (safeAreaTopValue === 0) {
          const platform = Capacitor.getPlatform();
          const screenHeight = window.screen.height;
          
          if (platform === 'ios') {
            const isNotchDevice = screenHeight >= 812 || 
                                  screenHeight === 844 ||
                                  screenHeight === 852 ||
                                  screenHeight === 896 ||
                                  screenHeight === 926 ||
                                  screenHeight === 932;
            safeAreaTopValue = isNotchDevice ? 47 : 20;
          } else if (platform === 'android') {
            safeAreaTopValue = 30;
          } else {
            safeAreaTopValue = 0;
          }
        }
        
        setMenuButtonTop(Math.max(safeAreaTopValue + 14, 20));
      } else {
        setMenuButtonTop(20);
      }
    };
    
    getStatusBarAndPosition();
    
    window.addEventListener('resize', getStatusBarAndPosition);
    window.addEventListener('orientationchange', getStatusBarAndPosition);
    
    return () => {
      window.removeEventListener('resize', getStatusBarAndPosition);
      window.removeEventListener('orientationchange', getStatusBarAndPosition);
    };
  }, []);

  useEffect(() => {
    if (userRole === 'admin' && companyName) {
      const fetchEmployees = async () => {
        const usersRef = getCompanyUsersRef(companyName);
        const q = query(usersRef, where('role', '==', 'employee'));
        const snapshot = await getDocs(q);
        setEmployees(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
      };
      fetchEmployees();
    }
  }, [userRole, companyName]);

  // Listen for unread messages count
  useEffect(() => {
    if (!companyName || !user) return;

    const updateUnreadCount = () => {
      const total = getTotalUnreadCount();
      setTotalUnreadMessages(total);
    };

    updateUnreadCount();
    const interval = setInterval(updateUnreadCount, 1000);
    
    return () => clearInterval(interval);
  }, [companyName, user, getTotalUnreadCount]);

  // Prevent body scroll when mobile menu is open
  useEffect(() => {
    if (isMobileMenuOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [isMobileMenuOpen]);

  const adminNavItems = [
    { path: '/admin', icon: LayoutDashboard, label: 'Dashboard' },
    { path: '/admin/users', icon: Users, label: 'User Management' },
    { path: '/admin/activity', icon: Activity, label: 'Activity Log' },
    { path: '/tasks', icon: ClipboardList, label: 'Tasks' },
    { path: '/admin/schedule', icon: Calendar, label: 'Schedule' },
    { path: '/admin/shift-swaps', icon: RefreshCw, label: 'Shift Swaps' },
    { path: '/team', icon: Users, label: 'Team' },
    { path: '/expiry', icon: AlertTriangle, label: 'Expiry' },
    { path: '/library', icon: Library, label: 'Library' },
    { path: '/settings', icon: Settings, label: 'Settings' },
  ];

  const employeeNavItems = [
    { path: '/employee', icon: LayoutDashboard, label: 'Dashboard' },
    { path: '/tasks', icon: ClipboardList, label: 'My Tasks' },
    { path: '/my-schedule', icon: Calendar, label: 'My Schedule' },
    { path: '/team', icon: Users, label: 'Team' },
    { path: '/expiry', icon: Package, label: 'Expiry Tracker' },
    { path: '/library', icon: Library, label: 'Library' },
    { path: '/settings', icon: Settings, label: 'Settings' },
  ];

  const navItems = userRole === 'admin' ? adminNavItems : employeeNavItems;

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const getUserInitials = () => user?.displayName?.[0] || user?.email?.[0] || 'U';

  const NavLinks = () => (
    <>
      {navItems.map((item) => (
        <NavLink
          key={item.path}
          to={item.path}
          className={({ isActive }) =>
            `flex items-center gap-3 px-4 py-3 rounded-lg transition-all duration-100 ${
              isActive ? 'bg-blue-600 text-white' : 'text-white/70 hover:bg-white/10'
            }`
          }
          onClick={() => setIsMobileMenuOpen(false)}
        >
          <item.icon className="w-5 h-5" />
          <span>{item.label}</span>
        </NavLink>
      ))}
      
      {userRole === 'admin' && (
        <button
          onClick={() => setShowCreateTaskModal(true)}
          className="w-full flex items-center gap-3 px-4 py-3 rounded-lg bg-gradient-to-r from-blue-600 to-cyan-600 text-white shadow-lg shadow-blue-500/25 hover:shadow-blue-500/40 mt-4 transition-all duration-100"
        >
          <PlusCircle className="w-5 h-5" />
          <span>Create Task</span>
        </button>
      )}
    </>
  );

  const SidebarContent = () => (
    <div className="h-full flex flex-col">
      <div className="pt-24 p-6 border-b border-white/10">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500 to-cyan-500 flex items-center justify-center">
            <span className="text-white font-bold text-xl">TW</span>
          </div>
          <div>
            <h1 className="text-xl font-bold gradient-text">TrackWork</h1>
            {companyName && (
              <p className="text-xs text-white/40 truncate max-w-[160px]">{companyName}</p>
            )}
          </div>
        </div>
      </div>
      
      <nav className="flex-1 p-4 space-y-2 overflow-y-auto">
        <NavLinks />
      </nav>
      
      {/* Profile Section with Dropdown */}
      <div className="p-4 border-t border-white/10">
        <div className="relative">
          <button
            onClick={() => setShowProfileMenu(!showProfileMenu)}
            className="w-full flex items-center gap-3 p-3 rounded-lg bg-white/5 hover:bg-white/10 transition-all duration-100 cursor-pointer group"
          >
            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-500 to-purple-500 flex items-center justify-center group-hover:scale-105 transition-transform duration-100">
              <span className="text-white font-semibold text-lg">{getUserInitials()}</span>
            </div>
            <div className="flex-1 min-w-0 text-left">
              <p className="text-sm font-medium truncate group-hover:text-blue-400 transition-colors duration-100">
                {user?.displayName || user?.email?.split('@')[0] || 'User'}
              </p>
              <p className="text-xs text-white/40 truncate">{user?.email}</p>
            </div>
            <ChevronDown className={`w-4 h-4 text-white/40 transition-transform duration-100 ${showProfileMenu ? 'rotate-180' : ''}`} />
          </button>
          
          <AnimatePresence mode="wait">
            {showProfileMenu && (
              <motion.div
                initial={{ opacity: 0, y: -5 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -5 }}
                transition={{ duration: 0.08, ease: "easeOut" }}
                className="absolute bottom-full left-0 right-0 mb-2 glass-effect rounded-lg overflow-hidden z-50"
              >
                <button
                  onClick={() => {
                    navigate('/settings');
                    setShowProfileMenu(false);
                    setIsMobileMenuOpen(false);
                  }}
                  className="w-full flex items-center gap-3 px-4 py-3 hover:bg-white/10 transition-colors duration-75 text-left"
                >
                  <Settings className="w-4 h-4" />
                  <span>Settings</span>
                </button>
                <button
                  onClick={handleLogout}
                  className="w-full flex items-center gap-3 px-4 py-3 hover:bg-red-500/10 transition-colors duration-75 text-left text-red-400"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Logout</span>
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );

  const overlayVariants = {
    hidden: { opacity: 0 },
    visible: { 
      opacity: 1, 
      transition: { duration: 0.1, ease: "easeOut" } 
    },
    exit: { 
      opacity: 0, 
      transition: { duration: 0.08, ease: "easeIn" } 
    }
  };

  const sidebarVariants = {
    hidden: { x: "-100%" },
    visible: { 
      x: 0, 
      transition: { 
        type: "tween",
        duration: 0.12,
        ease: [0.21, 0.98, 0.35, 1.02]
      } 
    },
    exit: { 
      x: "-100%", 
      transition: { 
        type: "tween",
        duration: 0.1, 
        ease: "easeIn" 
      } 
    }
  };

  return (
    <>
      {/* Mobile Menu Button */}
      <button
        onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
        className="lg:hidden fixed z-50 p-3 glass-effect rounded-lg shadow-lg active:scale-95 transition-all duration-75"
        style={{
          top: `${menuButtonTop}px`,
          left: `max(16px, env(safe-area-inset-left, 16px))`
        }}
        aria-label="Toggle menu"
      >
        {isMobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
      </button>

      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex fixed left-0 top-0 h-screen w-72 flex-col glass-effect border-r border-white/10 z-30">
        <SidebarContent />
      </aside>

      {/* Mobile Sidebar Overlay and Menu */}
      <AnimatePresence mode="wait">
        {isMobileMenuOpen && (
          <React.Fragment key="mobile-menu">
            <motion.div
              variants={overlayVariants}
              initial="hidden"
              animate="visible"
              exit="exit"
              className="fixed inset-0 bg-black/60 backdrop-blur-sm z-40 lg:hidden"
              onClick={() => setIsMobileMenuOpen(false)}
            />
            
            <motion.aside
              variants={sidebarVariants}
              initial="hidden"
              animate="visible"
              exit="exit"
              className="fixed left-0 top-0 h-screen w-72 glass-effect border-r border-white/10 z-50 lg:hidden shadow-2xl"
            >
              <SidebarContent />
            </motion.aside>
          </React.Fragment>
        )}
      </AnimatePresence>

      {/* Create Task Modal */}
      <CreateTaskWizard
        isOpen={showCreateTaskModal}
        onClose={() => setShowCreateTaskModal(false)}
        employees={employees}
        onTaskCreated={() => {
          setShowCreateTaskModal(false);
        }}
      />
    </>
  );
};

export default Sidebar;
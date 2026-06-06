// src/features/shared/settings/SettingsScreen.jsx
import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useAuth } from '@/core/auth/AuthContext';
import { useNotification } from '@/core/notifications/useNotification';
import { 
  User, Shield, Palette, Save, Moon, Sun, Monitor, Mail, Lock, Eye, EyeOff, Smartphone
} from 'lucide-react';
import Button from '@/shared/components/ui/Button';

const SettingsScreen = () => {
  const { user, updateUserProfile, updateUserPassword, updateUserTheme, loadUserTheme } = useAuth();
  const { showSuccess, showError } = useNotification();
  const [activeTab, setActiveTab] = useState('appearance');
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [theme, setTheme] = useState('dark');
  const [formData, setFormData] = useState({
    name: user?.displayName || '',
    phoneNumber: '',
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  });

  useEffect(() => {
    const loadTheme = async () => {
      const savedTheme = await loadUserTheme();
      setTheme(savedTheme);
      applyThemeToDocument(savedTheme);
    };
    loadTheme();
  }, []);

  const applyThemeToDocument = (selectedTheme) => {
    const htmlElement = document.documentElement;
    htmlElement.classList.remove('light', 'dark');
    
    if (selectedTheme === 'light') {
      htmlElement.classList.add('light');
    } else if (selectedTheme === 'dark') {
      htmlElement.classList.add('dark');
    } else if (selectedTheme === 'system') {
      const systemPrefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
      htmlElement.classList.add(systemPrefersDark ? 'dark' : 'light');
    }
  };

  const handleThemeChange = async (newTheme) => {
    setTheme(newTheme);
    applyThemeToDocument(newTheme);
    await updateUserTheme(newTheme);
  };

  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    const handleSystemChange = (e) => {
      if (theme === 'system') {
        const htmlElement = document.documentElement;
        if (e.matches) {
          htmlElement.classList.remove('light');
          htmlElement.classList.add('dark');
        } else {
          htmlElement.classList.remove('dark');
          htmlElement.classList.add('light');
        }
      }
    };
    mediaQuery.addEventListener('change', handleSystemChange);
    return () => mediaQuery.removeEventListener('change', handleSystemChange);
  }, [theme]);

  const tabs = [
    { id: 'appearance', label: 'Appearance', icon: Palette },
    { id: 'profile', label: 'Profile', icon: User },
    { id: 'security', label: 'Security', icon: Shield },
  ];

  const handleProfileUpdate = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await updateUserProfile({
        name: formData.name,
        phoneNumber: formData.phoneNumber
      });
      showSuccess('Profile updated successfully');
    } catch (error) {
      showError(error);
    } finally {
      setLoading(false);
    }
  };

  const handlePasswordUpdate = async (e) => {
    e.preventDefault();
    
    if (!formData.currentPassword) {
      showError('Please enter your current password');
      return;
    }
    
    if (formData.newPassword !== formData.confirmPassword) {
      showError("New passwords don't match");
      return;
    }
    
    if (formData.newPassword.length < 6) {
      showError("New password must be at least 6 characters");
      return;
    }
    
    if (formData.newPassword === formData.currentPassword) {
      showError("New password must be different from current password");
      return;
    }
    
    setLoading(true);
    try {
      await updateUserPassword(formData.currentPassword, formData.newPassword);
      setFormData({ 
        ...formData, 
        currentPassword: '', 
        newPassword: '', 
        confirmPassword: '' 
      });
      showSuccess('Password updated successfully');
    } catch (error) {
      // Error already handled in AuthContext
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-3xl font-bold gradient-text">Settings</h1>
        <p className="text-white/60 mt-1">Manage your account preferences</p>
      </div>

      <div className="flex flex-col lg:flex-row gap-6">
        <div className="lg:w-64 space-y-1">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-lg transition-all ${
                activeTab === tab.id
                  ? 'bg-blue-600 text-white shadow-lg shadow-blue-500/25'
                  : 'text-white/70 hover:bg-white/10 hover:text-white'
              }`}
            >
              <tab.icon className="w-5 h-5" />
              <span>{tab.label}</span>
            </button>
          ))}
        </div>

        <div className="flex-1 glass-effect rounded-xl p-6">
          {activeTab === 'appearance' && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-6"
            >
              <h3 className="text-lg font-semibold">Theme</h3>
              
              <div className="grid grid-cols-3 gap-4">
                <button
                  onClick={() => handleThemeChange('dark')}
                  className={`p-4 rounded-xl border-2 transition-all ${
                    theme === 'dark'
                      ? 'border-blue-500 bg-blue-500/10'
                      : 'border-white/20 hover:border-white/40'
                  }`}
                >
                  <Moon className={`w-8 h-8 mx-auto mb-2 ${theme === 'dark' ? 'text-blue-400' : 'text-white/60'}`} />
                  <p className={`text-sm font-medium ${theme === 'dark' ? 'text-blue-400' : 'text-white/80'}`}>Dark</p>
                  <p className="text-xs text-white/40 mt-1">Dark theme for night</p>
                </button>

                <button
                  onClick={() => handleThemeChange('light')}
                  className={`p-4 rounded-xl border-2 transition-all ${
                    theme === 'light'
                      ? 'border-blue-500 bg-blue-500/10'
                      : 'border-white/20 hover:border-white/40'
                  }`}
                >
                  <Sun className={`w-8 h-8 mx-auto mb-2 ${theme === 'light' ? 'text-blue-400' : 'text-white/60'}`} />
                  <p className={`text-sm font-medium ${theme === 'light' ? 'text-blue-400' : 'text-white/80'}`}>Light</p>
                  <p className="text-xs text-white/40 mt-1">Light theme for day</p>
                </button>

                <button
                  onClick={() => handleThemeChange('system')}
                  className={`p-4 rounded-xl border-2 transition-all ${
                    theme === 'system'
                      ? 'border-blue-500 bg-blue-500/10'
                      : 'border-white/20 hover:border-white/40'
                  }`}
                >
                  <Monitor className={`w-8 h-8 mx-auto mb-2 ${theme === 'system' ? 'text-blue-400' : 'text-white/60'}`} />
                  <p className={`text-sm font-medium ${theme === 'system' ? 'text-blue-400' : 'text-white/80'}`}>System</p>
                  <p className="text-xs text-white/40 mt-1">Follow system theme</p>
                </button>
              </div>

              <div className="pt-4 border-t border-white/10">
                <p className="text-sm text-white/50">
                  {theme === 'system' 
                    ? 'Currently following your OS theme preference.' 
                    : `Currently using ${theme} theme.`}
                </p>
                <p className="text-xs text-white/40 mt-2">
                  Your theme preference is saved to your account and will sync across all your devices.
                </p>
              </div>
            </motion.div>
          )}

          {activeTab === 'profile' && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-5"
            >
              <h3 className="text-lg font-semibold">Profile Information</h3>
              
              <form onSubmit={handleProfileUpdate} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-white/70 mb-1">
                    Display Name
                  </label>
                  <div className="relative">
                    <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/40" />
                    <input
                      type="text"
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      className="w-full pl-10 pr-4 py-2 bg-white/10 border border-white/20 rounded-lg focus:outline-none focus:border-blue-500 text-white"
                    />
                  </div>
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-white/70 mb-1">
                    Email Address
                  </label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/40" />
                    <input
                      type="email"
                      value={user?.email || ''}
                      disabled
                      className="w-full pl-10 pr-4 py-2 bg-white/5 border border-white/10 rounded-lg text-white/60 cursor-not-allowed"
                    />
                  </div>
                  <p className="text-xs text-white/40 mt-1">Email cannot be changed</p>
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-white/70 mb-1">
                    Phone Number
                  </label>
                  <div className="relative">
                    <Smartphone className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/40" />
                    <input
                      type="tel"
                      value={formData.phoneNumber}
                      onChange={(e) => setFormData({ ...formData, phoneNumber: e.target.value })}
                      placeholder="+1 234 567 8900"
                      className="w-full pl-10 pr-4 py-2 bg-white/10 border border-white/20 rounded-lg focus:outline-none focus:border-blue-500 text-white"
                    />
                  </div>
                </div>
                
                <Button
                  type="submit"
                  loading={loading}
                  icon={Save}
                >
                  Save Changes
                </Button>
              </form>
            </motion.div>
          )}

          {activeTab === 'security' && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-5"
            >
              <h3 className="text-lg font-semibold">Change Password</h3>
              
              <form onSubmit={handlePasswordUpdate} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-white/70 mb-1">
                    Current Password *
                  </label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/40" />
                    <input
                      type={showCurrentPassword ? 'text' : 'password'}
                      value={formData.currentPassword}
                      onChange={(e) => setFormData({ ...formData, currentPassword: e.target.value })}
                      placeholder="Enter your current password"
                      className="w-full pl-10 pr-10 py-2 bg-white/10 border border-white/20 rounded-lg focus:outline-none focus:border-blue-500 text-white"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2"
                    >
                      {showCurrentPassword ? <EyeOff className="w-4 h-4 text-white/40" /> : <Eye className="w-4 h-4 text-white/40" />}
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-white/70 mb-1">
                    New Password *
                  </label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/40" />
                    <input
                      type={showNewPassword ? 'text' : 'password'}
                      value={formData.newPassword}
                      onChange={(e) => setFormData({ ...formData, newPassword: e.target.value })}
                      placeholder="Enter new password (min 6 characters)"
                      className="w-full pl-10 pr-10 py-2 bg-white/10 border border-white/20 rounded-lg focus:outline-none focus:border-blue-500 text-white"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowNewPassword(!showNewPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2"
                    >
                      {showNewPassword ? <EyeOff className="w-4 h-4 text-white/40" /> : <Eye className="w-4 h-4 text-white/40" />}
                    </button>
                  </div>
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-white/70 mb-1">
                    Confirm New Password *
                  </label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/40" />
                    <input
                      type={showConfirmPassword ? 'text' : 'password'}
                      value={formData.confirmPassword}
                      onChange={(e) => setFormData({ ...formData, confirmPassword: e.target.value })}
                      placeholder="Confirm new password"
                      className="w-full pl-10 pr-10 py-2 bg-white/10 border border-white/20 rounded-lg focus:outline-none focus:border-blue-500 text-white"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2"
                    >
                      {showConfirmPassword ? <EyeOff className="w-4 h-4 text-white/40" /> : <Eye className="w-4 h-4 text-white/40" />}
                    </button>
                  </div>
                </div>
                
                <div className="text-sm text-white/40 bg-white/5 p-3 rounded-lg">
                  <p className="font-medium mb-1">Password Requirements:</p>
                  <ul className="list-disc list-inside text-xs space-y-1">
                    <li>Minimum 6 characters</li>
                    <li>Must be different from current password</li>
                    <li>For security, you'll need to enter your current password</li>
                  </ul>
                </div>
                
                <Button
                  type="submit"
                  loading={loading}
                  disabled={!formData.currentPassword || !formData.newPassword || !formData.confirmPassword}
                  icon={Save}
                >
                  Update Password
                </Button>
              </form>
            </motion.div>
          )}
        </div>
      </div>
    </div>
  );
};

export default SettingsScreen;
import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '@/core/auth/AuthContext';
import { useNotification } from '@/core/notifications/useNotification';
import { motion, AnimatePresence } from 'framer-motion';
import { User, Mail, Lock, Building2, Chrome, Eye, EyeOff } from 'lucide-react';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '@/services/firebase/config';
import Button from '@/shared/components/ui/Button';

const SignupScreen = () => {
  const [activeTab, setActiveTab] = useState('email');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [isCheckingCompany, setIsCheckingCompany] = useState(false);
  const [companyExists, setCompanyExists] = useState(false);
  const { signup, signUpWithGoogle } = useAuth();
  const { showError, showSuccess } = useNotification();
  const navigate = useNavigate();

  const isStrongPassword = (pwd) => {
    const minLength = 8;
    const hasUpperCase = /[A-Z]/.test(pwd);
    const hasLowerCase = /[a-z]/.test(pwd);
    const hasNumber = /[0-9]/.test(pwd);
    const hasSpecial = /[!@#$%^&*(),.?":{}|<>]/.test(pwd);
    return pwd.length >= minLength && hasUpperCase && hasLowerCase && hasNumber && hasSpecial;
  };

  const getPasswordStrength = () => {
    if (!password) return null;
    if (isStrongPassword(password)) return { text: 'Strong', color: 'text-emerald-400', width: 'w-full' };
    if (password.length >= 6 && /[A-Za-z]/.test(password) && /[0-9]/.test(password)) return { text: 'Medium', color: 'text-yellow-400', width: 'w-2/3' };
    return { text: 'Weak', color: 'text-red-400', width: 'w-1/3' };
  };

  const checkCompanyExists = async (name) => {
    if (!name || name.length < 2) {
      setCompanyExists(false);
      return;
    }
    setIsCheckingCompany(true);
    try {
      const normalizedName = name.toLowerCase().replace(/[^a-z0-9]/g, '');
      const companyDoc = await getDoc(doc(db, 'companies', normalizedName));
      setCompanyExists(companyDoc.exists());
    } catch (error) {
      console.error(error);
      setCompanyExists(false);
    } finally {
      setIsCheckingCompany(false);
    }
  };

  const handleCompanyChange = async (e) => {
    const val = e.target.value;
    setCompanyName(val);
    if (val.length > 1) await checkCompanyExists(val);
    else setCompanyExists(false);
  };

  const handleEmailSubmit = async (e) => {
    e.preventDefault();
    if (!name.trim()) {
      showError('Full name required');
      return;
    }
    if (!companyName.trim()) {
      showError('Company name required');
      return;
    }
    if (companyExists) {
      showError('Company name already taken');
      return;
    }
    if (!isStrongPassword(password)) {
      showError('Password must be at least 8 chars, with uppercase, lowercase, number, and special character');
      return;
    }
    if (password !== confirmPassword) {
      showError('Passwords do not match');
      return;
    }
    setLoading(true);
    try {
      const result = await signup(email, password, name, companyName);
      navigate(result.role === 'admin' ? '/admin' : '/employee');
    } catch (error) {
      // Error already handled in AuthContext
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignup = async () => {
    if (!companyName.trim()) {
      showError('Company name required');
      return;
    }
    if (companyExists) {
      showError('Company name already taken');
      return;
    }
    
    setGoogleLoading(true);
    
    try {
      await signUpWithGoogle(companyName);
    } catch (error) {
      if (error.code === 'auth/popup-blocked') {
        showError('Popups are blocked. Please allow popups for this site and try again, or use email signup.');
      } else {
        // Error already handled in AuthContext
      }
      setGoogleLoading(false);
    }
  };

  const strength = getPasswordStrength();
  const tabVariants = {
    hidden: { opacity: 0, y: 10 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.2 } },
    exit: { opacity: 0, y: -10, transition: { duration: 0.1 } }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 relative overflow-hidden">
      <div className="absolute -top-40 -right-40 w-80 h-80 bg-blue-500/20 rounded-full blur-3xl animate-pulse" />
      <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-purple-500/20 rounded-full blur-3xl animate-pulse delay-1000" />
      
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.4 }}
        className="w-full max-w-md"
      >
        <div className="bg-gray-800/80 backdrop-blur-sm rounded-2xl shadow-2xl border border-gray-700 p-6">
          <div className="text-center mb-6">
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ type: 'spring', stiffness: 200, damping: 15 }}
              className="inline-flex items-center justify-center w-12 h-12 rounded-xl bg-gradient-to-br from-blue-500 to-blue-600 mb-3 shadow-lg shadow-blue-500/20"
            >
              <span className="text-white font-bold text-xl">TW</span>
            </motion.div>
            <h1 className="text-2xl font-semibold text-white">Create company</h1>
            <p className="text-gray-400 text-sm">Get started for free</p>
          </div>

          <div className="mb-5">
            <label className="block text-xs font-medium text-gray-400 mb-1">Company name</label>
            <div className="relative group">
              <Building2 className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500 group-focus-within:text-blue-400 transition-colors" />
              <input
                type="text"
                value={companyName}
                onChange={handleCompanyChange}
                className={`w-full pl-9 pr-3 py-2.5 bg-gray-700/80 border rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500/50 text-white text-sm transition-all ${
                  companyExists ? 'border-red-500 focus:border-red-500' : companyName.length > 1 && !isCheckingCompany && !companyExists ? 'border-green-500 focus:border-green-500' : 'border-gray-600 focus:border-blue-500'
                }`}
                placeholder="MyCompany"
              />
            </div>
            {isCheckingCompany && <p className="text-xs text-gray-500 mt-1">Checking...</p>}
            {!isCheckingCompany && companyName.length > 1 && (
              <motion.p
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className={`text-xs mt-1 ${companyExists ? 'text-red-400' : 'text-green-400'}`}
              >
                {companyExists ? 'Name taken' : 'Available'}
              </motion.p>
            )}
          </div>

          <div className="flex gap-1 bg-gray-700/40 rounded-lg p-1 mb-6">
            <button
              onClick={() => setActiveTab('email')}
              className={`flex-1 py-2 text-sm rounded-md transition-all duration-200 ${
                activeTab === 'email'
                  ? 'bg-blue-600 text-white shadow-md'
                  : 'text-gray-400 hover:text-gray-200 hover:bg-gray-600/50'
              }`}
            >
              Email
            </button>
            <button
              onClick={() => setActiveTab('google')}
              className={`flex-1 py-2 text-sm rounded-md transition-all duration-200 ${
                activeTab === 'google'
                  ? 'bg-blue-600 text-white shadow-md'
                  : 'text-gray-400 hover:text-gray-200 hover:bg-gray-600/50'
              }`}
            >
              Google
            </button>
          </div>

          <AnimatePresence mode="wait">
            {activeTab === 'email' && (
              <motion.div key="email" variants={tabVariants} initial="hidden" animate="visible" exit="exit">
                <form onSubmit={handleEmailSubmit} className="space-y-4">
                  <div>
                    <label className="block text-xs font-medium text-gray-400 mb-1">Full name</label>
                    <div className="relative group">
                      <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500 group-focus-within:text-blue-400 transition-colors" />
                      <input
                        type="text"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        required
                        className="w-full pl-9 pr-3 py-2.5 bg-gray-700/80 border border-gray-600 rounded-lg focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500/50 text-white text-sm transition-all"
                        placeholder="John Doe"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-400 mb-1">Email</label>
                    <div className="relative group">
                      <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500 group-focus-within:text-blue-400 transition-colors" />
                      <input
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        required
                        className="w-full pl-9 pr-3 py-2.5 bg-gray-700/80 border border-gray-600 rounded-lg focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500/50 text-white text-sm transition-all"
                        placeholder="you@example.com"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-400 mb-1">Password</label>
                    <div className="relative group">
                      <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500 group-focus-within:text-blue-400 transition-colors" />
                      <input
                        type={showPassword ? 'text' : 'password'}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        required
                        className="w-full pl-9 pr-9 py-2.5 bg-gray-700/80 border border-gray-600 rounded-lg focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500/50 text-white text-sm transition-all"
                        placeholder="Create a strong password"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-3 top-1/2 -translate-y-1/2"
                      >
                        {showPassword ? <EyeOff className="w-4 h-4 text-gray-500" /> : <Eye className="w-4 h-4 text-gray-500" />}
                      </button>
                    </div>
                    {password && (
                      <div className="mt-2">
                        <div className="h-1 bg-gray-600 rounded-full overflow-hidden">
                          <motion.div
                            initial={{ width: 0 }}
                            animate={{ width: strength?.width || '0%' }}
                            className={`h-full ${strength?.color === 'text-emerald-400' ? 'bg-emerald-500' : strength?.color === 'text-yellow-400' ? 'bg-yellow-500' : 'bg-red-500'}`}
                          />
                        </div>
                        <p className={`text-xs mt-1 ${strength?.color}`}>{strength?.text}</p>
                      </div>
                    )}
                    <p className="text-xs text-gray-500 mt-1">Min 8 chars, uppercase, lowercase, number, special</p>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-400 mb-1">Confirm password</label>
                    <div className="relative group">
                      <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500 group-focus-within:text-blue-400 transition-colors" />
                      <input
                        type={showConfirmPassword ? 'text' : 'password'}
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        required
                        className="w-full pl-9 pr-9 py-2.5 bg-gray-700/80 border border-gray-600 rounded-lg focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500/50 text-white text-sm transition-all"
                        placeholder="Confirm password"
                      />
                      <button
                        type="button"
                        onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                        className="absolute right-3 top-1/2 -translate-y-1/2"
                      >
                        {showConfirmPassword ? <EyeOff className="w-4 h-4 text-gray-500" /> : <Eye className="w-4 h-4 text-gray-500" />}
                      </button>
                    </div>
                    {confirmPassword && password !== confirmPassword && (
                      <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-xs text-red-400 mt-1">
                        Passwords do not match
                      </motion.p>
                    )}
                  </div>
                  <Button
                    type="submit"
                    loading={loading}
                    disabled={companyExists}
                    fullWidth
                  >
                    Create company
                  </Button>
                </form>
              </motion.div>
            )}

            {activeTab === 'google' && (
              <motion.div key="google" variants={tabVariants} initial="hidden" animate="visible" exit="exit" className="text-center py-6">
                <Button
                  onClick={handleGoogleSignup}
                  loading={googleLoading}
                  fullWidth
                  variant="secondary"
                  icon={Chrome}
                >
                  Sign up with Google
                </Button>
                <p className="text-xs text-gray-500 mt-4">Your company will be created with this Google account as admin.</p>
              </motion.div>
            )}
          </AnimatePresence>

          <p className="text-center text-gray-500 text-xs mt-6">
            Already have an account?{' '}
            <Link to="/login" className="text-blue-400 hover:text-blue-300 transition-colors">
              Sign in
            </Link>
          </p>
        </div>
      </motion.div>
    </div>
  );
};

export default SignupScreen;
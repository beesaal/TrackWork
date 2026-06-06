import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '@/core/auth/AuthContext';
import { useNotification } from '@/core/notifications/useNotification';
import { motion, AnimatePresence } from 'framer-motion';
import { Mail, Lock, Building2, Chrome } from 'lucide-react';
import Button from '@/shared/components/ui/Button';

const LoginScreen = () => {
  const [activeTab, setActiveTab] = useState('email');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState('');
  const { login, signInWithGoogle } = useAuth();
  const { showError } = useNotification();
  const navigate = useNavigate();

  const handleEmailSubmit = async (e) => {
    e.preventDefault();
    setError('');
    
    if (!companyName.trim()) {
      const errorMsg = 'Company name is required';
      setError(errorMsg);
      showError(errorMsg);
      return;
    }
    
    if (!email.trim()) {
      const errorMsg = 'Email address is required';
      setError(errorMsg);
      showError(errorMsg);
      return;
    }
    
    if (!password) {
      const errorMsg = 'Password is required';
      setError(errorMsg);
      showError(errorMsg);
      return;
    }
    
    setLoading(true);
    
    try {
      const result = await login(email, password, companyName);
      if (result && result.role) {
        navigate(result.role === 'admin' ? '/admin' : '/employee');
      }
    } catch (error) {
      let errorMessage = 'Login failed. Please check your credentials.';
      if (error.message) {
        errorMessage = error.message;
      }
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setError('');
    
    if (!companyName.trim()) {
      const errorMsg = 'Company name is required';
      setError(errorMsg);
      showError(errorMsg);
      return;
    }
    
    setGoogleLoading(true);
    
    try {
      await signInWithGoogle(companyName);
    } catch (error) {
      let errorMessage = 'Google sign in failed. Please try again.';
      if (error.message) {
        errorMessage = error.message;
      }
      setError(errorMessage);
      setGoogleLoading(false);
    }
  };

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
            <h1 className="text-2xl font-semibold text-white">Welcome back</h1>
            <p className="text-gray-400 text-sm">Sign in to your account</p>
          </div>

          {error && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              className="mb-4 p-3 rounded-lg bg-red-500/20 border border-red-500/30 text-red-400 text-sm text-center"
            >
              {error}
            </motion.div>
          )}

          <div className="mb-5">
            <label className="block text-xs font-medium text-gray-400 mb-1">Company name</label>
            <div className="relative group">
              <Building2 className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500 group-focus-within:text-blue-400 transition-colors" />
              <input
                type="text"
                value={companyName}
                onChange={(e) => {
                  setCompanyName(e.target.value);
                  setError('');
                }}
                className="w-full pl-9 pr-3 py-2.5 bg-gray-700/80 border border-gray-600 rounded-lg focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500/50 text-white text-sm transition-all"
                placeholder="Your company"
              />
            </div>
          </div>

          <div className="flex gap-1 bg-gray-700/40 rounded-lg p-1 mb-6">
            <button
              onClick={() => {
                setActiveTab('email');
                setError('');
              }}
              className={`flex-1 py-2 text-sm rounded-md transition-all duration-200 ${
                activeTab === 'email'
                  ? 'bg-blue-600 text-white shadow-md'
                  : 'text-gray-400 hover:text-gray-200 hover:bg-gray-600/50'
              }`}
            >
              Email
            </button>
            <button
              onClick={() => {
                setActiveTab('google');
                setError('');
              }}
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
              <motion.div
                key="email"
                variants={tabVariants}
                initial="hidden"
                animate="visible"
                exit="exit"
              >
                <form onSubmit={handleEmailSubmit} className="space-y-4">
                  <div>
                    <label className="block text-xs font-medium text-gray-400 mb-1">Email</label>
                    <div className="relative group">
                      <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500 group-focus-within:text-blue-400 transition-colors" />
                      <input
                        type="email"
                        value={email}
                        onChange={(e) => {
                          setEmail(e.target.value);
                          setError('');
                        }}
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
                        type="password"
                        value={password}
                        onChange={(e) => {
                          setPassword(e.target.value);
                          setError('');
                        }}
                        required
                        className="w-full pl-9 pr-3 py-2.5 bg-gray-700/80 border border-gray-600 rounded-lg focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500/50 text-white text-sm transition-all"
                        placeholder="••••••••"
                      />
                    </div>
                  </div>
                  <Button
                    type="submit"
                    loading={loading}
                    fullWidth
                  >
                    Sign in
                  </Button>
                </form>
              </motion.div>
            )}

            {activeTab === 'google' && (
              <motion.div
                key="google"
                variants={tabVariants}
                initial="hidden"
                animate="visible"
                exit="exit"
                className="text-center py-6"
              >
                <Button
                  onClick={handleGoogleSignIn}
                  loading={googleLoading}
                  fullWidth
                  variant="secondary"
                  icon={Chrome}
                >
                  Sign in with Google
                </Button>
                <p className="text-xs text-gray-500 mt-4">
                  You will be redirected to Google to sign in
                </p>
              </motion.div>
            )}
          </AnimatePresence>

          <p className="text-center text-gray-500 text-xs mt-6">
            Don't have an account?{' '}
            <Link to="/signup" className="text-blue-400 hover:text-blue-300 transition-colors">
              Create company
            </Link>
          </p>
        </div>
      </motion.div>
    </div>
  );
};

export default LoginScreen;
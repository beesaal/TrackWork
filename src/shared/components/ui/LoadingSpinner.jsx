// src/shared/components/ui/LoadingSpinner.jsx
import React from 'react';
import { motion } from 'framer-motion';

export const LoadingSpinner = ({ size = 'md' }) => {
  const sizes = { sm: 'w-5 h-5', md: 'w-8 h-8', lg: 'w-12 h-12' };
  return (
    <div className="flex items-center justify-center">
      <motion.div 
        animate={{ rotate: 360 }} 
        transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
        className={`${sizes[size]} border-2 border-blue-500 border-t-transparent rounded-full`} 
      />
    </div>
  );
};

export const PageLoader = () => (
  <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-gray-950 via-gray-900 to-black">
    <div className="text-center">
      <LoadingSpinner size="lg" />
      <p className="mt-4 text-white/60">Loading...</p>
    </div>
  </div>
);

export default LoadingSpinner;
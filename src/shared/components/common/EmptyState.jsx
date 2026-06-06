// src/shared/components/common/EmptyState.jsx
import React from 'react';
import { motion } from 'framer-motion';

const EmptyState = ({ title, description, icon: Icon }) => {
  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="text-center py-12 glass-effect rounded-xl"
    >
      {Icon && (
        <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-white/5 flex items-center justify-center">
          <Icon className="w-8 h-8 text-white/40" />
        </div>
      )}
      <h3 className="text-lg font-semibold text-white/80 mb-2">{title}</h3>
      {description && <p className="text-white/60 text-sm">{description}</p>}
    </motion.div>
  );
};

export default EmptyState;
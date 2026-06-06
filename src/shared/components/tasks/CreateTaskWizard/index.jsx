import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X } from 'lucide-react';
import BasicInfoStep from './BasicInfoStep';
import VerificationStep from './VerificationStep';
import AssignmentStep from './AssignmentStep';

const CreateTaskWizard = ({ isOpen, onClose, employees, onTaskCreated }) => {
  const [step, setStep] = useState(1);
  const [taskData, setTaskData] = useState({
    title: '', description: '', priority: 'medium',
    verificationTypes: ['photo'], frequency: 'one_time',
    dueDate: '', dueTime: '', assignedTo: [], assignToAll: false
  });

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80">
      <motion.div initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="relative w-full max-w-2xl max-h-[90vh] overflow-hidden glass-effect rounded-2xl">
        <div className="sticky top-0 bg-gray-950/95 border-b border-white/10 px-6 py-4 flex justify-between items-center">
          <h2 className="text-xl font-bold gradient-text">Create New Task</h2>
          <button onClick={onClose} className="text-white/60 hover:text-white"><X className="w-5 h-5" /></button>
        </div>
        
        <div className="p-6 overflow-y-auto max-h-[calc(90vh-80px)]">
          <div className="flex items-center justify-between mb-8">
            {[1, 2, 3].map((s) => (
              <React.Fragment key={s}>
                <div className={`flex-1 h-1 rounded-full ${step >= s ? 'bg-blue-500' : 'bg-white/20'}`} />
                <div className={`w-8 h-8 rounded-full flex items-center justify-center mx-2 ${step >= s ? 'bg-blue-500 text-white' : 'bg-white/20 text-white/60'}`}>{s}</div>
              </React.Fragment>
            ))}
          </div>

          <AnimatePresence mode="wait">
            {step === 1 && <BasicInfoStep data={taskData} setData={setTaskData} onNext={() => setStep(2)} />}
            {step === 2 && <VerificationStep data={taskData} setData={setTaskData} onNext={() => setStep(3)} onBack={() => setStep(1)} />}
            {step === 3 && <AssignmentStep data={taskData} setData={setTaskData} employees={employees} onBack={() => setStep(2)} onClose={onClose} onTaskCreated={onTaskCreated} />}
          </AnimatePresence>
        </div>
      </motion.div>
    </div>
  );
};

export default CreateTaskWizard;
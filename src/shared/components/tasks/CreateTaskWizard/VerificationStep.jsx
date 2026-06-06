import React from 'react';
import { motion } from 'framer-motion';
import { Camera, Hash, CheckSquare, Type, Check } from 'lucide-react';

const VerificationStep = ({ data, setData, onNext, onBack }) => {
  const types = [
    { id: 'photo', label: 'Take Photo', icon: Camera, desc: 'Upload a photo' },
    { id: 'numeric', label: 'Numeric Value', icon: Hash, desc: 'Temperature, count, etc.' },
    { id: 'yes_no', label: 'Yes/No', icon: CheckSquare, desc: 'Simple confirmation' },
    { id: 'text', label: 'Text Answer', icon: Type, desc: 'Written response' },
  ];

  const toggle = (id) => {
    if (data.verificationTypes.includes(id)) {
      if (data.verificationTypes.length > 1) setData({ ...data, verificationTypes: data.verificationTypes.filter(t => t !== id) });
    } else setData({ ...data, verificationTypes: [...data.verificationTypes, id] });
  };

  return (<motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="space-y-5"><div><label className="block text-sm text-white/70 mb-3">Verification Methods (select multiple)</label>
    <div className="grid grid-cols-2 gap-3">{types.map(t => (<button key={t.id} type="button" onClick={() => toggle(t.id)} className={`p-4 rounded-xl border-2 text-left relative ${data.verificationTypes.includes(t.id) ? 'border-blue-500 bg-blue-500/10' : 'border-white/20 hover:border-white/40'}`}>
      {data.verificationTypes.includes(t.id) && <div className="absolute top-2 right-2 w-5 h-5 rounded-full bg-blue-500 flex items-center justify-center"><Check className="w-3 h-3 text-white" /></div>}
      <t.icon className="w-5 h-5 mb-2" /><p className="font-medium">{t.label}</p><p className="text-xs text-white/40">{t.desc}</p></button>))}</div></div>
    <div className="flex gap-3 pt-4"><button onClick={onBack} className="flex-1 py-2 bg-white/10 rounded-lg">← Back</button><button onClick={onNext} disabled={data.verificationTypes.length === 0} className="flex-1 py-2 bg-blue-600 rounded-lg disabled:opacity-50">Next →</button></div>
  </motion.div>);
};

export default VerificationStep;
import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, ChevronLeft, ChevronRight } from 'lucide-react';

const PhotoLightbox = ({ isOpen, onClose, photos, currentIndex, setCurrentIndex }) => {
  const next = () => { if (currentIndex < photos.length - 1) setCurrentIndex(currentIndex + 1); };
  const prev = () => { if (currentIndex > 0) setCurrentIndex(currentIndex - 1); };

  if (!isOpen) return null;

  return (<AnimatePresence><motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 bg-black/95 z-[200]" onClick={onClose} />
    <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.9 }} className="fixed inset-0 z-[201] flex items-center justify-center p-4" onClick={onClose}>
      <div className="relative max-w-5xl max-h-[90vh] w-full"><button onClick={onClose} className="absolute -top-12 right-0 text-white/60 hover:text-white"><X className="w-6 h-6" /></button>
        <div className="absolute -top-12 left-0 text-white/60 text-sm">{currentIndex + 1} / {photos.length}</div>
        <img src={photos[currentIndex]} alt="Product" className="w-full h-full object-contain rounded-lg" onClick={(e) => e.stopPropagation()} />
        {photos.length > 1 && (<><button onClick={prev} disabled={currentIndex === 0} className={`absolute left-4 top-1/2 -translate-y-1/2 p-2 rounded-full bg-black/50 hover:bg-black/70 ${currentIndex === 0 ? 'opacity-50 cursor-not-allowed' : ''}`}><ChevronLeft className="w-6 h-6 text-white" /></button>
          <button onClick={next} disabled={currentIndex === photos.length - 1} className={`absolute right-4 top-1/2 -translate-y-1/2 p-2 rounded-full bg-black/50 hover:bg-black/70 ${currentIndex === photos.length - 1 ? 'opacity-50 cursor-not-allowed' : ''}`}><ChevronRight className="w-6 h-6 text-white" /></button></>)}
        {photos.length > 1 && (<div className="absolute -bottom-20 left-0 right-0 flex justify-center gap-2 overflow-x-auto py-2">{photos.map((photo, idx) => (<button key={idx} onClick={(e) => { e.stopPropagation(); setCurrentIndex(idx); }} className={`w-12 h-12 rounded-lg overflow-hidden border-2 ${idx === currentIndex ? 'border-blue-500' : 'border-white/20'}`}><img src={photo} className="w-full h-full object-cover" /></button>))}</div>)}
      </div>
    </motion.div>
  </AnimatePresence>);
};

export default PhotoLightbox;
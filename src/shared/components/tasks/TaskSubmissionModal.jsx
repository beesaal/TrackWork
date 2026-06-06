import SignaturePad from './SignaturePad';
import { useGeolocation } from '@/shared/hooks/useGeolocation';
import { MapPin, Loader, Pen } from 'lucide-react';
import React, { useState, useRef, useEffect } from 'react';
import { motion } from 'framer-motion';
import { X, Camera, Hash, CheckSquare, Type, Upload, Trash2, Check, X as XIcon } from 'lucide-react';
import { useTasks } from '@/core/tasks/TaskContext';
import toast from 'react-hot-toast';
import { Capacitor } from '@capacitor/core';
import { Camera as CapacitorCamera, CameraResultType, CameraSource } from '@capacitor/camera';



const TaskSubmissionModal = ({ isOpen, onClose, task, onSubmitted }) => {
  const { submitTask } = useTasks();
  const [loading, setLoading] = useState(false);
  const [photoFiles, setPhotoFiles] = useState([]);
  const [photoPreviews, setPhotoPreviews] = useState([]);
  const [yesNoValue, setYesNoValue] = useState(null);
  const [numericValue, setNumericValue] = useState('');
  const [textValue, setTextValue] = useState('');
  const [capturing, setCapturing] = useState(false);
  const fileInputRef = useRef(null);

  const isNative = Capacitor.isNativePlatform();
  const verificationTypes = task?.verificationTypes || ['photo'];

  const { location, loading: gpsLoading, getCurrentLocation } = useGeolocation();
  const [signatureData, setSignatureData] = useState(null);
  const [capturedLocation, setCapturedLocation] = useState(null);

  // Cleanup blob URLs on unmount
  useEffect(() => {
    return () => {
      photoPreviews.forEach(preview => {
        if (preview && preview.startsWith('blob:')) {
          URL.revokeObjectURL(preview);
        }
      });
    };
  }, [photoPreviews]);

  const takePhoto = async () => {
    if (photoFiles.length >= 10) {
      toast.error('Maximum 10 photos allowed');
      return;
    }

    setCapturing(true);
    try {
      const photo = await CapacitorCamera.getPhoto({
        quality: 90,
        allowEditing: false,
        resultType: CameraResultType.Uri,
        source: CameraSource.Camera,
        saveToGallery: false
      });

      if (photo && photo.webPath) {
        const response = await fetch(photo.webPath);
        const blob = await response.blob();
        const fileName = `photo_${Date.now()}.jpg`;
        const file = new File([blob], fileName, { type: 'image/jpeg' });
        
        setPhotoFiles(prev => [...prev, file]);
        setPhotoPreviews(prev => [...prev, photo.webPath]);
        toast.success('Photo captured!');
      }
    } catch (error) {
      console.error('Camera error:', error);
      if (error.message?.includes('permission')) {
        toast.error('Camera permission denied');
      } else if (!error.message?.includes('cancel')) {
        toast.error('Failed to take photo');
      }
    } finally {
      setCapturing(false);
    }
  };

  const pickPhoto = async () => {
    if (photoFiles.length >= 10) {
      toast.error('Maximum 10 photos allowed');
      return;
    }

    setCapturing(true);
    try {
      const photo = await CapacitorCamera.getPhoto({
        quality: 90,
        allowEditing: false,
        resultType: CameraResultType.Uri,
        source: CameraSource.Photos,
        saveToGallery: false
      });

      if (photo && photo.webPath) {
        const response = await fetch(photo.webPath);
        const blob = await response.blob();
        const fileName = `gallery_${Date.now()}.jpg`;
        const file = new File([blob], fileName, { type: 'image/jpeg' });
        
        setPhotoFiles(prev => [...prev, file]);
        setPhotoPreviews(prev => [...prev, photo.webPath]);
        toast.success('Photo selected!');
      }
    } catch (error) {
      console.error('Gallery error:', error);
      if (!error.message?.includes('cancel')) {
        toast.error('Failed to select photo');
      }
    } finally {
      setCapturing(false);
    }
  };

  const handleFileSelect = (e) => {
    const files = Array.from(e.target.files);
    const remainingSlots = 10 - photoFiles.length;
    const validFiles = files.slice(0, remainingSlots);
    
    if (validFiles.length !== files.length) {
      toast.error(`Maximum 10 photos allowed`);
    }
    
    setPhotoFiles(prev => [...prev, ...validFiles]);
    validFiles.forEach(file => {
      const reader = new FileReader();
      reader.onloadend = () => setPhotoPreviews(prev => [...prev, reader.result]);
      reader.readAsDataURL(file);
    });
  };

  const removePhoto = (idx) => {
    if (photoPreviews[idx]?.startsWith('blob:')) {
      URL.revokeObjectURL(photoPreviews[idx]);
    }
    setPhotoFiles(prev => prev.filter((_, i) => i !== idx));
    setPhotoPreviews(prev => prev.filter((_, i) => i !== idx));
  };

  const validate = () => {
    if (verificationTypes.includes('photo') && photoFiles.length === 0) {
      toast.error('Please take or upload at least one photo');
      return false;
    }
    if (verificationTypes.includes('yes_no') && yesNoValue === null) {
      toast.error('Please select Yes or No');
      return false;
    }
    if (verificationTypes.includes('numeric') && !numericValue) {
      toast.error('Please enter a numeric value');
      return false;
    }
    if (verificationTypes.includes('text') && !textValue.trim()) {
      toast.error('Please enter your response');
      return false;
    }
    if (verificationTypes.includes('signature') && !signatureData) {
      toast.error('Please provide your signature');
      return false;
    }
    if (verificationTypes.includes('gps') && !capturedLocation) {
      toast.error('Please capture your current location');
      return false;
    }
    return true;
  };

  const handleSubmit = async () => {
    if (!validate()) return;
    
    setLoading(true);
    try {
      const response = {};
      
      if (verificationTypes.includes('yes_no') && yesNoValue !== null) {
        response.yes_no = { completed: yesNoValue };
      }
      if (verificationTypes.includes('numeric') && numericValue) {
        response.numeric = { value: parseFloat(numericValue) };
      }
      if (verificationTypes.includes('text') && textValue.trim()) {
        response.text = { text: textValue.trim() };
      }
      if (verificationTypes.includes('signature') && signatureData) {
        response.signature = signatureData;
      }
      if (verificationTypes.includes('gps') && capturedLocation) {
        response.location = capturedLocation;
      }
      
      await submitTask(task.id, {
        taskTitle: task.title,
        verificationTypes: verificationTypes,
        response: response
      }, photoFiles);
      
      toast.success('Submitted for review!');
      onSubmitted();
      handleClose();
    } catch (error) {
      console.error('Submission error:', error);
      toast.error(error.message || 'Failed to submit task');
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    photoPreviews.forEach(preview => {
      if (preview && preview.startsWith('blob:')) {
        URL.revokeObjectURL(preview);
      }
    });
    setPhotoFiles([]);
    setPhotoPreviews([]);
    setYesNoValue(null);
    setNumericValue('');
    setTextValue('');
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80">
      <div className="relative w-full max-w-2xl max-h-[90vh] overflow-hidden glass-effect rounded-2xl">
        <div className="sticky top-0 bg-gray-950/95 border-b border-white/10 px-6 py-4 flex justify-between items-center">
          <div>
            <h2 className="text-xl font-semibold">Submit: {task?.title}</h2>
            {task?.description && (
              <p className="text-sm text-white/60 mt-1">{task.description}</p>
            )}
          </div>
          <button onClick={handleClose} className="text-white/60 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>
        
        <div className="p-6 overflow-y-auto max-h-[calc(90vh-120px)] space-y-6">
          {verificationTypes.includes('photo') && (
            <div>
              <label className="flex items-center gap-2 text-emerald-400 font-medium mb-3">
                <Camera className="w-5 h-5" />
                Photo Documentation * ({photoFiles.length}/10)
              </label>
              
              {isNative ? (
                <div className="flex gap-3 mb-4">
                  <button
                    type="button"
                    onClick={takePhoto}
                    disabled={capturing || photoFiles.length >= 10}
                    className="flex-1 py-3 bg-gradient-to-r from-blue-600 to-cyan-600 rounded-lg font-medium flex items-center justify-center gap-2 hover:from-blue-700 hover:to-cyan-700 transition-all disabled:opacity-50"
                  >
                    <Camera className="w-5 h-5" />
                    {capturing ? 'Opening Camera...' : 'Take Photo'}
                  </button>
                  <button
                    type="button"
                    onClick={pickPhoto}
                    disabled={capturing || photoFiles.length >= 10}
                    className="flex-1 py-3 bg-white/10 hover:bg-white/20 rounded-lg font-medium flex items-center justify-center gap-2 transition-all disabled:opacity-50"
                  >
                    <Upload className="w-5 h-5" />
                    Choose from Gallery
                  </button>
                </div>
              ) : (
                <div className="mb-4">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="w-full py-3 bg-white/10 hover:bg-white/20 rounded-lg font-medium flex items-center justify-center gap-2 transition-all"
                  >
                    <Upload className="w-5 h-5" />
                    Upload Photos
                  </button>
                </div>
              )}
              
              <input
                ref={fileInputRef}
                type="file"
                multiple
                accept="image/*"
                onChange={handleFileSelect}
                className="hidden"
              />
              
              {photoPreviews.length > 0 && (
                <div className="grid grid-cols-3 gap-2 mt-3">
                  {photoPreviews.map((url, idx) => (
                    <div key={idx} className="relative group">
                      <img
                        src={url}
                        alt={`Preview ${idx}`}
                        className="w-full h-24 object-cover rounded-lg"
                      />
                      <button
                        onClick={() => removePhoto(idx)}
                        className="absolute top-1 right-1 p-1 bg-red-500 rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
                      >
                        <Trash2 className="w-3 h-3 text-white" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
              
              <p className="text-xs text-white/40 mt-2">
                {photoFiles.length === 0 
                  ? "Take a photo to document your work" 
                  : `${photoFiles.length} photo(s) captured`}
              </p>
            </div>
          )}

          {verificationTypes.includes('numeric') && (
            <div>
              <label className="flex items-center gap-2 text-blue-400 font-medium mb-3">
                <Hash className="w-5 h-5" />
                Numeric Value *
              </label>
              <input
                type="number"
                value={numericValue}
                onChange={(e) => setNumericValue(e.target.value)}
                placeholder="Enter value (e.g., temperature, count, etc.)"
                className="w-full px-4 py-2 bg-white/10 border border-white/20 rounded-lg text-white"
              />
            </div>
          )}

          {verificationTypes.includes('yes_no') && (
            <div>
              <label className="flex items-center gap-2 text-amber-400 font-medium mb-3">
                <CheckSquare className="w-5 h-5" />
                Confirmation *
              </label>
              <div className="flex gap-4">
                <button
                  onClick={() => setYesNoValue(true)}
                  className={`flex-1 py-3 rounded-lg border-2 transition-all ${
                    yesNoValue === true 
                      ? 'border-emerald-500 bg-emerald-500/10 text-emerald-400' 
                      : 'border-white/20 text-white/60 hover:border-white/40'
                  }`}
                >
                  <Check className="w-5 h-5 mx-auto mb-1" />
                  Yes
                </button>
                <button
                  onClick={() => setYesNoValue(false)}
                  className={`flex-1 py-3 rounded-lg border-2 transition-all ${
                    yesNoValue === false 
                      ? 'border-red-500 bg-red-500/10 text-red-400' 
                      : 'border-white/20 text-white/60 hover:border-white/40'
                  }`}
                >
                  <XIcon className="w-5 h-5 mx-auto mb-1" />
                  No
                </button>
              </div>
            </div>
          )}

          {verificationTypes.includes('text') && (
            <div>
              <label className="flex items-center gap-2 text-purple-400 font-medium mb-3">
                <Type className="w-5 h-5" />
                Text Response *
              </label>
              <textarea
                value={textValue}
                onChange={(e) => setTextValue(e.target.value)}
                rows="4"
                placeholder="Enter your response..."
                className="w-full px-4 py-2 bg-white/10 border border-white/20 rounded-lg text-white resize-none"
              />
            </div>
          )}


          {verificationTypes.includes('signature') && (
            <div>
              <label className="flex items-center gap-2 text-purple-400 font-medium mb-3">
                <Pen className="w-5 h-5" />
                Signature *
              </label>
              <SignaturePad
                onSave={(sig) => setSignatureData(sig)}
                onClear={() => setSignatureData(null)}
                width={500}
                height={200}
              />
            </div>
          )}

          {verificationTypes.includes('gps') && (
            <div>
              <label className="flex items-center gap-2 text-green-400 font-medium mb-3">
                <MapPin className="w-5 h-5" />
                Location Verification *
              </label>
              <button
                type="button"
                onClick={async () => {
                  try {
                    const loc = await getCurrentLocation();
                    setCapturedLocation(loc);
                    toast.success('Location captured!');
                  } catch (err) {
                    toast.error(err);
                  }
                }}
                disabled={gpsLoading}
                className="w-full py-3 bg-white/10 rounded-lg flex items-center justify-center gap-2 hover:bg-white/20 transition-colors disabled:opacity-50"
              >
                {gpsLoading ? (
                  <Loader className="w-5 h-5 animate-spin" />
                ) : capturedLocation ? (
                  <>
                    <MapPin className="w-5 h-5 text-green-400" />
                    Location captured ✓
                  </>
                ) : (
                  <>
                    <MapPin className="w-5 h-5" />
                    Capture Current Location
                  </>
                )}
              </button>
              {capturedLocation && (
                <div className="mt-2 p-2 bg-green-500/10 rounded-lg">
                  <p className="text-xs text-green-400">
                    📍 Location recorded
                  </p>
                  <p className="text-xs text-white/40 mt-1">
                    Lat: {capturedLocation.lat.toFixed(6)}, Lng: {capturedLocation.lng.toFixed(6)}
                    <br />
                    Accuracy: ±{Math.round(capturedLocation.accuracy)}m
                    <br />
                    Time: {new Date(capturedLocation.timestamp).toLocaleTimeString()}
                  </p>
                </div>
              )}
            </div>
          )}
        </div>

        

        <div className="sticky bottom-0 bg-gray-950/95 border-t border-white/10 px-6 py-4">
          <button
            onClick={handleSubmit}
            disabled={loading}
            className="w-full py-3 bg-blue-600 rounded-lg font-semibold disabled:opacity-50 hover:bg-blue-700 transition-colors"
          >
            {loading ? 'Submitting...' : 'Submit for Review'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default TaskSubmissionModal;
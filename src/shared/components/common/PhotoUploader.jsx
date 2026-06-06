// src/components/common/PhotoUploader.jsx
import React, { useRef } from 'react';
import { Camera, Trash2, Upload } from 'lucide-react';
import toast from 'react-hot-toast';

const PhotoUploader = ({ photos, setPhotos, previews, setPreviews, maxPhotos = 10 }) => {
  const fileInputRef = useRef();

  const handlePhotoSelect = (e) => {
    const selectedFiles = Array.from(e.target.files);
    const remainingSlots = maxPhotos - photos.length;
    const validFiles = selectedFiles.slice(0, remainingSlots).filter(file => file.size <= 50 * 1024 * 1024);
    
    if (validFiles.length !== selectedFiles.length) {
      toast.error(`Max ${maxPhotos} photos, each under 50MB`);
    }
    
    setPhotos([...photos, ...validFiles]);
    
    validFiles.forEach(file => {
      const reader = new FileReader();
      reader.onloadend = () => setPreviews(prev => [...prev, reader.result]);
      reader.readAsDataURL(file);
    });
  };

  const removePhoto = (index) => {
    setPhotos(photos.filter((_, i) => i !== index));
    setPreviews(previews.filter((_, i) => i !== index));
  };

  return (
    <div>
      <div
        onClick={() => fileInputRef.current?.click()}
        className="border-2 border-dashed border-white/20 rounded-xl p-6 text-center cursor-pointer hover:border-blue-500 transition-colors bg-white/5"
      >
        <Upload className="w-10 h-10 text-white/40 mx-auto mb-3" />
        <p className="text-white/60">Click to upload photos</p>
        <p className="text-xs text-white/40 mt-1">Up to {maxPhotos} photos (Max 50MB each)</p>
      </div>
      <input ref={fileInputRef} type="file" multiple accept="image/*" onChange={handlePhotoSelect} className="hidden" />
      
      {previews.length > 0 && (
        <div className="grid grid-cols-3 gap-2 mt-3">
          {previews.map((url, idx) => (
            <div key={idx} className="relative group">
              <img src={url} alt={`Preview ${idx}`} className="w-full h-24 object-cover rounded-lg" />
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
    </div>
  );
};

export default PhotoUploader;
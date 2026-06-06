import React, { useState, useRef } from 'react';
import { motion } from 'framer-motion';
import { 
  X, Upload, Camera, Package, Hash, Calendar, 
  Barcode, Trash2, Plus, Minus, MapPin, Tag, FileText
} from 'lucide-react';
import { useExpiry } from '@/core/expiry/ExpiryContext';
import { PRODUCT_CATEGORIES, PRODUCT_LOCATIONS } from '@/shared/constants/productConstants';
import toast from 'react-hot-toast';
import { Capacitor } from '@capacitor/core';
import { Camera as CapacitorCamera, CameraResultType, CameraSource } from '@capacitor/camera';

const AddExpiryProductModal = ({ isOpen, onClose, onProductAdded }) => {
  const { addExpiryProduct } = useExpiry();
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    productName: '',
    brand: '',
    category: '',
    size: '',
    quantity: 1,
    barcode: '',
    expiryDate: '',
    location: '',
    notes: ''
  });
  const [photos, setPhotos] = useState([]);
  const [photoPreviews, setPhotoPreviews] = useState([]);
  const [capturing, setCapturing] = useState(false);

  const isNative = Capacitor.isNativePlatform();

  const base64ToBlob = (base64, contentType = 'image/jpeg') => {
    const byteCharacters = atob(base64.split(',')[1]);
    const byteNumbers = new Array(byteCharacters.length);
    for (let i = 0; i < byteCharacters.length; i++) {
      byteNumbers[i] = byteCharacters.charCodeAt(i);
    }
    const byteArray = new Uint8Array(byteNumbers);
    return new Blob([byteArray], { type: contentType });
  };

  // Take photo using Capacitor Camera plugin
  const takePhoto = async () => {
    if (photos.length >= 10) {
      toast.error('Maximum 10 photos allowed');
      return;
    }

    setCapturing(true);
    try {
      const photo = await CapacitorCamera.getPhoto({
        quality: 90,
        allowEditing: false,
        resultType: CameraResultType.Base64,
        source: CameraSource.Camera,
        saveToGallery: false
      });

      if (photo && photo.base64String) {
        const blob = base64ToBlob(`data:image/jpeg;base64,${photo.base64String}`, 'image/jpeg');
        const fileName = `product_${Date.now()}.jpg`;
        const file = new File([blob], fileName, { type: 'image/jpeg' });
        
        setPhotos([...photos, file]);
        setPhotoPreviews([...photoPreviews, `data:image/jpeg;base64,${photo.base64String}`]);
        toast.success('Photo captured!');
      }
    } catch (error) {
      console.error('Camera error:', error);
      if (!error.message?.includes('cancel')) {
        toast.error('Failed to take photo');
      }
    } finally {
      setCapturing(false);
    }
  };

  // Pick photo from gallery
  const pickPhoto = async () => {
    if (photos.length >= 10) {
      toast.error('Maximum 10 photos allowed');
      return;
    }

    setCapturing(true);
    try {
      const photo = await CapacitorCamera.getPhoto({
        quality: 90,
        allowEditing: false,
        resultType: CameraResultType.Base64,
        source: CameraSource.Photos,
        saveToGallery: false
      });

      if (photo && photo.base64String) {
        const blob = base64ToBlob(`data:image/jpeg;base64,${photo.base64String}`, 'image/jpeg');
        const fileName = `gallery_${Date.now()}.jpg`;
        const file = new File([blob], fileName, { type: 'image/jpeg' });
        
        setPhotos([...photos, file]);
        setPhotoPreviews([...photoPreviews, `data:image/jpeg;base64,${photo.base64String}`]);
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

  // Fallback file upload for web
  const handleFileSelect = (e) => {
    const selectedFiles = Array.from(e.target.files);
    const remainingSlots = 10 - photos.length;
    const validFiles = selectedFiles.slice(0, remainingSlots).filter(file => file.size <= 50 * 1024 * 1024);
    
    if (validFiles.length !== selectedFiles.length) {
      toast.error(`Max 10 photos, each under 50MB`);
    }
    
    setPhotos([...photos, ...validFiles]);
    
    validFiles.forEach(file => {
      const reader = new FileReader();
      reader.onloadend = () => setPhotoPreviews(prev => [...prev, reader.result]);
      reader.readAsDataURL(file);
    });
  };

  const removePhoto = (index) => {
    if (photoPreviews[index]?.startsWith('blob:')) {
      URL.revokeObjectURL(photoPreviews[index]);
    }
    setPhotos(photos.filter((_, i) => i !== index));
    setPhotoPreviews(photoPreviews.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!formData.productName.trim()) {
      toast.error('Please enter product name');
      return;
    }
    
    if (!formData.expiryDate) {
      toast.error('Please select expiry date');
      return;
    }
    
    if (photos.length === 0) {
      toast.error('Please take at least one photo of the product');
      return;
    }
    
    setLoading(true);
    try {
      await addExpiryProduct(formData, photos);
      onProductAdded();
      onClose();
      
      // Reset form
      setFormData({
        productName: '',
        brand: '',
        category: '',
        size: '',
        quantity: 1,
        barcode: '',
        expiryDate: '',
        location: '',
        notes: ''
      });
      
      // Cleanup photo previews
      photoPreviews.forEach(preview => {
        if (preview.startsWith('blob:')) URL.revokeObjectURL(preview);
      });
      setPhotos([]);
      setPhotoPreviews([]);
    } catch (error) {
      console.error(error);
      toast.error('Failed to add product');
    } finally {
      setLoading(false);
    }
  };

  const incrementQuantity = () => {
    setFormData({ ...formData, quantity: formData.quantity + 1 });
  };

  const decrementQuantity = () => {
    if (formData.quantity > 1) {
      setFormData({ ...formData, quantity: formData.quantity - 1 });
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/80 backdrop-blur-sm" onClick={onClose} />
      
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="relative w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl glass-effect"
      >
        <div className="sticky top-0 z-10 bg-gray-950/95 backdrop-blur-sm border-b border-white/10 px-6 py-4">
          <div className="flex justify-between items-center">
            <div>
              <h2 className="text-xl font-semibold text-white">Record Expiring Product</h2>
              <p className="text-sm text-white/60 mt-1">Take a photo and add product details</p>
            </div>
            <button onClick={onClose} className="text-white/60 hover:text-white p-1 rounded-lg hover:bg-white/10">
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>
        
        <div className="p-6">
          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Product Name */}
            <div>
              <label className="block text-sm font-medium text-white/70 mb-1">
                Product Name *
              </label>
              <div className="relative">
                <Package className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/40" />
                <input
                  type="text"
                  value={formData.productName}
                  onChange={(e) => setFormData({ ...formData, productName: e.target.value })}
                  placeholder="e.g., Fresh Milk, Bread, Yogurt"
                  className="w-full pl-10 pr-4 py-2 bg-white/10 border border-white/20 rounded-lg focus:outline-none focus:border-blue-500 text-white"
                  required
                />
              </div>
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-white/70 mb-1">
                  Brand
                </label>
                <div className="relative">
                  <Tag className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/40" />
                  <input
                    type="text"
                    value={formData.brand}
                    onChange={(e) => setFormData({ ...formData, brand: e.target.value })}
                    placeholder="e.g., DairyFresh"
                    className="w-full pl-10 pr-4 py-2 bg-white/10 border border-white/20 rounded-lg focus:outline-none focus:border-blue-500 text-white"
                  />
                </div>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-white/70 mb-1">
                  Category
                </label>
                <select
                  value={formData.category}
                  onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                  className="w-full px-4 py-2 bg-white/10 border border-white/20 rounded-lg focus:outline-none focus:border-blue-500 text-white"
                >
                  <option value="">Select category</option>
                  {PRODUCT_CATEGORIES.map(cat => (
                    <option key={cat} value={cat}>{cat}</option>
                  ))}
                </select>
              </div>
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-white/70 mb-1">
                  Size/Weight
                </label>
                <input
                  type="text"
                  value={formData.size}
                  onChange={(e) => setFormData({ ...formData, size: e.target.value })}
                  placeholder="e.g., 1L, 500g"
                  className="w-full px-4 py-2 bg-white/10 border border-white/20 rounded-lg focus:outline-none focus:border-blue-500 text-white"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-white/70 mb-1">
                  Quantity *
                </label>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={decrementQuantity}
                    className="p-2 bg-white/10 hover:bg-white/20 rounded-lg transition-colors"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <input
                    type="number"
                    value={formData.quantity}
                    onChange={(e) => setFormData({ ...formData, quantity: parseInt(e.target.value) || 1 })}
                    min="1"
                    className="w-full text-center px-4 py-2 bg-white/10 border border-white/20 rounded-lg focus:outline-none focus:border-blue-500 text-white"
                  />
                  <button
                    type="button"
                    onClick={incrementQuantity}
                    className="p-2 bg-white/10 hover:bg-white/20 rounded-lg transition-colors"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-white/70 mb-1">
                  Expiry Date *
                </label>
                <div className="relative">
                  <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/40" />
                  <input
                    type="date"
                    value={formData.expiryDate}
                    onChange={(e) => setFormData({ ...formData, expiryDate: e.target.value })}
                    className="w-full pl-10 pr-4 py-2 bg-white/10 border border-white/20 rounded-lg focus:outline-none focus:border-blue-500 text-white"
                    required
                  />
                </div>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-white/70 mb-1">
                  Location
                </label>
                <div className="relative">
                  <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/40" />
                  <select
                    value={formData.location}
                    onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                    className="w-full pl-10 pr-4 py-2 bg-white/10 border border-white/20 rounded-lg focus:outline-none focus:border-blue-500 text-white"
                  >
                    <option value="">Select location</option>
                    {PRODUCT_LOCATIONS.map(loc => (
                      <option key={loc} value={loc}>{loc}</option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
            
            <div>
              <label className="block text-sm font-medium text-white/70 mb-1">
                Barcode (Optional)
              </label>
              <div className="relative">
                <Barcode className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/40" />
                <input
                  type="text"
                  value={formData.barcode}
                  onChange={(e) => setFormData({ ...formData, barcode: e.target.value })}
                  placeholder="Scan or enter barcode"
                  className="w-full pl-10 pr-4 py-2 bg-white/10 border border-white/20 rounded-lg focus:outline-none focus:border-blue-500 text-white"
                />
              </div>
            </div>
            
            <div>
              <label className="block text-sm font-medium text-white/70 mb-1">
                Notes
              </label>
              <div className="relative">
                <FileText className="absolute left-3 top-3 w-4 h-4 text-white/40" />
                <textarea
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  rows="3"
                  placeholder="Any additional information..."
                  className="w-full pl-10 pr-4 py-2 bg-white/10 border border-white/20 rounded-lg focus:outline-none focus:border-blue-500 text-white resize-none"
                />
              </div>
            </div>
            
            {/* Photo Section */}
            <div>
              <label className="block text-sm font-medium text-white/70 mb-2">
                Product Photos * ({photos.length}/10)
              </label>
              
              <div className="flex gap-3 mb-4">
                <button
                  type="button"
                  onClick={takePhoto}
                  disabled={capturing || photos.length >= 10}
                  className="flex-1 py-3 bg-gradient-to-r from-blue-600 to-cyan-600 rounded-xl font-medium flex items-center justify-center gap-3 hover:from-blue-700 hover:to-cyan-700 transition-all disabled:opacity-50"
                >
                  <Camera className="w-5 h-5" />
                  {capturing ? 'Opening Camera...' : 'Take Photo'}
                </button>
                
                <button
                  type="button"
                  onClick={pickPhoto}
                  disabled={capturing || photos.length >= 10}
                  className="flex-1 py-3 bg-white/10 hover:bg-white/20 rounded-xl font-medium flex items-center justify-center gap-3 transition-all disabled:opacity-50"
                >
                  <Upload className="w-5 h-5" />
                  Choose from Gallery
                </button>
              </div>
              
              {/* Fallback file input for web */}
              {!isNative && (
                <div className="mb-4">
                  <label className="block text-sm text-white/60 mb-2">Or upload from computer:</label>
                  <input
                    type="file"
                    multiple
                    accept="image/*"
                    onChange={handleFileSelect}
                    className="w-full px-4 py-2 bg-white/10 border border-white/20 rounded-lg text-white file:mr-4 file:py-2 file:px-4 file:rounded-lg file:bg-blue-600 file:text-white file:border-0 cursor-pointer"
                  />
                </div>
              )}
              
              {photoPreviews.length > 0 && (
                <div className="grid grid-cols-3 gap-2 mt-3">
                  {photoPreviews.map((url, idx) => (
                    <div key={idx} className="relative group">
                      <img 
                        src={url} 
                        alt={`Product ${idx + 1}`} 
                        className="w-full h-24 object-cover rounded-lg"
                      />
                      <button
                        type="button"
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
                Take clear photos showing the product and expiry date
              </p>
            </div>
            
            <div className="flex gap-3 pt-4">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 px-4 py-2 bg-white/10 hover:bg-white/20 rounded-lg transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={loading || photos.length === 0}
                className="flex-1 px-4 py-2 bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-700 hover:to-cyan-700 rounded-lg font-semibold transition-all disabled:opacity-50 text-white"
              >
                {loading ? (
                  <div className="flex items-center justify-center gap-2">
                    <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    Recording...
                  </div>
                ) : (
                  'Record Product'
                )}
              </button>
            </div>
          </form>
        </div>
      </motion.div>
    </div>
  );
};

export default AddExpiryProductModal;
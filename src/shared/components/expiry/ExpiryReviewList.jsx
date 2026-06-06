import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useExpiry } from '@/core/expiry/ExpiryContext';
import { useAuth } from '@/core/auth/AuthContext';
import { 
  Package, Calendar, MapPin, Trash2, 
  CheckCircle, XCircle, Clock, X, ChevronDown, 
  ChevronUp, AlertCircle 
} from 'lucide-react';
import ProductActionModal from './ProductActionModal';
import ConfirmationModal from '../common/ConfirmationModal';
import PhotoLightbox from '../common/PhotoLightbox';

const ExpiryReviewList = () => {
  const { user, userRole } = useAuth();
  const { 
    expiryProducts, 
    filteredProducts, 
    deleteExpiryProduct,
    takeActionOnProduct,
    dateRange,
    clearDateFilter
  } = useExpiry();
  
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [expandedProductId, setExpandedProductId] = useState(null);
  const [showActionModal, setShowActionModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [lightboxPhotos, setLightboxPhotos] = useState([]);
  const [currentPhotoIndex, setCurrentPhotoIndex] = useState(0);
  const [displayProducts, setDisplayProducts] = useState([]);

  // Determine which products to show based on filters
  useEffect(() => {
    let productsToShow = [];
    
    // If filteredProducts has items (custom date filter applied), use those
    if (filteredProducts && filteredProducts.length > 0) {
      productsToShow = filteredProducts;
    } 
    // Otherwise use all expiry products
    else if (expiryProducts && expiryProducts.length > 0) {
      productsToShow = expiryProducts;
    }
    
    setDisplayProducts(productsToShow);
  }, [expiryProducts, filteredProducts]);

  // Reset expansion when products change
  useEffect(() => {
    setExpandedProductId(null);
  }, [displayProducts.length]);

  const formatDate = (dateStr) => {
    if (!dateStr) return '';
    const [year, month, day] = dateStr.split('-');
    return `${month}/${day}`;
  };

  const getStatusBadge = (product) => {
    if (product.status === 'pending') {
      return { text: 'Pending', color: 'bg-yellow-500/20 text-yellow-400', icon: Clock };
    }
    if (product.status === 'kept') {
      return { text: 'Kept', color: 'bg-green-500/20 text-green-400', icon: CheckCircle };
    }
    if (product.status === 'removed') {
      return { text: 'Removed', color: 'bg-red-500/20 text-red-400', icon: XCircle };
    }
    if (product.status === 'discounted') {
      return { text: 'Discounted', color: 'bg-amber-500/20 text-amber-400', icon: CheckCircle };
    }
    if (product.status === 'returned') {
      return { text: 'Returned', color: 'bg-purple-500/20 text-purple-400', icon: CheckCircle };
    }
    return { text: product.status || 'Pending', color: 'bg-white/10 text-white/60', icon: Package };
  };

  const getExpiryColor = (daysUntil) => {
    if (daysUntil < 0) return 'text-red-400';
    if (daysUntil === 0) return 'text-red-400 font-bold';
    if (daysUntil === 1) return 'text-orange-400';
    if (daysUntil <= 3) return 'text-orange-400';
    if (daysUntil <= 7) return 'text-yellow-400';
    if (daysUntil <= 14) return 'text-blue-400';
    return 'text-emerald-400';
  };

  const toggleExpand = (productId) => {
    setExpandedProductId(expandedProductId === productId ? null : productId);
  };

  const openLightbox = (photos, index) => {
    setLightboxPhotos(photos);
    setCurrentPhotoIndex(index);
    setLightboxOpen(true);
  };

  const handleDelete = async () => {
    if (selectedProduct) {
      await deleteExpiryProduct(selectedProduct.id);
      setShowDeleteModal(false);
      setSelectedProduct(null);
      setExpandedProductId(null);
    }
  };

  const handleActionConfirm = async (productId, decision, notes) => {
    await takeActionOnProduct(productId, decision, notes);
    setShowActionModal(false);
    setSelectedProduct(null);
    setExpandedProductId(null);
  };

  if (displayProducts.length === 0) {
    const hasActiveFilter = (filteredProducts && filteredProducts.length === 0) || dateRange.startDate || dateRange.endDate;
    
    return (
      <div className="text-center py-12 glass-effect rounded-xl">
        <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-white/5 flex items-center justify-center">
          <Package className="w-8 h-8 text-white/40" />
        </div>
        <p className="text-white/60">
          {hasActiveFilter ? 'No products found for the selected date range' : 'No products found'}
        </p>
        <p className="text-sm text-white/40 mt-1">
          {hasActiveFilter ? 'Try adjusting your filter criteria' : 'Add products using the button above'}
        </p>
        {hasActiveFilter && (
          <button
            onClick={clearDateFilter}
            className="mt-4 px-4 py-2 bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors text-sm"
          >
            Clear Filter
          </button>
        )}
      </div>
    );
  }

  return (
    <>
      <div className="space-y-2">
        {displayProducts.map((product, index) => {
          const statusBadge = getStatusBadge(product);
          const StatusIcon = statusBadge.icon;
          const isExpanded = expandedProductId === product.id;
          const isPending = product.status === 'pending';
          const hasActionTaken = product.actionTaken;
          const canTakeAction = isPending && !hasActionTaken;
          const expiryColor = getExpiryColor(product.daysUntil);
          
          return (
            <motion.div
              key={product.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: (index % 20) * 0.03 }}
              className="glass-effect rounded-xl overflow-hidden hover:bg-white/5 transition-colors"
            >
              {/* Compact Row - Always Visible */}
              <div 
                className="p-4 flex items-center gap-4 cursor-pointer"
                onClick={() => toggleExpand(product.id)}
              >
                {/* Product Image Thumbnail */}
                <div 
                  className="w-12 h-12 rounded-lg bg-white/10 flex items-center justify-center overflow-hidden flex-shrink-0 cursor-pointer hover:opacity-80 transition-opacity"
                  onClick={(e) => {
                    e.stopPropagation();
                    if (product.photos && product.photos.length > 0) {
                      openLightbox(product.photos, 0);
                    }
                  }}
                >
                  {product.photos?.[0] ? (
                    <img 
                      src={product.photos[0]} 
                      alt={product.productName}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <Package className="w-6 h-6 text-white/40" />
                  )}
                </div>
                
                {/* Product Basic Info */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="font-semibold text-white truncate">{product.productName}</h3>
                    {product.brand && (
                      <span className="text-xs text-white/40">• {product.brand}</span>
                    )}
                  </div>
                  <div className="flex items-center gap-3 mt-1 text-xs">
                    <span className="text-white/60">Qty: {product.quantity}</span>
                    <span className={`flex items-center gap-1 ${expiryColor}`}>
                      <Calendar className="w-3 h-3" />
                      {formatDate(product.expiryDate)}
                      {product.daysUntil !== undefined && (
                        <span>({product.daysUntil < 0 ? 'Expired' : `${product.daysUntil}d`})</span>
                      )}
                    </span>
                  </div>
                </div>
                
                {/* Status Badge & Expand Icon */}
                <div className="flex items-center gap-3">
                  <div className={`px-2 py-1 rounded-full text-xs flex items-center gap-1 ${statusBadge.color}`}>
                    <StatusIcon className="w-3 h-3" />
                    <span className="hidden sm:inline">{statusBadge.text}</span>
                  </div>
                  {isExpanded ? (
                    <ChevronUp className="w-5 h-5 text-white/40" />
                  ) : (
                    <ChevronDown className="w-5 h-5 text-white/40" />
                  )}
                </div>
              </div>
              
              {/* Expanded Details */}
              <AnimatePresence>
                {isExpanded && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.2 }}
                    className="border-t border-white/10 bg-white/5"
                  >
                    <div className="p-4 space-y-4">
                      {/* All Photos Row */}
                      {product.photos && product.photos.length > 0 && (
                        <div>
                          <p className="text-xs text-white/40 mb-2">Photos ({product.photos.length})</p>
                          <div className="flex gap-2 flex-wrap">
                            {product.photos.map((photo, idx) => (
                              <div
                                key={idx}
                                onClick={() => openLightbox(product.photos, idx)}
                                className="w-16 h-16 rounded-lg overflow-hidden cursor-pointer hover:opacity-80 transition-opacity bg-white/10"
                              >
                                <img src={photo} alt={`${product.productName} ${idx + 1}`} className="w-full h-full object-cover" />
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                      
                      {/* Full Product Details Grid */}
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm">
                        <div>
                          <p className="text-xs text-white/40">Category</p>
                          <p className="text-white/80">{product.category || 'N/A'}</p>
                        </div>
                        <div>
                          <p className="text-xs text-white/40">Size/Weight</p>
                          <p className="text-white/80">{product.size || 'N/A'}</p>
                        </div>
                        <div>
                          <p className="text-xs text-white/40">Location</p>
                          <p className="text-white/80">{product.location || 'N/A'}</p>
                        </div>
                        <div>
                          <p className="text-xs text-white/40">Barcode</p>
                          <p className="text-white/80">{product.barcode || 'N/A'}</p>
                        </div>
                      </div>
                      
                      {/* Notes */}
                      {product.notes && (
                        <div>
                          <p className="text-xs text-white/40">Notes</p>
                          <p className="text-sm text-white/60">{product.notes}</p>
                        </div>
                      )}
                      
                      {/* Last Action */}
                      {product.lastAction && (
                        <div className="p-2 rounded-lg bg-blue-500/10">
                          <p className="text-blue-400 text-xs mb-1">Last Action:</p>
                          <p className="text-white/80 text-sm">{product.lastAction.action}</p>
                          {product.lastAction.notes && (
                            <p className="text-xs text-white/40 mt-1">Notes: {product.lastAction.notes}</p>
                          )}
                          <p className="text-xs text-white/40 mt-1">
                            By: {product.lastAction.takenByName} on {new Date(product.lastAction.takenAt).toLocaleString()}
                          </p>
                        </div>
                      )}
                      
                      {/* Recorded By */}
                      <div className="text-xs text-white/40">
                        Recorded by: {product.recordedByName} on {new Date(product.recordedAt).toLocaleDateString()}
                      </div>
                      
                      {/* Action Buttons */}
                      <div className="flex gap-2 pt-2 border-t border-white/10">
                        {canTakeAction && (
                          <button
                            onClick={() => {
                              setSelectedProduct(product);
                              setShowActionModal(true);
                            }}
                            className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 rounded-lg text-sm transition-colors"
                          >
                            Take Action
                          </button>
                        )}
                        
                        <button
                          onClick={() => {
                            setSelectedProduct(product);
                            setShowDeleteModal(true);
                          }}
                          className="px-3 py-1.5 bg-red-500/20 hover:bg-red-500/30 rounded-lg text-sm transition-colors text-red-400"
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          );
        })}
      </div>

      {/* Product Action Modal */}
      {showActionModal && selectedProduct && (
        <ProductActionModal
          isOpen={showActionModal}
          onClose={() => {
            setShowActionModal(false);
            setSelectedProduct(null);
          }}
          product={selectedProduct}
          onConfirm={handleActionConfirm}
        />
      )}

      {/* Delete Confirmation Modal */}
      <ConfirmationModal
        isOpen={showDeleteModal}
        onClose={() => {
          setShowDeleteModal(false);
          setSelectedProduct(null);
        }}
        onConfirm={handleDelete}
        title="Delete Product"
        message={`Are you sure you want to delete "${selectedProduct?.productName}"? This action cannot be undone.`}
        confirmText="Delete"
        type="danger"
      />

      {/* Photo Lightbox */}
      <PhotoLightbox
        isOpen={lightboxOpen}
        onClose={() => setLightboxOpen(false)}
        photos={lightboxPhotos}
        currentIndex={currentPhotoIndex}
        setCurrentIndex={setCurrentPhotoIndex}
      />
    </>
  );
};

export default ExpiryReviewList;
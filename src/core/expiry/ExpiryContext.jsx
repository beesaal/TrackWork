import * as XLSX from 'xlsx';
import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { 
  collection, query, where, onSnapshot, addDoc, updateDoc, 
  deleteDoc, doc, orderBy, getDocs, getDoc, writeBatch
} from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL, deleteObject } from 'firebase/storage';
import { db, storage } from '@/services/firebase/config';
import { useAuth } from '@/core/auth/AuthContext';
import { useNotification } from '@/core/notifications/useNotification';
import { getCompanyExpiryRef, getCompanyExpiryActionsRef, getCompanyExpiryDoc } from '@/shared/utils/firestorePaths';
import { PRODUCT_CATEGORIES, PRODUCT_LOCATIONS, EXPIRY_PRODUCT_STATUS } from '@/shared/constants/productConstants';
import { logError } from '@/shared/utils/errorHandler';


const ExpiryContext = createContext();

export const useExpiry = () => {
  const context = useContext(ExpiryContext);
  if (!context) {
    throw new Error('useExpiry must be used within ExpiryProvider');
  }
  return context;
};

export const ExpiryProvider = ({ children }) => {
  const { user, userRole, companyName } = useAuth();
  const { showSuccess, showError } = useNotification();
  
  const [expiryProducts, setExpiryProducts] = useState([]);
  const [filteredProducts, setFilteredProducts] = useState([]);
  const [actionHistory, setActionHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dateRange, setDateRange] = useState({ startDate: '', endDate: '' });
  const [stats, setStats] = useState({
    total: 0,
    expiringToday: 0,
    expiringTomorrow: 0,
    expiringThisWeek: 0,
    expiringNextTwoWeeks: 0,
    expired: 0
  });

  // Helper function to create date at local midnight
  const createLocalDate = useCallback((dateString) => {
    if (!dateString) return null;
    const [year, month, day] = dateString.split('-').map(Number);
    return new Date(year, month - 1, day);
  }, []);

  // Calculate days until expiry
  const getDaysUntilExpiry = useCallback((expiryDate) => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const expiry = createLocalDate(expiryDate);
    if (!expiry) return 999;
    const diffTime = expiry - today;
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays;
  }, [createLocalDate]);

  // Get expiry status color
  const getExpiryStatus = useCallback((daysUntil) => {
    if (daysUntil < 0) return { text: 'Expired', color: 'text-red-400', bg: 'bg-red-500/20', border: 'border-red-500/50' };
    if (daysUntil === 0) return { text: 'Expires Today!', color: 'text-red-400', bg: 'bg-red-500/20', border: 'border-red-500/50' };
    if (daysUntil === 1) return { text: 'Expires Tomorrow', color: 'text-orange-400', bg: 'bg-orange-500/20', border: 'border-orange-500/50' };
    if (daysUntil <= 3) return { text: `${daysUntil} days left`, color: 'text-orange-400', bg: 'bg-orange-500/20', border: 'border-orange-500/30' };
    if (daysUntil <= 7) return { text: `${daysUntil} days left`, color: 'text-yellow-400', bg: 'bg-yellow-500/20', border: 'border-yellow-500/30' };
    if (daysUntil <= 14) return { text: `${daysUntil} days left`, color: 'text-blue-400', bg: 'bg-blue-500/20', border: 'border-blue-500/30' };
    return { text: `${daysUntil} days left`, color: 'text-emerald-400', bg: 'bg-emerald-500/20', border: 'border-emerald-500/30' };
  }, []);

  // Listen for expiry products
  useEffect(() => {
    if (!user || !companyName) {
      setLoading(false);
      return;
    }

    const expiryRef = getCompanyExpiryRef(companyName);
    const expiryQuery = query(expiryRef, orderBy('expiryDate', 'asc'));

    const unsubscribe = onSnapshot(expiryQuery, (snapshot) => {
      const allProducts = [];
      snapshot.forEach((doc) => {
        const data = doc.data();
        const daysUntil = getDaysUntilExpiry(data.expiryDate);
        allProducts.push({ 
          id: doc.id, 
          ...data, 
          daysUntil,
          expiryStatus: getExpiryStatus(daysUntil)
        });
      });
      
      setExpiryProducts(allProducts);
      
      // Calculate stats
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const tomorrow = new Date(today);
      tomorrow.setDate(tomorrow.getDate() + 1);
      const nextWeek = new Date(today);
      nextWeek.setDate(nextWeek.getDate() + 7);
      const nextTwoWeeks = new Date(today);
      nextTwoWeeks.setDate(nextTwoWeeks.getDate() + 14);
      
      const expiringToday = allProducts.filter(p => {
        const expiry = createLocalDate(p.expiryDate);
        return expiry && expiry.getTime() === today.getTime();
      }).length;
      
      const expiringTomorrow = allProducts.filter(p => {
        const expiry = createLocalDate(p.expiryDate);
        return expiry && expiry.getTime() === tomorrow.getTime();
      }).length;
      
      const expiringThisWeek = allProducts.filter(p => {
        const expiry = createLocalDate(p.expiryDate);
        return expiry && expiry > today && expiry <= nextWeek;
      }).length;
      
      const expiringNextTwoWeeks = allProducts.filter(p => {
        const expiry = createLocalDate(p.expiryDate);
        return expiry && expiry > nextWeek && expiry <= nextTwoWeeks;
      }).length;
      
      const expired = allProducts.filter(p => {
        const expiry = createLocalDate(p.expiryDate);
        return expiry && expiry < today;
      }).length;
      
      setStats({
        total: allProducts.length,
        expiringToday,
        expiringTomorrow,
        expiringThisWeek,
        expiringNextTwoWeeks,
        expired
      });
      
      setLoading(false);
    }, (error) => {
      logError(error, 'ExpiryListener');
      setLoading(false);
    });

    return () => unsubscribe();
  }, [user, companyName, getDaysUntilExpiry, getExpiryStatus, createLocalDate]);

  // Fetch action history for reports
  const fetchActionHistory = useCallback(async (startDate, endDate) => {
    if (!companyName) return [];
    
    try {
      const historyRef = getCompanyExpiryActionsRef(companyName);
      let q = query(historyRef, orderBy('actionDate', 'desc'));
      
      if (startDate && endDate) {
        const start = new Date(startDate);
        start.setHours(0, 0, 0, 0);
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);
        q = query(
          historyRef, 
          where('actionDate', '>=', start.toISOString()), 
          where('actionDate', '<=', end.toISOString()), 
          orderBy('actionDate', 'desc')
        );
      }
      
      const snapshot = await getDocs(q);
      const history = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setActionHistory(history);
      return history;
    } catch (error) {
      logError(error, 'FetchActionHistory');
      showError(error, {}, { message: 'Failed to fetch action history' });
      return [];
    }
  }, [companyName, showError]);

  // Generate Excel Report
  const generateReport = useCallback(async (startDate, endDate) => {
    if (!companyName) {
      showError('Company not found');
      return;
    }
    
    try {
      let productsToExport = [];
      
      if (startDate && endDate) {
        const start = new Date(startDate);
        start.setHours(0, 0, 0, 0);
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);
        
        productsToExport = expiryProducts.filter(product => {
          const expiryDate = new Date(product.expiryDate);
          return expiryDate >= start && expiryDate <= end;
        });
      } else {
        productsToExport = [...expiryProducts];
      }
      
      if (productsToExport.length === 0) {
        showError('No products found for the selected date range');
        return;
      }
      
      const getPriorityLabel = (daysLeft) => {
        if (daysLeft < 0) return 'Expired';
        if (daysLeft === 0) return 'Today';
        if (daysLeft <= 3) return 'Urgent';
        if (daysLeft <= 7) return 'Soon';
        if (daysLeft <= 14) return 'Warning';
        return 'Normal';
      };
      
      const inventoryData = productsToExport.map(product => ({
        'Product Name': product.productName || 'N/A',
        'Brand': product.brand || 'N/A',
        'Category': product.category || 'N/A',
        'Size': product.size || 'N/A',
        'Quantity': product.quantity || 1,
        'Expiry Date': product.expiryDate || 'N/A',
        'Days Left': product.daysUntil !== undefined ? product.daysUntil : 'N/A',
        'Priority': getPriorityLabel(product.daysUntil),
        'Status': product.status || 'Pending',
        'Location': product.location || 'N/A',
        'Recorded By': product.recordedByName || 'Unknown',
        'Recorded At': product.recordedAt ? new Date(product.recordedAt).toLocaleDateString() : 'N/A',
        'Notes': product.notes || ''
      }));
      
      inventoryData.sort((a, b) => {
        const dateA = new Date(a['Expiry Date']);
        const dateB = new Date(b['Expiry Date']);
        if (isNaN(dateA)) return 1;
        if (isNaN(dateB)) return -1;
        return dateA - dateB;
      });
      
      const totalProducts = inventoryData.length;
      const totalQuantity = inventoryData.reduce((sum, item) => sum + (parseInt(item.Quantity) || 0), 0);
      
      const categoryMap = new Map();
      inventoryData.forEach(item => {
        const category = item.Category;
        const quantity = parseInt(item.Quantity) || 0;
        categoryMap.set(category, (categoryMap.get(category) || 0) + quantity);
      });
      
      const categoryData = Array.from(categoryMap.entries())
        .map(([category, quantity]) => ({ Category: category, Quantity: quantity }))
        .sort((a, b) => b.Quantity - a.Quantity);
      
      const statusMap = new Map();
      inventoryData.forEach(item => {
        const status = item.Status;
        statusMap.set(status, (statusMap.get(status) || 0) + 1);
      });
      
      const statusData = Array.from(statusMap.entries())
        .map(([status, count]) => ({ Status: status, Count: count }));
      
      const summaryData = [
        { Metric: 'Total Products', Value: totalProducts },
        { Metric: 'Total Quantity', Value: totalQuantity },
        { Metric: '', Value: '' },
        { Metric: '--- Category Breakdown ---', Value: '' },
        ...categoryData.map(cat => ({ Metric: cat.Category, Value: cat.Quantity })),
        { Metric: '', Value: '' },
        { Metric: '--- Status Breakdown ---', Value: '' },
        ...statusData.map(stat => ({ Metric: stat.Status, Value: stat.Count }))
      ];
      
      const expiringSoonData = inventoryData
        .filter(item => {
          const daysLeft = item['Days Left'];
          return (typeof daysLeft === 'number' && (daysLeft <= 30 || daysLeft < 0));
        })
        .map(item => ({
          'Product Name': item['Product Name'],
          'Brand': item['Brand'],
          'Category': item['Category'],
          'Size': item['Size'],
          'Quantity': item['Quantity'],
          'Expiry Date': item['Expiry Date'],
          'Days Left': item['Days Left'],
          'Priority': item['Priority'],
          'Status': item['Status'],
          'Location': item['Location'],
          'Recorded By': item['Recorded By'],
          'Recorded At': item['Recorded At'],
          'Notes': item['Notes']
        }));
      
      expiringSoonData.sort((a, b) => {
        if (typeof a['Days Left'] !== 'number') return 1;
        if (typeof b['Days Left'] !== 'number') return -1;
        return a['Days Left'] - b['Days Left'];
      });
      
      const wb = XLSX.utils.book_new();
      const inventorySheet = XLSX.utils.json_to_sheet(inventoryData);
      const summarySheet = XLSX.utils.json_to_sheet(summaryData);
      const expiringSoonSheet = XLSX.utils.json_to_sheet(expiringSoonData);
      
      XLSX.utils.book_append_sheet(wb, inventorySheet, 'Inventory');
      XLSX.utils.book_append_sheet(wb, summarySheet, 'Summary');
      XLSX.utils.book_append_sheet(wb, expiringSoonSheet, 'Expiring Soon');
      
      let fileName = `Expiry_Report_${new Date().toISOString().split('T')[0]}`;
      if (startDate && endDate) {
        fileName += `_${startDate}_to_${endDate}`;
      }
      fileName += '.xlsx';
      
      XLSX.writeFile(wb, fileName);
      
      showSuccess(`Report exported successfully! ${inventoryData.length} products exported.`);
      
    } catch (error) {
      logError(error, 'GenerateReport');
      showError(error, {}, { message: 'Failed to generate report' });
    }
  }, [companyName, expiryProducts, showSuccess, showError]);

  // Filter by date range
  const filterByDateRange = useCallback((startDate, endDate) => {
    setDateRange({ startDate, endDate });
    
    if (!startDate && !endDate) {
      setFilteredProducts([]);
      return;
    }
    
    let filtered = [...expiryProducts];
    
    if (startDate) {
      const start = createLocalDate(startDate);
      filtered = filtered.filter(product => {
        const expiryDate = createLocalDate(product.expiryDate);
        return expiryDate >= start;
      });
    }
    
    if (endDate) {
      const end = createLocalDate(endDate);
      end.setHours(23, 59, 59, 999);
      filtered = filtered.filter(product => {
        const expiryDate = createLocalDate(product.expiryDate);
        return expiryDate <= end;
      });
    }
    
    filtered.sort((a, b) => {
      const dateA = new Date(a.expiryDate);
      const dateB = new Date(b.expiryDate);
      return dateA - dateB;
    });
    
    setFilteredProducts(filtered);
  }, [expiryProducts, createLocalDate]);

  // Clear date filter
  const clearDateFilter = useCallback(() => {
    setDateRange({ startDate: '', endDate: '' });
    setFilteredProducts([]);
  }, []);

  // Add expiry product
  const addExpiryProduct = useCallback(async (productData, files = []) => {
    if (!companyName) {
      showError('Company not found');
      throw new Error('Company not found');
    }
    
    try {
      const uploadedPhotos = [];
      for (const file of files) {
        const fileName = `${Date.now()}_${file.name}`;
        const fileRef = ref(storage, `companies/${companyName}/expiryProducts/${fileName}`);
        await uploadBytes(fileRef, file);
        const downloadURL = await getDownloadURL(fileRef);
        uploadedPhotos.push(downloadURL);
      }
      
      const expiryRef = getCompanyExpiryRef(companyName);
      const docRef = await addDoc(expiryRef, {
        ...productData,
        recordedBy: user.uid,
        recordedByName: user.displayName || user.email,
        recordedAt: new Date().toISOString(),
        status: EXPIRY_PRODUCT_STATUS.PENDING,
        photos: uploadedPhotos,
        actionTaken: false,
        createdAt: new Date().toISOString()
      });
      
      showSuccess('Product recorded successfully!');
      return docRef.id;
    } catch (error) {
      logError(error, 'AddExpiryProduct');
      showError(error, {}, { message: 'Failed to record product' });
      throw error;
    }
  }, [companyName, user, showSuccess, showError]);

  // Take action on product
  const takeActionOnProduct = useCallback(async (productId, decision, notes = '') => {
    if (!companyName) {
      showError('Company not found');
      throw new Error('Company not found');
    }
    
    try {
      const productRef = getCompanyExpiryDoc(companyName, productId);
      const productSnap = await getDoc(productRef);
      
      if (!productSnap.exists()) {
        showError('Product not found');
        return;
      }
      
      const product = { id: productSnap.id, ...productSnap.data() };
      
      let newStatus = '';
      switch(decision) {
        case 'keep': newStatus = EXPIRY_PRODUCT_STATUS.KEPT || 'kept'; break;
        case 'remove': newStatus = EXPIRY_PRODUCT_STATUS.REMOVE || 'removed'; break;
        case 'discount': newStatus = EXPIRY_PRODUCT_STATUS.DISCOUNT || 'discounted'; break;
        case 'return': newStatus = EXPIRY_PRODUCT_STATUS.RETURN || 'returned'; break;
        default: newStatus = decision;
      }
      
      const actionRecord = {
        productId: productId,
        productName: product.productName,
        brand: product.brand || '',
        category: product.category || '',
        size: product.size || '',
        quantity: product.quantity,
        expiryDate: product.expiryDate,
        location: product.location || '',
        barcode: product.barcode || '',
        action: decision,
        notes: notes,
        takenBy: user.uid,
        takenByName: user.displayName || user.email,
        takenByRole: userRole,
        actionDate: new Date().toISOString(),
        statusBefore: product.status,
        statusAfter: newStatus,
        daysUntilExpiry: getDaysUntilExpiry(product.expiryDate)
      };
      
      const historyRef = getCompanyExpiryActionsRef(companyName);
      await addDoc(historyRef, actionRecord);
      
      await updateDoc(productRef, {
        status: newStatus,
        actionTaken: true,
        lastAction: {
          action: decision,
          notes: notes,
          takenBy: user.uid,
          takenByName: user.displayName || user.email,
          takenAt: new Date().toISOString()
        }
      });
      
      showSuccess(`Action recorded: ${decision}`);
    } catch (error) {
      logError(error, 'TakeActionOnProduct');
      showError(error, {}, { message: 'Failed to record action' });
      throw error;
    }
  }, [companyName, user, userRole, getDaysUntilExpiry, showSuccess, showError]);

  // Delete expiry product
  const deleteExpiryProduct = useCallback(async (productId) => {
    if (!companyName) {
      showError('Company not found');
      throw new Error('Company not found');
    }
    
    try {
      const product = expiryProducts.find(p => p.id === productId);
      
      if (product && product.photos && product.photos.length > 0) {
        for (const photoUrl of product.photos) {
          try {
            let fileRef;
            try {
              fileRef = ref(storage, photoUrl);
            } catch (refError) {
              const urlParts = photoUrl.split('/o/');
              if (urlParts.length > 1) {
                const pathWithParams = urlParts[1];
                const path = pathWithParams.split('?')[0];
                const decodedPath = decodeURIComponent(path);
                fileRef = ref(storage, decodedPath);
              } else {
                throw refError;
              }
            }
            await deleteObject(fileRef);
          } catch (storageError) {
            console.warn('Could not delete photo from storage:', storageError);
          }
        }
      }
      
      const productRef = getCompanyExpiryDoc(companyName, productId);
      await deleteDoc(productRef);
      showSuccess('Product deleted successfully');
    } catch (error) {
      logError(error, 'DeleteExpiryProduct');
      showError(error, {}, { message: 'Failed to delete product' });
      throw error;
    }
  }, [companyName, expiryProducts, showSuccess, showError]);

  // Export to CSV
  const exportToCSV = useCallback(() => {
    const productsToExport = filteredProducts.length > 0 ? filteredProducts : expiryProducts;
    
    const headers = ['Product Name', 'Brand', 'Category', 'Size', 'Quantity', 'Expiry Date', 'Days Left', 'Status', 'Location', 'Recorded By', 'Recorded At', 'Notes'];
    
    const csvData = productsToExport.map(p => [
      p.productName,
      p.brand || '',
      p.category || '',
      p.size || '',
      p.quantity,
      p.expiryDate,
      p.daysUntil,
      p.status,
      p.location || '',
      p.recordedByName,
      new Date(p.recordedAt).toLocaleDateString(),
      p.notes || ''
    ]);
    
    const csvContent = [headers, ...csvData].map(row => row.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `expiry_products_${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showSuccess('Products exported successfully');
  }, [expiryProducts, filteredProducts, showSuccess]);

  const value = {
    expiryProducts,
    filteredProducts,
    actionHistory,
    stats,
    loading,
    dateRange,
    addExpiryProduct,
    deleteExpiryProduct,
    filterByDateRange,
    clearDateFilter,
    takeActionOnProduct,
    fetchActionHistory,
    generateReport,
    exportToCSV,
    getDaysUntilExpiry,
    getExpiryStatus
  };

  return (
    <ExpiryContext.Provider value={value}>
      {children}
    </ExpiryContext.Provider>
  );
};
import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { useExpiry } from '@/core/expiry/ExpiryContext';
import { Calendar, Download, FileText, X, Eye } from 'lucide-react';
import toast from 'react-hot-toast';

const ReportGenerator = ({ isOpen, onClose }) => {
  const { fetchActionHistory, generateReport, actionHistory } = useExpiry();
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [loading, setLoading] = useState(false);
  const [history, setHistory] = useState([]);
  const [showPreview, setShowPreview] = useState(false);

  const formatDateForDisplay = (dateString) => {
    if (!dateString) return 'N/A';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
  };

  const formatDateTime = (dateString) => {
    if (!dateString) return 'N/A';
    const date = new Date(dateString);
    return date.toLocaleString('en-US', { 
      year: 'numeric', 
      month: 'short', 
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getActionBadge = (action) => {
    switch(action) {
      case 'keep': return { label: 'Kept on Sale', color: 'text-green-400', bg: 'bg-green-500/10' };
      case 'remove': return { label: 'Removed', color: 'text-red-400', bg: 'bg-red-500/10' };
      case 'discount': return { label: 'Discounted', color: 'text-amber-400', bg: 'bg-amber-500/10' };
      case 'return': return { label: 'Returned', color: 'text-purple-400', bg: 'bg-purple-500/10' };
      default: return { label: action, color: 'text-white/60', bg: 'bg-white/10' };
    }
  };

  // Generate Report (Excel)
  const handleGenerateReport = async () => {
    if (!startDate || !endDate) {
      toast.error('Please select both start and end dates');
      return;
    }
    
    if (startDate > endDate) {
      toast.error('Start date cannot be after end date');
      return;
    }
    
    setLoading(true);
    try {
      await generateReport(startDate, endDate);
    } catch (error) {
      console.error('Error generating report:', error);
      toast.error('Failed to generate report');
    } finally {
      setLoading(false);
    }
  };

  // Preview Records
  const handleViewHistory = async () => {
    if (!startDate || !endDate) {
      toast.error('Please select both start and end dates');
      return;
    }
    
    if (startDate > endDate) {
      toast.error('Start date cannot be after end date');
      return;
    }
    
    setLoading(true);
    try {
      const data = await fetchActionHistory(startDate, endDate);
      setHistory(data);
      setShowPreview(true);
      
      if (data.length === 0) {
        toast.error('No actions found for the selected date range');
      } else {
        toast.success(`Found ${data.length} records`);
      }
    } catch (error) {
      console.error('Error fetching history:', error);
      toast.error('Failed to fetch action history');
    } finally {
      setLoading(false);
    }
  };

  const getSummaryStats = () => {
    return {
      kept: history.filter(h => h.action === 'keep').length,
      removed: history.filter(h => h.action === 'remove').length,
      discounted: history.filter(h => h.action === 'discount').length,
      returned: history.filter(h => h.action === 'return').length
    };
  };

  if (!isOpen) return null;

  const summary = getSummaryStats();

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/80 backdrop-blur-sm" onClick={onClose} />
      
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="relative w-full max-w-5xl max-h-[90vh] overflow-hidden rounded-2xl glass-effect"
      >
        <div className="sticky top-0 z-10 bg-gray-950/95 backdrop-blur-sm border-b border-white/10 px-6 py-4">
          <div className="flex justify-between items-center">
            <div>
              <h2 className="text-xl font-semibold text-white">Expiry Action Report</h2>
              <p className="text-sm text-white/60 mt-1">Generate detailed Excel reports of all actions taken on expiring products</p>
            </div>
            <button onClick={onClose} className="text-white/60 hover:text-white p-1 rounded-lg hover:bg-white/10">
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>
        
        <div className="p-6 overflow-y-auto" style={{ maxHeight: 'calc(90vh - 80px)' }}>
          {/* Date Range Selection */}
          <div className="glass-effect rounded-xl p-4 mb-6">
            <h3 className="font-semibold mb-4 flex items-center gap-2">
              <Calendar className="w-5 h-5 text-blue-400" />
              Select Date Range
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm text-white/70 mb-1">Start Date</label>
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="w-full px-4 py-2 bg-white/10 border border-white/20 rounded-lg text-white"
                />
              </div>
              <div>
                <label className="block text-sm text-white/70 mb-1">End Date</label>
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="w-full px-4 py-2 bg-white/10 border border-white/20 rounded-lg text-white"
                />
              </div>
            </div>
            
            <div className="flex gap-3 mt-4">
              <button
                onClick={handleGenerateReport}
                disabled={loading}
                className="flex-1 px-4 py-2.5 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 rounded-lg transition-colors flex items-center justify-center gap-2 disabled:opacity-50 font-medium"
              >
                {loading ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    Generating Report...
                  </>
                ) : (
                  <>
                    <Download className="w-4 h-4" />
                    Generate Excel Report
                  </>
                )}
              </button>
              <button
                onClick={handleViewHistory}
                disabled={loading}
                className="px-4 py-2.5 bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors flex items-center gap-2 disabled:opacity-50"
              >
                <Eye className="w-4 h-4" />
                Preview
              </button>
            </div>
            
            <div className="mt-3 text-xs text-white/40 space-y-1">
              <p>📊 The Excel report includes 4 sheets:</p>
              <p className="ml-4">• <strong>Summary</strong> - Overview statistics and metrics</p>
              <p className="ml-4">• <strong>Detailed Records</strong> - Complete list of all actions</p>
              <p className="ml-4">• <strong>Action Summary</strong> - Breakdown by action type</p>
              <p className="ml-4">• <strong>Daily Activity</strong> - Actions grouped by day</p>
              <p className="mt-2">📁 File will be saved as Excel (.xlsx) format - compatible with Microsoft Excel, Google Sheets, and Numbers</p>
            </div>
          </div>
          
          {/* Preview Section */}
          {showPreview && (
            <div>
              <div className="flex justify-between items-center mb-4">
                <h3 className="font-semibold flex items-center gap-2">
                  <FileText className="w-5 h-5 text-blue-400" />
                  Preview ({history.length} records)
                </h3>
                <button
                  onClick={() => setShowPreview(false)}
                  className="text-white/40 hover:text-white/60 text-sm"
                >
                  Hide Preview
                </button>
              </div>
              
              {history.length === 0 ? (
                <div className="text-center py-8 glass-effect rounded-xl">
                  <FileText className="w-12 h-12 text-white/20 mx-auto mb-3" />
                  <p className="text-white/60">No actions found for the selected date range</p>
                </div>
              ) : (
                <div className="space-y-3 max-h-96 overflow-y-auto">
                  {/* Summary Cards */}
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
                    <div className="bg-green-500/10 rounded-lg p-3 text-center border border-green-500/20">
                      <p className="text-2xl font-bold text-green-400">{summary.kept}</p>
                      <p className="text-xs text-white/60">Kept on Sale</p>
                    </div>
                    <div className="bg-red-500/10 rounded-lg p-3 text-center border border-red-500/20">
                      <p className="text-2xl font-bold text-red-400">{summary.removed}</p>
                      <p className="text-xs text-white/60">Removed</p>
                    </div>
                    <div className="bg-amber-500/10 rounded-lg p-3 text-center border border-amber-500/20">
                      <p className="text-2xl font-bold text-amber-400">{summary.discounted}</p>
                      <p className="text-xs text-white/60">Discounted</p>
                    </div>
                    <div className="bg-purple-500/10 rounded-lg p-3 text-center border border-purple-500/20">
                      <p className="text-2xl font-bold text-purple-400">{summary.returned}</p>
                      <p className="text-xs text-white/60">Returned</p>
                    </div>
                  </div>
                  
                  {/* Detailed Records Preview */}
                  <div className="space-y-3">
                    {history.slice(0, 10).map((item, idx) => {
                      const actionInfo = getActionBadge(item.action);
                      return (
                        <div key={item.id || idx} className="bg-white/5 rounded-lg p-4 hover:bg-white/10 transition-colors">
                          <div className="flex justify-between items-start flex-wrap gap-2 mb-2">
                            <div>
                              <p className="font-semibold text-lg">{item.productName}</p>
                              <div className="flex flex-wrap gap-2 text-sm text-white/60">
                                {item.brand && <span>Brand: {item.brand}</span>}
                                {item.category && <span>• {item.category}</span>}
                                {item.size && <span>• {item.size}</span>}
                              </div>
                            </div>
                            <span className={`px-2 py-1 rounded-full text-xs font-medium ${actionInfo.bg} ${actionInfo.color}`}>
                              {actionInfo.label}
                            </span>
                          </div>
                          
                          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-3 text-sm">
                            <div>
                              <p className="text-xs text-white/40">Quantity</p>
                              <p className="text-white/80">{item.quantity}</p>
                            </div>
                            <div>
                              <p className="text-xs text-white/40">Expiry Date</p>
                              <p className="text-white/80">{formatDateForDisplay(item.expiryDate)}</p>
                            </div>
                            <div>
                              <p className="text-xs text-white/40">Taken By</p>
                              <p className="text-white/80">{item.takenByName}</p>
                            </div>
                            <div>
                              <p className="text-xs text-white/40">Action Date</p>
                              <p className="text-white/80">{formatDateTime(item.actionDate)}</p>
                            </div>
                          </div>
                          
                          {item.notes && (
                            <div className="mt-2 p-2 bg-white/5 rounded">
                              <p className="text-xs text-white/40">Notes:</p>
                              <p className="text-sm text-white/60">{item.notes}</p>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                  
                  {history.length > 10 && (
                    <p className="text-center text-white/40 text-sm py-2">
                      + {history.length - 10} more records. Generate the Excel report to see all data.
                    </p>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
};

export default ReportGenerator;
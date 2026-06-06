import React, { useState } from 'react';
import { useAuth } from '@/core/auth/AuthContext';
import { useExpiry } from '@/core/expiry/ExpiryContext';
import { useNotification } from '@/core/notifications/useNotification';
import AddExpiryProductModal from '@/shared/components/expiry/AddExpiryProductModal';
import ExpiryReviewList from '@/shared/components/expiry/ExpiryReviewList';
import ReportGenerator from '@/shared/components/expiry/ReportGenerator';
import { Package, PlusCircle, Calendar, Filter, X, TrendingUp, AlertCircle, Clock, FileText } from 'lucide-react';
import Button from '@/shared/components/ui/Button';

const ExpiryProductsScreen = () => {
  const { userRole } = useAuth();
  const { 
    stats, 
    filterByDateRange, 
    clearDateFilter, 
    expiryProducts
  } = useExpiry();
  const { showError } = useNotification();
  const [showAddModal, setShowAddModal] = useState(false);
  const [showDateFilter, setShowDateFilter] = useState(false);
  const [showReportModal, setShowReportModal] = useState(false);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [activeFilter, setActiveFilter] = useState(null);

  const applyDateFilter = () => {
    if (startDate && endDate && startDate > endDate) {
      showError('Start date cannot be after end date');
      return;
    }
    filterByDateRange(startDate, endDate);
    setShowDateFilter(false);
    setActiveFilter('custom');
  };

  const clearFilters = () => {
    setStartDate('');
    setEndDate('');
    clearDateFilter();
    setShowDateFilter(false);
    setActiveFilter(null);
  };

  const filterByExpiryStatus = (filterType) => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);
    const nextWeek = new Date(today);
    nextWeek.setDate(nextWeek.getDate() + 7);
    const nextTwoWeeks = new Date(today);
    nextTwoWeeks.setDate(nextTwoWeeks.getDate() + 14);
    
    let start = null;
    let end = null;
    
    switch (filterType) {
      case 'all':
        clearFilters();
        return;
      case 'today':
        start = today.toISOString().split('T')[0];
        end = today.toISOString().split('T')[0];
        break;
      case 'tomorrow':
        start = tomorrow.toISOString().split('T')[0];
        end = tomorrow.toISOString().split('T')[0];
        break;
      case 'thisWeek':
        start = today.toISOString().split('T')[0];
        end = nextWeek.toISOString().split('T')[0];
        break;
      case 'nextTwoWeeks':
        start = nextWeek.toISOString().split('T')[0];
        end = nextTwoWeeks.toISOString().split('T')[0];
        break;
      case 'expired':
        end = new Date(today.getTime() - 86400000).toISOString().split('T')[0];
        start = '2000-01-01';
        break;
      default:
        return;
    }
    
    setStartDate(start);
    setEndDate(end);
    filterByDateRange(start, end);
    setActiveFilter(filterType);
    setShowDateFilter(false);
  };

  const StatCard = ({ title, value, color, icon: Icon, filterType, tooltip }) => (
    <button
      onClick={() => filterByExpiryStatus(filterType)}
      className={`glass-effect rounded-xl p-4 border-l-4 ${color} hover:scale-105 transition-all duration-200 cursor-pointer group text-left w-full ${
        activeFilter === filterType ? 'ring-2 ring-blue-500' : ''
      }`}
    >
      <div className="flex items-center justify-between">
        <div>
          <p className="text-white/60 text-sm flex items-center gap-1">
            {title}
            {tooltip && (
              <span className="text-xs text-white/40 cursor-help" title={tooltip}>ⓘ</span>
            )}
          </p>
          <p className="text-2xl font-bold text-white">{value}</p>
        </div>
        <Icon className={`w-8 h-8 ${color.replace('border-', 'text-').replace('/30', '')} opacity-70 group-hover:opacity-100 transition-opacity`} />
      </div>
    </button>
  );

  return (
    <div className="space-y-6 animate-fade-in pb-8">
      <div className="flex flex-col space-y-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold gradient-text">Expiry Management</h1>
          <p className="text-white/60 mt-1 text-sm md:text-base">
            Track and manage all expiring products
          </p>
        </div>
        
        <div className="flex flex-col space-y-4">
          <div className="flex justify-end">
            <div className="flex gap-2 md:gap-3">
              <Button
                onClick={() => setShowDateFilter(!showDateFilter)}
                variant="secondary"
                icon={Filter}
              >
                <span className="hidden xs:inline">Filter by Date</span>
                <span className="xs:hidden">Filter</span>
              </Button>
              
              <Button
                onClick={() => setShowReportModal(true)}
                variant="warning"
                icon={FileText}
              >
                <span className="hidden xs:inline">Generate Report</span>
                <span className="xs:hidden">Report</span>
              </Button>
              
              <Button
                onClick={() => setShowAddModal(true)}
                icon={PlusCircle}
              >
                <span className="hidden xs:inline">Add Product</span>
                <span className="xs:hidden">Add</span>
              </Button>
            </div>
          </div>
        </div>
      </div>

      {activeFilter && (
        <div className="flex items-center gap-2 text-sm flex-wrap">
          <span className="text-white/60">Active filter:</span>
          <span className="px-2 py-0.5 rounded-full bg-blue-500/20 text-blue-400 text-xs md:text-sm">
            {activeFilter === 'today' && 'Expiring Today'}
            {activeFilter === 'tomorrow' && 'Expiring Tomorrow'}
            {activeFilter === 'thisWeek' && 'Expiring This Week'}
            {activeFilter === 'nextTwoWeeks' && 'Expiring Next Two Weeks'}
            {activeFilter === 'expired' && 'Expired Products'}
            {activeFilter === 'custom' && 'Custom Date Range'}
          </span>
          <button 
            onClick={clearFilters} 
            className="text-white/40 hover:text-white/60 text-xs underline"
          >
            Clear filter
          </button>
        </div>
      )}

      {showDateFilter && (
        <div className="glass-effect rounded-xl p-4 md:p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-white/90">Filter by Expiry Date Range</h3>
            <button 
              onClick={() => setShowDateFilter(false)} 
              className="text-white/60 hover:text-white p-1 rounded-lg hover:bg-white/10"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm text-white/70 mb-1">Start Date</label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full px-4 py-2.5 bg-white/10 border border-white/20 rounded-lg text-white text-sm"
              />
            </div>
            <div>
              <label className="block text-sm text-white/70 mb-1">End Date</label>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full px-4 py-2.5 bg-white/10 border border-white/20 rounded-lg text-white text-sm"
              />
            </div>
          </div>
          <div className="flex gap-3 mt-4">
            <Button onClick={applyDateFilter} fullWidth>
              Apply Filter
            </Button>
            <Button onClick={clearFilters} variant="secondary" fullWidth>
              Clear All
            </Button>
          </div>
        </div>
      )}

      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3 md:gap-4">
        <StatCard 
          title="Total Products" 
          value={stats.total} 
          color="border-blue-500" 
          icon={Package} 
          filterType="all" 
        />
        <StatCard 
          title="Expiring Today" 
          value={stats.expiringToday} 
          color="border-red-500" 
          icon={AlertCircle} 
          filterType="today" 
          tooltip="Products expiring today"
        />
        <StatCard 
          title="Expiring Tomorrow" 
          value={stats.expiringTomorrow} 
          color="border-orange-500" 
          icon={Clock} 
          filterType="tomorrow" 
        />
        <StatCard 
          title="This Week" 
          value={stats.expiringThisWeek} 
          color="border-yellow-500" 
          icon={Calendar} 
          filterType="thisWeek" 
        />
        <StatCard 
          title="Next 2 Weeks" 
          value={stats.expiringNextTwoWeeks} 
          color="border-green-500" 
          icon={TrendingUp} 
          filterType="nextTwoWeeks" 
        />
        <StatCard 
          title="Expired" 
          value={stats.expired} 
          color="border-gray-500" 
          icon={X} 
          filterType="expired" 
          tooltip="Products past expiry date"
        />
      </div>

      <ExpiryReviewList />

      <AddExpiryProductModal
        isOpen={showAddModal}
        onClose={() => setShowAddModal(false)}
        onProductAdded={() => setShowAddModal(false)}
      />

      <ReportGenerator
        isOpen={showReportModal}
        onClose={() => setShowReportModal(false)}
      />
    </div>
  );
};

export default ExpiryProductsScreen;
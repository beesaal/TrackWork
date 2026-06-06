import React, { useState, useEffect } from 'react';
import { collection, query, where, getDocs } from 'firebase/firestore';
import { db } from '@/services/firebase/config';
import { useAuth } from '@/core/auth/AuthContext';
import { getCompanyUsersRef } from '@/shared/utils/firestorePaths';
import { UserCheck, Search } from 'lucide-react';  // Already correct

const EmployeeSelector = ({ selected, onChange, multiple = false, placeholder = "Select employees..." }) => {
  const { companyName } = useAuth();
  const [employees, setEmployees] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (companyName) fetchEmployees();
  }, [companyName]);

  const fetchEmployees = async () => {
    const usersRef = getCompanyUsersRef(companyName);
    const q = query(usersRef, where('role', '==', 'employee'));
    const snapshot = await getDocs(q);
    setEmployees(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    setLoading(false);
  };

  const filtered = employees.filter(e => e.name?.toLowerCase().includes(search.toLowerCase()) || e.email?.toLowerCase().includes(search.toLowerCase()));

  const toggleSelect = (employee) => {
    if (multiple) {
      const isSelected = selected?.some(s => s.id === employee.id);
      onChange(isSelected ? selected.filter(s => s.id !== employee.id) : [...(selected || []), employee]);
    } else {
      onChange(selected?.id === employee.id ? null : employee);
    }
  };

  if (loading) return <div className="text-white/40 text-sm">Loading employees...</div>;

  return (<div><input type="text" placeholder={placeholder} value={search} onChange={(e) => setSearch(e.target.value)} className="w-full px-4 py-2 bg-white/10 border border-white/20 rounded-lg text-white placeholder-white/40 mb-2" />
    <div className="space-y-2 max-h-48 overflow-y-auto">{filtered.map(emp => (<button key={emp.id} onClick={() => toggleSelect(emp)} className={`w-full p-3 rounded-lg text-left flex items-center gap-3 ${(multiple ? selected?.some(s => s.id === emp.id) : selected?.id === emp.id) ? 'bg-blue-600/20 border border-blue-500' : 'bg-white/5 hover:bg-white/10'}`}>
      <div className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-500 to-purple-500 flex items-center justify-center text-white text-sm font-semibold">{emp.name?.[0] || emp.email?.[0]}</div>
      <div><p className="font-medium">{emp.name}</p><p className="text-xs text-white/40">{emp.email}</p></div>
      {(multiple ? selected?.some(s => s.id === emp.id) : selected?.id === emp.id) && <UserCheck className="w-4 h-4 text-blue-400 ml-auto" />}
    </button>))}</div>
  </div>);
};

export default EmployeeSelector;
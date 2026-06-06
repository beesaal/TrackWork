import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { collection, getDocs, updateDoc, deleteDoc, doc, query, where } from 'firebase/firestore';
import { db } from '@/services/firebase/config';
import { useAuth } from '@/core/auth/AuthContext';
import { getCompanyUsersRef } from '@/shared/utils/firestorePaths';
import { Search, UserPlus, Shield, Trash2, Mail, X, Eye, EyeOff } from 'lucide-react';
import toast from 'react-hot-toast';
import ConfirmationModal from '@/shared/components/common/ConfirmationModal';
import SearchBar from '@/shared/components/common/SearchBar';
import EmptyState from '@/shared/components/common/EmptyState';
import { logActivity } from '@/shared/utils/activityLogger';

const UserManagement = () => {
  const { user, companyName, createEmployee } = useAuth();
  const [users, setUsers] = useState([]);
  const [filteredUsers, setFilteredUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [selectedUser, setSelectedUser] = useState(null);
  const [newEmployee, setNewEmployee] = useState({ name: '', email: '', password: '', confirmPassword: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [creatingEmployee, setCreatingEmployee] = useState(false);

  useEffect(() => { 
    if (companyName) fetchUsers(); 
  }, [companyName]);

  const fetchUsers = async () => {
    if (!companyName) return;
    const usersRef = getCompanyUsersRef(companyName);
    const snapshot = await getDocs(usersRef);
    const usersList = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    setUsers(usersList);
    setFilteredUsers(usersList);
    setLoading(false);
  };

  const handleSearch = (query) => {
    if (!query) {
      setFilteredUsers(users);
    } else {
      setFilteredUsers(users.filter(u => 
        u.name?.toLowerCase().includes(query.toLowerCase()) || 
        u.email?.toLowerCase().includes(query.toLowerCase())
      ));
    }
  };

  const handleRoleChange = async (userId, newRole) => {
    const userRef = doc(db, getCompanyUsersRef(companyName).path, userId);
    const targetUser = users.find(u => u.id === userId);
    
    await updateDoc(userRef, { role: newRole });
    await logActivity(companyName, user.uid, user.displayName || user.email, `Changed role of ${targetUser?.name} to ${newRole}`, 'user', { targetUserId: userId, newRole });
    
    toast.success(`Role updated to ${newRole}`);
    fetchUsers();
  };

  const handleDeleteUser = async () => {
    if (!selectedUser) return;
    const userRef = doc(db, getCompanyUsersRef(companyName).path, selectedUser.id);
    await deleteDoc(userRef);
    await logActivity(companyName, user.uid, user.displayName || user.email, `Deleted user ${selectedUser.name}`, 'user', { deletedUserId: selectedUser.id });
    
    toast.success('User deleted');
    fetchUsers();
    setShowDeleteModal(false);
    setSelectedUser(null);
  };

  const handleCreateEmployee = async () => {
    if (!newEmployee.name.trim()) {
      toast.error("Name is required");
      return;
    }
    if (!newEmployee.email.trim()) {
      toast.error("Email is required");
      return;
    }
    if (newEmployee.password !== newEmployee.confirmPassword) {
      toast.error("Passwords don't match");
      return;
    }
    if (newEmployee.password.length < 6) {
      toast.error("Password must be at least 6 characters");
      return;
    }
    
    setCreatingEmployee(true);
    
    try {
      await createEmployee(newEmployee.email, newEmployee.password, newEmployee.name);
      setShowAddModal(false);
      setNewEmployee({ name: '', email: '', password: '', confirmPassword: '' });
      await fetchUsers();
      toast.success(`Employee ${newEmployee.name} created successfully!`);
    } catch (error) {
      console.error("Create employee error:", error);
      toast.error(error.message || "Failed to create employee");
    } finally {
      setCreatingEmployee(false);
    }
  };

  const getRoleBadge = (role) => 
    role === 'admin' ? 'bg-purple-500/20 text-purple-400' : 'bg-emerald-500/20 text-emerald-400';

  if (loading) {
    return (
      <div className="flex justify-center items-center h-96">
        <div className="w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold gradient-text">User Management</h1>
          <p className="text-white/60 mt-1">Manage team members</p>
        </div>
        <button 
          onClick={() => setShowAddModal(true)} 
          className="px-4 py-2 bg-blue-600 rounded-lg flex items-center gap-2 hover:bg-blue-700 transition-colors"
        >
          <UserPlus className="w-4 h-4" /> Add Employee
        </button>
      </div>

      <SearchBar onSearch={handleSearch} placeholder="Search users..." />

      {filteredUsers.length === 0 ? (
        <EmptyState title="No users found" />
      ) : (
        <div className="glass-effect rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="border-b border-white/10">
                <tr className="text-left text-white/60 text-sm">
                  <th className="p-4">User</th>
                  <th className="p-4">Role</th>
                  <th className="p-4">Status</th>
                  <th className="p-4">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10">
                {filteredUsers.map((u, idx) => (
                  <motion.tr 
                    key={u.id} 
                    initial={{ opacity: 0, y: 20 }} 
                    animate={{ opacity: 1, y: 0 }} 
                    transition={{ delay: idx * 0.05 }} 
                    className="hover:bg-white/5"
                  >
                    <td className="p-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-500 to-purple-500 flex items-center justify-center text-white font-semibold">
                          {u.name?.[0] || u.email?.[0]}
                        </div>
                        <div>
                          <p className="font-medium">{u.name}</p>
                          <p className="text-sm text-white/60">{u.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="p-4">
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${getRoleBadge(u.role)}`}>
                        {u.role}
                      </span>
                    </td>
                    <td className="p-4">
                      <span className="flex items-center gap-1 text-emerald-400 text-sm">
                        <div className="w-1.5 h-1.5 rounded-full bg-emerald-400" /> Active
                      </span>
                    </td>
                    <td className="p-4">
                      <div className="flex gap-2">
                        {u.role !== 'admin' && (
                          <button 
                            onClick={() => handleRoleChange(u.id, u.role === 'admin' ? 'employee' : 'admin')} 
                            className="p-2 hover:bg-white/10 rounded-lg" 
                            title="Toggle Role"
                          >
                            <Shield className="w-4 h-4" />
                          </button>
                        )}
                        {u.id !== user?.uid && (
                          <button 
                            onClick={() => { setSelectedUser(u); setShowDeleteModal(true); }} 
                            className="p-2 hover:bg-red-500/10 rounded-lg text-red-400" 
                            title="Delete User"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </motion.tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Add Employee Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4">
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }} 
            animate={{ opacity: 1, scale: 1 }} 
            className="glass-effect rounded-2xl p-6 w-full max-w-md"
          >
            <h3 className="text-xl font-semibold mb-4">Add Employee</h3>
            <div className="space-y-4">
              <input 
                type="text" 
                placeholder="Full Name" 
                value={newEmployee.name} 
                onChange={(e) => setNewEmployee({ ...newEmployee, name: e.target.value })} 
                className="w-full px-4 py-2 bg-white/10 border border-white/20 rounded-lg text-white placeholder-white/40 focus:outline-none focus:border-blue-500" 
              />
              <input 
                type="email" 
                placeholder="Email" 
                value={newEmployee.email} 
                onChange={(e) => setNewEmployee({ ...newEmployee, email: e.target.value })} 
                className="w-full px-4 py-2 bg-white/10 border border-white/20 rounded-lg text-white placeholder-white/40 focus:outline-none focus:border-blue-500" 
              />
              <div className="relative">
                <input 
                  type={showPassword ? 'text' : 'password'} 
                  placeholder="Password" 
                  value={newEmployee.password} 
                  onChange={(e) => setNewEmployee({ ...newEmployee, password: e.target.value })} 
                  className="w-full px-4 py-2 pr-10 bg-white/10 border border-white/20 rounded-lg text-white placeholder-white/40 focus:outline-none focus:border-blue-500" 
                />
                <button 
                  type="button"
                  onClick={() => setShowPassword(!showPassword)} 
                  className="absolute right-3 top-1/2 -translate-y-1/2"
                >
                  {showPassword ? <EyeOff className="w-4 h-4 text-white/40" /> : <Eye className="w-4 h-4 text-white/40" />}
                </button>
              </div>
              <input 
                type="password" 
                placeholder="Confirm Password" 
                value={newEmployee.confirmPassword} 
                onChange={(e) => setNewEmployee({ ...newEmployee, confirmPassword: e.target.value })} 
                className="w-full px-4 py-2 bg-white/10 border border-white/20 rounded-lg text-white placeholder-white/40 focus:outline-none focus:border-blue-500" 
              />
              <div className="flex gap-3 pt-4">
                <button 
                  onClick={() => setShowAddModal(false)} 
                  className="flex-1 px-4 py-2 bg-white/10 hover:bg-white/20 rounded-lg transition-colors"
                >
                  Cancel
                </button>
                <button 
                  onClick={handleCreateEmployee}
                  disabled={creatingEmployee}
                  className="flex-1 px-4 py-2 bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors disabled:opacity-50"
                >
                  {creatingEmployee ? 'Creating...' : 'Create'}
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      )}

      <ConfirmationModal 
        isOpen={showDeleteModal} 
        onClose={() => setShowDeleteModal(false)} 
        onConfirm={handleDeleteUser} 
        title="Delete User" 
        message={`Are you sure you want to delete ${selectedUser?.name}? This action cannot be undone.`} 
        type="danger" 
      />
    </div>
  );
};

export default UserManagement;
import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { collection, query, orderBy, addDoc, deleteDoc, doc, getDocs } from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL, deleteObject } from 'firebase/storage';
import { db, storage } from '@/services/firebase/config';  // This is correct
import { useAuth } from '@/core/auth/AuthContext';
import { getCompanyLibraryRef } from '@/shared/utils/firestorePaths';
import { FileText, Image, Upload, Download, Trash2, Plus, X, User, Clock } from 'lucide-react';
import toast from 'react-hot-toast';
import ConfirmationModal from '@/shared/components/common/ConfirmationModal';
import SearchBar from '@/shared/components/common/SearchBar';
import LoadingSpinner from '@/shared/components/ui/LoadingSpinner';

const LibraryScreen = () => {
  const { user, companyName } = useAuth();
  const [documents, setDocuments] = useState([]);
  const [filteredDocs, setFilteredDocs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  const [fileName, setFileName] = useState('');

  useEffect(() => {
    if (companyName) {
      fetchDocuments();
    }
  }, [companyName]);

  const fetchDocuments = async () => {
    if (!companyName) {
      setLoading(false);
      return;
    }
    
    try {
      const libraryRef = getCompanyLibraryRef(companyName);
      const q = query(libraryRef, orderBy('uploadedAt', 'desc'));
      const snapshot = await getDocs(q);
      const docsData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setDocuments(docsData);
      setFilteredDocs(docsData);
    } catch (error) {
      console.error('Error fetching documents:', error);
      toast.error('Failed to load documents');
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = (queryText) => {
    if (!queryText) {
      setFilteredDocs(documents);
    } else {
      const filtered = documents.filter(doc => 
        doc.name?.toLowerCase().includes(queryText.toLowerCase())
      );
      setFilteredDocs(filtered);
    }
  };

  const handleUpload = async () => {
    if (!selectedFile) {
      toast.error('Please select a file');
      return;
    }
    
    setUploading(true);
    try {
      const finalName = fileName || selectedFile.name;
      const fileRef = ref(storage, `companies/${companyName}/library/${Date.now()}_${selectedFile.name}`);
      await uploadBytes(fileRef, selectedFile);
      const url = await getDownloadURL(fileRef);
      
      const libraryRef = getCompanyLibraryRef(companyName);
      await addDoc(libraryRef, {
        name: finalName,
        size: selectedFile.size,
        type: selectedFile.type,
        url: url,
        uploadedBy: user?.displayName || user?.email?.split('@')[0] || 'Unknown',
        uploadedAt: new Date().toISOString()
      });
      
      toast.success('File uploaded successfully');
      setShowUploadModal(false);
      setSelectedFile(null);
      setFileName('');
      fetchDocuments();
    } catch (error) {
      console.error('Upload error:', error);
      toast.error('Failed to upload file');
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    
    try {
      const fileRef = ref(storage, deleteTarget.url);
      await deleteObject(fileRef);
      
      const docRef = doc(db, getCompanyLibraryRef(companyName).path, deleteTarget.id);
      await deleteDoc(docRef);
      
      toast.success('File deleted successfully');
      setDeleteTarget(null);
      fetchDocuments();
    } catch (error) {
      console.error('Delete error:', error);
      toast.error('Failed to delete file');
    }
  };

  const getFileIcon = (fileType) => {
    return fileType?.startsWith('image/') 
      ? <Image className="w-8 h-8 text-emerald-400" /> 
      : <FileText className="w-8 h-8 text-blue-400" />;
  };

  const formatFileSize = (bytes) => {
    if (!bytes) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-96">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold gradient-text">Library</h1>
          <p className="text-white/60 mt-1">Manage company documents</p>
        </div>
        <button 
          onClick={() => setShowUploadModal(true)} 
          className="px-4 py-2 bg-blue-600 hover:bg-blue-700 rounded-lg flex items-center gap-2 transition-colors"
        >
          <Plus className="w-4 h-4" />
          Upload
        </button>
      </div>

      {/* Search */}
      <SearchBar onSearch={handleSearch} placeholder="Search documents..." />

      {/* Documents Grid */}
      {filteredDocs.length === 0 ? (
        <div className="text-center py-12 glass-effect rounded-xl">
          <FileText className="w-12 h-12 text-white/20 mx-auto mb-3" />
          <p className="text-white/60">No documents found</p>
          <p className="text-sm text-white/40 mt-1">Click Upload to add files</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredDocs.map((doc, idx) => (
            <motion.div
              key={doc.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.05 }}
              className="glass-effect rounded-xl p-4 hover:bg-white/5 transition-colors"
            >
              <div className="flex gap-4">
                <div className="p-3 rounded-xl bg-white/5">
                  {getFileIcon(doc.type)}
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="font-semibold truncate">{doc.name}</h3>
                  <div className="flex items-center gap-3 mt-1 text-xs text-white/40">
                    <span>{formatFileSize(doc.size)}</span>
                  </div>
                  <div className="flex items-center gap-2 mt-2 text-xs text-white/40">
                    <User className="w-3 h-3" />
                    <span>{doc.uploadedBy}</span>
                    <Clock className="w-3 h-3 ml-2" />
                    <span>{new Date(doc.uploadedAt).toLocaleDateString()}</span>
                  </div>
                </div>
                <div className="flex gap-1">
                  <a 
                    href={doc.url} 
                    target="_blank" 
                    rel="noopener noreferrer" 
                    className="p-2 hover:bg-white/10 rounded-lg transition-colors"
                    title="Download"
                  >
                    <Download className="w-4 h-4 text-white/60" />
                  </a>
                  <button 
                    onClick={() => setDeleteTarget(doc)} 
                    className="p-2 hover:bg-red-500/10 rounded-lg transition-colors"
                    title="Delete"
                  >
                    <Trash2 className="w-4 h-4 text-red-400" />
                  </button>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      )}

      {/* Upload Modal */}
      {showUploadModal && (
        <>
          <div className="fixed inset-0 bg-black/80 z-50" onClick={() => setShowUploadModal(false)} />
          <div className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-50 w-full max-w-md">
            <div className="glass-effect rounded-2xl p-6">
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-xl font-semibold">Upload Document</h3>
                <button onClick={() => setShowUploadModal(false)} className="text-white/60 hover:text-white">
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="space-y-4">
                <input
                  type="text"
                  placeholder="File name (optional)"
                  value={fileName}
                  onChange={(e) => setFileName(e.target.value)}
                  className="w-full px-4 py-2 bg-white/10 border border-white/20 rounded-lg text-white placeholder-white/40"
                />
                <input
                  type="file"
                  onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
                  className="w-full px-4 py-2 bg-white/10 border border-white/20 rounded-lg text-white file:mr-4 file:py-2 file:px-4 file:rounded-lg file:bg-blue-600 file:text-white file:border-0 cursor-pointer"
                />
                <div className="flex gap-3 pt-4">
                  <button
                    onClick={() => setShowUploadModal(false)}
                    className="flex-1 px-4 py-2 bg-white/10 hover:bg-white/20 rounded-lg transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleUpload}
                    disabled={uploading || !selectedFile}
                    className="flex-1 px-4 py-2 bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors disabled:opacity-50"
                  >
                    {uploading ? 'Uploading...' : 'Upload'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </>
      )}

      {/* Delete Confirmation */}
      <ConfirmationModal
        isOpen={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete File"
        message={`Are you sure you want to delete "${deleteTarget?.name}"? This action cannot be undone.`}
        confirmText="Delete"
        type="danger"
      />
    </div>
  );
};

export default LibraryScreen;
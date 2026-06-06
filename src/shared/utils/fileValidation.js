export const validateFileSize = (file, maxSizeMB = 50) => {
  const maxBytes = maxSizeMB * 1024 * 1024;
  if (file.size > maxBytes) return { valid: false, error: `File size exceeds ${maxSizeMB}MB limit` };
  return { valid: true };
};

export const validateFileType = (file, allowedTypes = ['image/jpeg', 'image/png', 'image/gif', 'application/pdf']) => {
  if (!allowedTypes.includes(file.type)) return { valid: false, error: `File type not allowed` };
  return { valid: true };
};
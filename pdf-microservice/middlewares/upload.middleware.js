import multer from 'multer';

// Use MemoryStorage to prevent saving files to disk (Stateless Processing)
const storage = multer.memoryStorage();

// Multer instance for PDF files
export const uploadPdf = multer({
  storage,
  limits: {
    fileSize: 50 * 1024 * 1024, // 50MB per file limit
  },
  fileFilter: (req, file, cb) => {
    if (file.mimetype === 'application/pdf') {
      cb(null, true);
    } else {
      cb(new Error('INVALID_FILE_TYPE_PDF'));
    }
  }
});

// Multer instance for Image files (JPG, PNG)
export const uploadImage = multer({
  storage,
  limits: {
    fileSize: 20 * 1024 * 1024, // 20MB per file limit
  },
  fileFilter: (req, file, cb) => {
    if (['image/jpeg', 'image/png', 'image/jpg'].includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('INVALID_FILE_TYPE_IMAGE'));
    }
  }
});

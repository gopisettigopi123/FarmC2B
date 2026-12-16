const multer = require('multer');
const path = require('path');
const fs = require('fs');

// Ensure uploads directory exists
const uploadsDir = path.join(__dirname, '../uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadsDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(null, uniqueSuffix + path.extname(file.originalname));
  },
});

const fileFilter = (req, file, cb) => {
  const allowedTypes = {
    '.jpg': ['image/jpeg', 'image/jpg', 'image/pjpeg'],
    '.jpeg': ['image/jpeg', 'image/jpg', 'image/pjpeg'],
    '.png': ['image/png', 'image/x-png'],
    '.webp': ['image/webp'],
    '.avif': ['image/avif'],
    '.gif': ['image/gif'],
    '.mp3': ['audio/mpeg', 'audio/mp3', 'audio/x-mpeg'],
    '.wav': ['audio/wav', 'audio/x-wav', 'audio/wave', 'audio/vnd.wave'],
    '.m4a': ['audio/mp4', 'audio/x-m4a', 'audio/m4a'],
    '.ogg': ['audio/ogg', 'audio/vorbis'],
    '.webm': ['audio/webm'],
  };
  const extension = path.extname(file.originalname).toLowerCase();
  const allowedMimeTypes = allowedTypes[extension];
  if (allowedMimeTypes && allowedMimeTypes.includes(file.mimetype.toLowerCase())) {
    return cb(null, true);
  }

  const error = new Error(
    'Unsupported file type. Use JPG, PNG, WEBP, AVIF, or GIF images, or a supported audio format.'
  );
  error.statusCode = 400;
  cb(error);
};

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5 MB per file
});

module.exports = upload;

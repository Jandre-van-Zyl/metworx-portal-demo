import multer from "multer";
import path from "path";
import { fileURLToPath } from "url";
import fs from "fs";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Ensure upload directories exist
const ensureUploadDir = (subdir = "") => {
  const uploadDir = path.join(
    process.env.UPLOAD_DIR || "public/uploads",
    subdir
  );
  if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true });
  }
  return uploadDir;
};

// Storage strategies
const storageStrategies = {
  general: multer.diskStorage({
    destination: (req, file, cb) => {
      const uploadDir = ensureUploadDir();
      cb(null, uploadDir);
    },
    filename: (req, file, cb) => {
      const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
      const ext = path.extname(file.originalname);
      cb(null, "file-" + uniqueSuffix + ext);
    },
  }),

  toolkit: multer.diskStorage({
    destination: (req, file, cb) => {
      const moduleId = req.params.id || "general";
      const uploadDir = ensureUploadDir(`toolkit/${moduleId}`);
      cb(null, uploadDir);
    },
    filename: (req, file, cb) => {
      const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
      const ext = path.extname(file.originalname);
      // Sanitize filename
      const sanitizedName = file.originalname
        .replace(ext, "")
        .replace(/[^a-zA-Z0-9-_]/g, "_")
        .substring(0, 100);
      cb(null, `toolkit-${sanitizedName}-${uniqueSuffix}${ext}`);
    },
  }),

  focus: multer.diskStorage({
    destination: (req, file, cb) => {
      const intervieweeId = req.params.id || "general";
      const uploadDir = ensureUploadDir(`focus/${intervieweeId}`);
      cb(null, uploadDir);
    },
    filename: (req, file, cb) => {
      const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
      const ext = path.extname(file.originalname).toLowerCase();

      // Ensure consistent file extensions
      const finalExt = ext === ".jpeg" ? ".jpg" : ext;

      cb(null, `photo-${uniqueSuffix}${finalExt}`);
    },
  }),
};

// File filters
const fileFilters = {
  general: (req, file, cb) => {
    const allowedMimes = [
      "image/jpeg",
      "image/jpg",
      "image/png",
      "image/gif",
      "application/pdf",
      "application/msword",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      "application/vnd.ms-excel",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "text/plain",
    ];

    if (allowedMimes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(
        new Error(
          `Invalid file type: ${file.mimetype}. Allowed types: images, PDF, Word, Excel, text.`
        ),
        false
      );
    }
  },

  toolkit: (req, file, cb) => {
    const allowedMimes = [
      "application/pdf",
      "application/msword",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      "application/vnd.ms-excel",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "application/vnd.ms-powerpoint",
      "application/vnd.openxmlformats-officedocument.presentationml.presentation",
      "text/plain",
      "text/csv",
      "image/jpeg",
      "image/jpg",
      "image/png",
    ];

    if (allowedMimes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(
        new Error(
          `Invalid toolkit file type: ${file.mimetype}. Allowed: documents, spreadsheets, presentations, images.`
        ),
        false
      );
    }
  },

  focus: (req, file, cb) => {
    const allowedMimes = [
      "image/jpeg",
      "image/jpg",
      "image/png",
      "image/webp", // Added webp support for modern images
    ];

    // Enhanced image validation
    if (!allowedMimes.includes(file.mimetype)) {
      return cb(
        new Error(
          `Invalid image type: ${file.mimetype}. Only JPEG, JPG, PNG, and WEBP images are allowed for photos.`
        ),
        false
      );
    }

    // Additional security check - validate file signature if needed
    // This is a basic check; in production you might want more robust validation
    const validExtensions = [".jpg", ".jpeg", ".png", ".webp"];
    const fileExtension = path.extname(file.originalname).toLowerCase();

    if (!validExtensions.includes(fileExtension)) {
      return cb(
        new Error(
          `Invalid file extension: ${fileExtension}. Only .jpg, .jpeg, .png, and .webp are allowed.`
        ),
        false
      );
    }

    cb(null, true);
  },
};

// Enhanced error handling for multer
const handleMulterError = (error, req, res, next) => {
  if (error instanceof multer.MulterError) {
    if (error.code === "LIMIT_FILE_SIZE") {
      return res.status(400).json({
        error: "FILE_TOO_LARGE",
        message: "File size exceeds the allowed limit.",
      });
    }
    if (error.code === "LIMIT_UNEXPECTED_FILE") {
      return res.status(400).json({
        error: "UNEXPECTED_FILE_FIELD",
        message: "Unexpected file field.",
      });
    }
  }

  if (
    error.message.includes("Invalid image type") ||
    error.message.includes("Invalid file extension")
  ) {
    return res.status(400).json({
      error: "INVALID_FILE_TYPE",
      message: error.message,
    });
  }

  next(error);
};

// Create upload instances
const createUpload = (
  strategy = "general",
  fileSizeLimit = 10 * 1024 * 1024
) => {
  return multer({
    storage: storageStrategies[strategy],
    fileFilter: fileFilters[strategy],
    limits: {
      fileSize: fileSizeLimit,
    },
  });
};

// Export upload instances with enhanced focus photo settings
const upload = createUpload("general");
const uploadToolkit = createUpload("toolkit", 25 * 1024 * 1024); // 25MB for toolkit files
const uploadFocus = createUpload("focus", 5 * 1024 * 1024); // 5MB for photos (as per Day 7 requirements)

export default upload;
export { uploadToolkit, uploadFocus, handleMulterError };

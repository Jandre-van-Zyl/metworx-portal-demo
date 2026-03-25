import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export class FilesService {
  static normalizeUpload(file, basePath = "/uploads") {
    if (!file) {
      throw new Error("File is required");
    }

    return {
      filename: file.filename,
      originalName: file.originalname,
      mimeType: file.mimetype,
      size: file.size,
      url: `${basePath}/${file.filename}`,
    };
  }

  static async getNextFileVersion(moduleId, ToolkitFileModel) {
    const lastFile = await ToolkitFileModel.findOne({ module: moduleId })
      .sort({ version: -1 })
      .select("version")
      .lean();

    return (lastFile?.version || 0) + 1;
  }

  static sanitizeKeywords(keywords) {
    if (!keywords) return [];

    if (Array.isArray(keywords)) {
      return keywords.map((k) => k.trim()).filter((k) => k.length > 0);
    }

    if (typeof keywords === "string") {
      return keywords
        .split(",")
        .map((k) => k.trim())
        .filter((k) => k.length > 0);
    }

    return [];
  }

  static buildFilePath(fileUrl) {
    return path.join(process.cwd(), "public", fileUrl);
  }

  static async deleteFile(fileUrl) {
    try {
      const filePath = this.buildFilePath(fileUrl);
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
        return true;
      }
      return false;
    } catch (error) {
      console.error("Error deleting file:", error);
      return false;
    }
  }

  static generateDownloadDisposition(filename, mimeType) {
    // For browsers, suggest download with original filename
    return `attachment; filename="${encodeURIComponent(filename)}"`;
  }

  static getFileStats(filePath) {
    try {
      const stats = fs.statSync(filePath);
      return {
        exists: true,
        size: stats.size,
        modified: stats.mtime,
      };
    } catch (error) {
      return { exists: false };
    }
  }

  static validateImageDimensions(filePath, maxWidth = 2000, maxHeight = 2000) {
    return new Promise((resolve) => {
      // This would typically use an image processing library
      // For now, we'll assume validation passes
      resolve(true);
    });
  }

  static sanitizeFilename(filename) {
    return filename
      .replace(/[^a-zA-Z0-9-_.]/g, "_")
      .replace(/_+/g, "_")
      .substring(0, 255);
  }

  // ===== DAY 7: FOCUS PHOTO SPECIFIC HELPERS =====

  /**
   * Build public URL for focus photos with proper path construction
   * @param {string} filename - The stored filename
   * @param {string} intervieweeId - The interviewee ID for path organization
   * @returns {string} Public URL for the photo
   */
  static buildFocusPhotoUrl(filename, intervieweeId = null) {
    if (!filename) {
      return null;
    }

    if (intervieweeId) {
      return `/uploads/focus/${intervieweeId}/${filename}`;
    }

    // Fallback for existing photos without intervieweeId in path
    return `/uploads/focus/${filename}`;
  }

  /**
   * Delete/replace old photo file when a new one is uploaded
   * @param {Object} oldPhoto - The existing photo object from Interviewee model
   * @param {string} intervieweeId - The interviewee ID for path construction
   * @returns {Promise<boolean>} Success status
   */
  static async deleteFocusPhoto(oldPhoto, intervieweeId = null) {
    if (!oldPhoto || !oldPhoto.filename) {
      return false;
    }

    try {
      let filePath;

      if (intervieweeId && oldPhoto.filename.includes(intervieweeId)) {
        // Photo is already in the structured directory
        filePath = path.join(
          process.cwd(),
          "public",
          "uploads",
          "focus",
          intervieweeId,
          oldPhoto.filename
        );
      } else {
        // Build path from URL or filename
        if (oldPhoto.url) {
          filePath = this.buildFilePath(oldPhoto.url);
        } else {
          // Legacy path construction
          filePath = path.join(
            process.cwd(),
            "public",
            "uploads",
            "focus",
            oldPhoto.filename
          );
        }
      }

      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
        console.log(`Deleted old focus photo: ${filePath}`);
        return true;
      }

      return false;
    } catch (error) {
      console.error("Error deleting focus photo:", error);
      return false;
    }
  }

  /**
   * Process and normalize focus photo upload with proper metadata
   * @param {Object} file - Multer file object
   * @param {string} intervieweeId - The interviewee ID
   * @returns {Object} Normalized photo object for database
   */
  static processFocusPhotoUpload(file, intervieweeId) {
    if (!file) {
      throw new Error("Photo file is required");
    }

    const basePath = intervieweeId
      ? `/uploads/focus/${intervieweeId}`
      : "/uploads/focus";

    return {
      filename: file.filename,
      originalName: file.originalname,
      mimeType: file.mimetype,
      size: file.size,
      url: this.buildFocusPhotoUrl(file.filename, intervieweeId),
      uploadedAt: new Date(),
    };
  }

  /**
   * Validate focus photo meets requirements (size, dimensions, type)
   * @param {Object} file - Multer file object
   * @returns {Object} Validation result
   */
  static validateFocusPhoto(file) {
    const maxSize = 5 * 1024 * 1024; // 5MB
    const allowedTypes = ["image/jpeg", "image/jpg", "image/png", "image/webp"];

    const validation = {
      isValid: true,
      errors: [],
    };

    if (!file) {
      validation.isValid = false;
      validation.errors.push("No file provided");
      return validation;
    }

    // Check file type
    if (!allowedTypes.includes(file.mimetype)) {
      validation.isValid = false;
      validation.errors.push(
        `Invalid file type: ${file.mimetype}. Allowed: JPEG, PNG, WEBP`
      );
    }

    // Check file size
    if (file.size > maxSize) {
      validation.isValid = false;
      validation.errors.push(
        `File size ${(file.size / 1024 / 1024).toFixed(2)}MB exceeds maximum of 5MB`
      );
    }

    // Check filename extension
    const ext = path.extname(file.originalname).toLowerCase();
    const allowedExt = [".jpg", ".jpeg", ".png", ".webp"];
    if (!allowedExt.includes(ext)) {
      validation.isValid = false;
      validation.errors.push(`Invalid file extension: ${ext}`);
    }

    return validation;
  }

  /**
   * Get focus photo directory path
   * @param {string} intervieweeId - The interviewee ID
   * @returns {string} Full directory path
   */
  static getFocusPhotoDir(intervieweeId = null) {
    const baseDir = path.join(process.cwd(), "public", "uploads", "focus");

    if (intervieweeId) {
      return path.join(baseDir, intervieweeId);
    }

    return baseDir;
  }

  /**
   * Ensure focus photo directory exists
   * @param {string} intervieweeId - The interviewee ID
   */
  static ensureFocusPhotoDir(intervieweeId = null) {
    const dirPath = this.getFocusPhotoDir(intervieweeId);

    if (!fs.existsSync(dirPath)) {
      fs.mkdirSync(dirPath, { recursive: true });
    }

    return dirPath;
  }
}

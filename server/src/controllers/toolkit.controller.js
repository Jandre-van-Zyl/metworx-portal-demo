import path from "path";
import fs from "fs";
import ToolkitModule from "../models/ToolkitModule.js";
import ToolkitFile from "../models/ToolkitFile.js";
import {
  getPaginationParams,
  createPaginationResponse,
  BadRequestError,
  NotFoundError,
  ForbiddenError,
  ConflictError,
} from "../utils/http.js";
import { FilesService } from "../services/files.service.js";

export const getToolkitModules = async (req, res, next) => {
  try {
    const { page, limit, skip } = getPaginationParams(req.query);
    const { search, type, site, category } = req.query;

    // Build filter with site scoping
    const filter = {};

    // Site scoping for non-admins
    if (req.user.role !== "admin") {
      filter.site = { $in: req.user.sites || [] };
    } else if (site) {
      filter.site = site;
    }

    if (type) filter.type = type;
    if (category) filter.category = category;

    // Search across multiple fields
    if (search) {
      const searchRegex = new RegExp(
        search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
        "i"
      );
      filter.$or = [
        { code: searchRegex },
        { name: searchRegex },
        { description: searchRegex },
        { keywords: { $in: [searchRegex] } },
      ];
    }

    const modules = await ToolkitModule.find(filter)
      .populate("site", "name")
      .populate("category", "name")
      .sort({ modifiedAt: -1 })
      .skip(skip)
      .limit(limit);

    const total = await ToolkitModule.countDocuments(filter);

    res.json(createPaginationResponse(modules, total, page, limit));
  } catch (error) {
    next(error);
  }
};

export const getToolkitModule = async (req, res, next) => {
  try {
    const module = await ToolkitModule.findById(req.params.id)
      .populate("site", "name")
      .populate("category", "name");

    if (!module) {
      throw new NotFoundError("Toolkit module not found");
    }

    // Check site access for non-admins
    if (
      req.user.role !== "admin" &&
      !req.user.sites.includes(module.site._id.toString())
    ) {
      throw new ForbiddenError("Access denied to this module");
    }

    // Get files for this module (newest first)
    const files = await ToolkitFile.find({ module: req.params.id })
      .populate("uploadedBy", "name email")
      .sort({ version: -1 });

    const response = module.toObject();
    response.files = files;

    res.json(response);
  } catch (error) {
    next(error);
  }
};

export const createToolkitModule = async (req, res, next) => {
  try {
    const {
      code,
      name,
      description,
      category,
      type = "Active",
      keywords,
      site,
    } = req.body;

    // Check site access for non-admins
    if (req.user.role !== "admin" && !req.user.sites.includes(site)) {
      throw new ForbiddenError("Access denied to create module for this site");
    }

    const sanitizedKeywords = FilesService.sanitizeKeywords(keywords);

    const module = new ToolkitModule({
      code,
      name,
      description,
      category,
      type,
      keywords: sanitizedKeywords,
      site,
      modifiedAt: new Date(),
      modifiedBy: req.user._id,
    });

    await module.save();

    await module.populate("site", "name");
    await module.populate("category", "name");
    await module.populate("modifiedBy", "name email");

    res.status(201).json(module);
  } catch (error) {
    if (error.code === 11000) {
      next(new ConflictError("Module code already exists for this site"));
    } else {
      next(error);
    }
  }
};

export const updateToolkitModule = async (req, res, next) => {
  try {
    const module = await ToolkitModule.findById(req.params.id);

    if (!module) {
      throw new NotFoundError("Toolkit module not found");
    }

    // Check site access for non-admins
    if (
      req.user.role !== "admin" &&
      !req.user.sites.includes(module.site.toString())
    ) {
      throw new ForbiddenError("Access denied to this module");
    }

    const updateData = {
      ...req.body,
      modifiedAt: new Date(),
      modifiedBy: req.user._id,
    };

    // Sanitize keywords if provided
    if (updateData.keywords) {
      updateData.keywords = FilesService.sanitizeKeywords(updateData.keywords);
    }

    const updatedModule = await ToolkitModule.findByIdAndUpdate(
      req.params.id,
      updateData,
      { new: true, runValidators: true }
    )
      .populate("site", "name")
      .populate("category", "name")
      .populate("modifiedBy", "name email");

    res.json(updatedModule);
  } catch (error) {
    if (error.code === 11000) {
      next(new ConflictError("Module code already exists for this site"));
    } else {
      next(error);
    }
  }
};

export const deleteToolkitModule = async (req, res, next) => {
  try {
    const module = await ToolkitModule.findById(req.params.id);

    if (!module) {
      throw new NotFoundError("Toolkit module not found");
    }

    // Check site access for non-admins
    if (
      req.user.role !== "admin" &&
      !req.user.sites.includes(module.site.toString())
    ) {
      throw new ForbiddenError("Access denied to this module");
    }

    // Delete associated files first
    await ToolkitFile.deleteMany({ module: req.params.id });

    // Delete the module
    await ToolkitModule.findByIdAndDelete(req.params.id);

    res.json({ message: "Module deleted successfully" });
  } catch (error) {
    next(error);
  }
};

export const uploadFileToModule = async (req, res, next) => {
  try {
    const uploadedFiles = req.files || (req.file ? [req.file] : []);
    if (!uploadedFiles.length) {
      throw new BadRequestError("At least one file is required");
    }

    const module = await ToolkitModule.findById(req.params.id);

    if (!module) {
      throw new NotFoundError("Toolkit module not found");
    }

    // Check site access for non-admins
    if (
      req.user.role !== "admin" &&
      !req.user.sites.includes(module.site.toString())
    ) {
      throw new ForbiddenError("Access denied to this module");
    }

    // Save each uploaded file, incrementing version for each
    const saved = [];
    for (const rawFile of uploadedFiles) {
      const version = await FilesService.getNextFileVersion(
        req.params.id,
        ToolkitFile
      );
      const file = new ToolkitFile({
        module: req.params.id,
        version,
        attachment: FilesService.normalizeUpload(rawFile, "/uploads/toolkit"),
        uploadedBy: req.user._id,
        uploadedAt: new Date(),
      });
      await file.save();
      await file.populate("uploadedBy", "name email");
      saved.push(file);
    }

    // Update module's modifiedAt
    await ToolkitModule.findByIdAndUpdate(req.params.id, {
      modifiedAt: new Date(),
      modifiedBy: req.user._id,
    });

    res.status(201).json({ uploaded: saved, file: saved[0] });
  } catch (error) {
    next(error);
  }
};

export const deleteToolkitFile = async (req, res, next) => {
  try {
    const file = await ToolkitFile.findById(req.params.fileId).populate(
      "module"
    );

    if (!file) {
      throw new NotFoundError("File not found");
    }

    // Check site access for non-admins via the module
    if (
      req.user.role !== "admin" &&
      !req.user.sites.includes(file.module.site.toString())
    ) {
      throw new ForbiddenError("Access denied to this file");
    }

    await ToolkitFile.findByIdAndDelete(req.params.fileId);

    res.json({ message: "File deleted successfully" });
  } catch (error) {
    next(error);
  }
};

export const downloadToolkitFile = async (req, res, next) => {
  try {
    const file = await ToolkitFile.findById(req.params.fileId).populate(
      "module"
    );

    if (!file) {
      throw new NotFoundError("File not found");
    }

    // Check site access for non-admins via the module
    if (
      req.user.role !== "admin" &&
      !req.user.sites.includes(file.module.site.toString())
    ) {
      throw new ForbiddenError("Access denied to this file");
    }

    const filePath = path.join(process.cwd(), "public", file.attachment.url);

    // Set download headers
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="${file.attachment.originalName}"`
    );
    res.setHeader("Content-Type", file.attachment.mimeType);

    // Stream the file
    const stream = fs.createReadStream(filePath);
    stream.pipe(res);
  } catch (error) {
    next(error);
  }
};

export const getToolkitUploads = async (req, res, next) => {
  try {
    const { page, limit, skip } = getPaginationParams(req.query);
    const { site, category, uploadedBy } = req.query;

    const filter = {};

    // Site scoping via module population
    if (req.user.role !== "admin") {
      filter["module.site"] = { $in: req.user.sites || [] };
    } else if (site) {
      filter["module.site"] = site;
    }

    if (category) filter["module.category"] = category;
    if (uploadedBy) filter.uploadedBy = uploadedBy;

    const files = await ToolkitFile.find(filter)
      .populate({
        path: "module",
        populate: { path: "site", select: "name" },
      })
      .populate("uploadedBy", "name email")
      .sort({ uploadedAt: -1 })
      .skip(skip)
      .limit(limit);

    const total = await ToolkitFile.countDocuments(filter);

    res.json(createPaginationResponse(files, total, page, limit));
  } catch (error) {
    next(error);
  }
};

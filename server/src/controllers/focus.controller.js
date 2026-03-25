import Interviewee from "../models/Interviewee.js";
import AuditLog from "../models/AuditLog.js";
import {
  getPaginationParams,
  createPaginationResponse,
  BadRequestError,
  NotFoundError,
  ForbiddenError,
  ConflictError,
} from "../utils/http.js";
import { FilesService } from "../services/files.service.js";

export const listInterviewees = async (req, res, next) => {
  try {
    const { page, limit, skip } = getPaginationParams(req.query);
    const {
      q: search,
      siteId,
      birthdayMonth,
      sortBy = "interviewedDate",
      sortOrder = "desc",
    } = req.query;

    // Build filter with site scoping
    const filter = { active: true };

    // Site scoping for non-admins
    if (req.user.role !== "admin") {
      filter.site = { $in: req.user.sites || [] };
    } else if (siteId) {
      filter.site = siteId;
    }

    // Birthday month filter
    if (birthdayMonth) {
      const month = parseInt(birthdayMonth);
      if (month >= 1 && month <= 12) {
        filter.$expr = {
          $eq: [{ $month: "$employmentDate" }, month],
        };
      }
    }

    // Search across multiple fields (enhanced for new schema)
    if (search) {
      const searchRegex = new RegExp(
        search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
        "i"
      );
      filter.$or = [
        { preferredName: searchRegex },
        { firstName: searchRegex },
        { lastName: searchRegex },
        { jobDescription: searchRegex },
        { characteristics: searchRegex },
        { facts: searchRegex },
        { behaviors: searchRegex },
        { passions: searchRegex },
        { "education.institution": searchRegex },
        { "employmentHistory.employer": searchRegex },
      ];
    }

    // Sort configuration
    const sortConfig = {};
    sortConfig[sortBy] = sortOrder === "asc" ? 1 : -1;

    const interviewees = await Interviewee.find(filter)
      .populate("site", "name")
      .populate("interviewedBy", "name email")
      .populate("createdBy", "name email")
      .sort(sortConfig)
      .skip(skip)
      .limit(limit);

    const total = await Interviewee.countDocuments(filter);

    res.json(createPaginationResponse(interviewees, total, page, limit));
  } catch (error) {
    next(error);
  }
};

export const getInterviewee = async (req, res, next) => {
  try {
    const interviewee = await Interviewee.findById(req.params.id)
      .populate("site", "name")
      .populate("interviewedBy", "name email")
      .populate("createdBy", "name email");

    if (!interviewee) {
      throw new NotFoundError("Interviewee not found");
    }

    // Check site access for non-admins
    if (
      req.user.role !== "admin" &&
      !req.user.sites.includes(interviewee.site._id.toString())
    ) {
      throw new ForbiddenError("Access denied to this interviewee");
    }

    res.json(interviewee);
  } catch (error) {
    next(error);
  }
};

export const createInterviewee = async (req, res, next) => {
  try {
    const {
      preferredName,
      firstName,
      lastName,
      initials,
      language,
      jobDescription,
      employmentDate,
      email,
      mobile,
      familyMembers,
      education,
      physicalCharacteristics,
      characteristics,
      facts,
      behaviors,
      passions,
      employmentHistory,
      interviewedDate,
      site,
    } = req.body;

    // Check site access for non-admins
    if (req.user.role !== "admin" && !req.user.sites.includes(site)) {
      throw new ForbiddenError(
        "Access denied to create interviewee for this site"
      );
    }

    // Validate required fields
    if (
      !preferredName ||
      !firstName ||
      !lastName ||
      !jobDescription ||
      !interviewedDate ||
      !site
    ) {
      throw new BadRequestError(
        "Required fields missing: preferredName, firstName, lastName, jobDescription, interviewedDate, site"
      );
    }

    const interviewee = new Interviewee({
      preferredName,
      firstName,
      lastName,
      initials: initials || `${firstName[0]}${lastName[0]}`.toUpperCase(),
      language: language || "English",
      jobDescription,
      employmentDate: employmentDate ? new Date(employmentDate) : null,
      email,
      mobile,
      familyMembers: familyMembers || [],
      education: education || [],
      physicalCharacteristics: physicalCharacteristics || {},
      characteristics,
      facts: Array.isArray(facts) ? facts : facts ? [facts] : [],
      behaviors: Array.isArray(behaviors)
        ? behaviors
        : behaviors
          ? [behaviors]
          : [],
      passions: Array.isArray(passions) ? passions : passions ? [passions] : [],
      employmentHistory: employmentHistory || [],
      interviewedDate: new Date(interviewedDate),
      interviewedBy: req.user._id,
      site,
      createdBy: req.user._id,
    });

    await interviewee.save();

    // Audit log
    await AuditLog.create({
      entity: "Interviewee",
      entityId: interviewee._id,
      action: "CREATE",
      user: req.user._id,
      changes: {
        preferredName: interviewee.preferredName,
        firstName: interviewee.firstName,
        lastName: interviewee.lastName,
        site: interviewee.site,
      },
      timestamp: new Date(),
    });

    await interviewee.populate("site", "name");
    await interviewee.populate("interviewedBy", "name email");
    await interviewee.populate("createdBy", "name email");

    res.status(201).json(interviewee);
  } catch (error) {
    next(error);
  }
};

export const updateInterviewee = async (req, res, next) => {
  try {
    const interviewee = await Interviewee.findById(req.params.id);

    if (!interviewee) {
      throw new NotFoundError("Interviewee not found");
    }

    // Check site access for non-admins
    if (
      req.user.role !== "admin" &&
      !req.user.sites.includes(interviewee.site.toString())
    ) {
      throw new ForbiddenError("Access denied to this interviewee");
    }

    // Track changes for audit
    const oldData = {
      preferredName: interviewee.preferredName,
      firstName: interviewee.firstName,
      lastName: interviewee.lastName,
      jobDescription: interviewee.jobDescription,
    };

    const updatedInterviewee = await Interviewee.findByIdAndUpdate(
      req.params.id,
      { ...req.body, updatedAt: new Date() },
      { new: true, runValidators: true }
    )
      .populate("site", "name")
      .populate("interviewedBy", "name email")
      .populate("createdBy", "name email");

    // Audit log
    await AuditLog.create({
      entity: "Interviewee",
      entityId: interviewee._id,
      action: "UPDATE",
      user: req.user._id,
      changes: {
        from: oldData,
        to: {
          preferredName: updatedInterviewee.preferredName,
          firstName: updatedInterviewee.firstName,
          lastName: updatedInterviewee.lastName,
          jobDescription: updatedInterviewee.jobDescription,
        },
      },
      timestamp: new Date(),
    });

    res.json(updatedInterviewee);
  } catch (error) {
    next(error);
  }
};

export const deleteInterviewee = async (req, res, next) => {
  try {
    const interviewee = await Interviewee.findById(req.params.id);

    if (!interviewee) {
      throw new NotFoundError("Interviewee not found");
    }

    // Check site access for non-admins
    if (
      req.user.role !== "admin" &&
      !req.user.sites.includes(interviewee.site.toString())
    ) {
      throw new ForbiddenError("Access denied to this interviewee");
    }

    // Soft delete
    await Interviewee.findByIdAndUpdate(req.params.id, { active: false });

    // Audit log
    await AuditLog.create({
      entity: "Interviewee",
      entityId: interviewee._id,
      action: "DELETE",
      user: req.user._id,
      changes: {
        preferredName: interviewee.preferredName,
        firstName: interviewee.firstName,
        lastName: interviewee.lastName,
      },
      timestamp: new Date(),
    });

    res.json({ message: "Interviewee deactivated successfully" });
  } catch (error) {
    next(error);
  }
};

export const uploadPhoto = async (req, res, next) => {
  try {
    if (!req.file) {
      throw new BadRequestError("Photo file is required");
    }

    const interviewee = await Interviewee.findById(req.params.id);

    if (!interviewee) {
      throw new NotFoundError("Interviewee not found");
    }

    // Check site access for non-admins
    if (
      req.user.role !== "admin" &&
      !req.user.sites.includes(interviewee.site.toString())
    ) {
      throw new ForbiddenError("Access denied to this interviewee");
    }

    // Delete old photo file if exists
    if (interviewee.photo && interviewee.photo.filename) {
      await FilesService.deleteFile(interviewee.photo.filename);
    }

    // Update photo information
    const oldPhoto = interviewee.photo;
    interviewee.photo = FilesService.normalizeUpload(
      req.file,
      "/uploads/focus"
    );
    await interviewee.save();

    // Audit log
    await AuditLog.create({
      entity: "Interviewee",
      entityId: interviewee._id,
      action: "UPLOAD_PHOTO",
      user: req.user._id,
      changes: {
        from: oldPhoto ? { hasPhoto: true } : { hasPhoto: false },
        to: { hasPhoto: true, filename: req.file.filename },
      },
      timestamp: new Date(),
    });

    await interviewee.populate("site", "name");
    await interviewee.populate("interviewedBy", "name email");
    await interviewee.populate("createdBy", "name email");

    res.json(interviewee);
  } catch (error) {
    next(error);
  }
};

export const getLatestInterviewees = async (req, res, next) => {
  try {
    const limit = parseInt(req.query.limit) || 10;

    const filter = { active: true };

    // Site scoping for non-admins
    if (req.user.role !== "admin") {
      filter.site = { $in: req.user.sites || [] };
    }

    const latestInterviewees = await Interviewee.find(filter)
      .populate("site", "name")
      .populate("interviewedBy", "name email")
      .populate("createdBy", "name email")
      .sort({ interviewedDate: -1 })
      .limit(limit);

    res.json(latestInterviewees);
  } catch (error) {
    next(error);
  }
};

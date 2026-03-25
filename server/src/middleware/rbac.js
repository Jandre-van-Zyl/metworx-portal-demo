export const requireRole = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ message: "Authentication required" });
    }

    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({ message: "Insufficient permissions" });
    }

    next();
  };
};

// Special middleware for site managers (can only manage their assigned sites)
export const requireSiteAccess = (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({ message: "Authentication required" });
  }

  // Admin can access all sites
  if (req.user.role === "admin") {
    return next();
  }

  // Site managers can only access their assigned sites
  if (req.user.role === "site_admin") {
    const siteId = req.params.siteId || req.body.siteId;
    if (siteId && !req.user.sites.includes(siteId)) {
      return res.status(403).json({ message: "Access denied to this site" });
    }
  }

  next();
};

// ===== DAY 7: FOCUS INTERVIEWS RBAC GUARDS =====

/**
 * Guard for managing interviewees (create, update, delete, upload photos)
 * - Admin: full access across all sites
 * - Site Manager: full access within assigned sites
 * - Standard User: read-only access (blocked from mutations)
 */
export const canManageInterviewees = (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({ message: "Authentication required" });
  }

  // Admin can manage all interviewees
  if (req.user.role === "admin") {
    return next();
  }

  // Site Manager can manage interviewees within their assigned sites
  if (req.user.role === "site_admin") {
    const siteId = req.params.siteId || req.body.siteId;

    // If no specific site ID in request, allow (site scoping will happen in controller)
    if (!siteId) {
      return next();
    }

    // Check if site manager has access to the requested site
    if (req.user.sites && req.user.sites.includes(siteId)) {
      return next();
    }

    return res.status(403).json({
      message: "Access denied to manage interviewees for this site",
    });
  }

  // Standard users cannot manage interviewees
  return res.status(403).json({
    message: "Insufficient permissions to manage interviewees",
  });
};

/**
 * Guard for viewing reports
 * - Admin: can view all reports across all sites
 * - Site Manager: can view reports for assigned sites
 * - Standard User: can view reports for assigned sites (if policy allows)
 */
export const canViewReports = (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({ message: "Authentication required" });
  }

  // Admin can view all reports
  if (req.user.role === "admin") {
    return next();
  }

  // Site Manager and Standard User can view reports for their assigned sites
  const requestedSiteId = req.query.siteId || req.params.siteId;

  // If no specific site requested, allow (site scoping will happen in controller)
  if (!requestedSiteId) {
    return next();
  }

  // Check if user has access to the requested site
  if (req.user.sites && req.user.sites.includes(requestedSiteId)) {
    return next();
  }

  return res.status(403).json({
    message: "Access denied to reports for this site",
  });
};

/**
 * Enhanced site access check for specific entity operations
 * Used in controllers to verify site access for specific resources
 */
export const checkEntitySiteAccess = (entitySiteId, user) => {
  // Admin has access to all sites
  if (user.role === "admin") {
    return true;
  }

  // Site Manager and Standard User can only access their assigned sites
  if (user.sites && user.sites.includes(entitySiteId.toString())) {
    return true;
  }

  return false;
};

/**
 * Utility to get user's accessible sites for query building
 */
export const getUserAccessibleSites = (user) => {
  if (user.role === "admin") {
    return null; // null means no restriction (all sites)
  }

  return user.sites || [];
};

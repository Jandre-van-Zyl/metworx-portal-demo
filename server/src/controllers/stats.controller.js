/**
 * Stats Controller
 *
 * Provides aggregated counts and recent-activity data used by the
 * dashboard. All queries are lightweight countDocuments / find-with-limit
 * calls so the endpoint is fast even on larger datasets.
 */

import User from "../models/User.js";
import Site from "../models/Site.js";
import Category from "../models/Category.js";
import ToolkitModule from "../models/ToolkitModule.js";
import LibraryItem from "../models/LibraryItem.js";
import AssetItem from "../models/AssetItem.js";
import Interviewee from "../models/Interviewee.js";
import PlanningMonth from "../models/PlanningMonth.js";

/**
 * GET /api/stats
 *
 * Returns headline counts for each module plus a small array of recent
 * interviewees. Admins see global counts; other roles see counts scoped
 * to their assigned sites.
 */
export const getStats = async (req, res, next) => {
  try {
    const isAdmin = req.user.role === "admin";
    const siteFilter = isAdmin ? {} : { site: { $in: req.user.sites || [] } };

    // Run all counts in parallel for speed
    const [
      totalUsers,
      totalSites,
      totalCategories,
      totalModules,
      totalLibrary,
      totalAssets,
      totalInterviewees,
      totalMonths,
      checkedOutLibrary,
      checkedOutAssets,
      recentInterviewees,
    ] = await Promise.all([
      isAdmin ? User.countDocuments({ active: true }) : Promise.resolve(null),
      isAdmin ? Site.countDocuments({ active: true }) : Promise.resolve(null),
      isAdmin ? Category.countDocuments({ active: true }) : Promise.resolve(null),
      ToolkitModule.countDocuments({ active: { $ne: false }, ...siteFilter }),
      LibraryItem.countDocuments({ active: { $ne: false }, ...siteFilter }),
      AssetItem.countDocuments({ active: { $ne: false }, ...siteFilter }),
      Interviewee.countDocuments({ active: true, ...siteFilter }),
      isAdmin ? PlanningMonth.countDocuments({ active: true }) : Promise.resolve(null),
      LibraryItem.countDocuments({ status: "checked_out", ...siteFilter }),
      AssetItem.countDocuments({ status: "checked_out", ...siteFilter }),
      Interviewee.find({ active: true, ...siteFilter })
        .select("firstName lastName preferredName jobDescription photo site")
        .populate("site", "name")
        .sort({ createdAt: -1 })
        .limit(5),
    ]);

    res.json({
      counts: {
        users: totalUsers,
        sites: totalSites,
        categories: totalCategories,
        toolkitModules: totalModules,
        libraryItems: totalLibrary,
        assets: totalAssets,
        interviewees: totalInterviewees,
        planningMonths: totalMonths,
        checkedOutLibrary,
        checkedOutAssets,
      },
      recentInterviewees,
    });
  } catch (error) {
    next(error);
  }
};

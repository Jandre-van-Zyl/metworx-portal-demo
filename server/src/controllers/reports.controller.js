import Interviewee from "../models/Interviewee.js";
import Site from "../models/Site.js";
import {
  BadRequestError,
  NotFoundError,
  ForbiddenError,
} from "../utils/http.js";

export const birthdaysReport = async (req, res, next) => {
  try {
    const { siteId, month } = req.query;

    // Validate month parameter
    const birthdayMonth = month ? parseInt(month) : new Date().getMonth() + 1;
    if (birthdayMonth < 1 || birthdayMonth > 12) {
      throw new BadRequestError("Month must be between 1 and 12");
    }

    // Build filter
    const filter = {
      active: true,
      $expr: {
        $eq: [{ $month: "$employmentDate" }, birthdayMonth],
      },
    };

    // Site scoping for non-admins
    if (req.user.role !== "admin") {
      filter.site = { $in: req.user.sites || [] };
    } else if (siteId) {
      filter.site = siteId;
    }

    const interviewees = await Interviewee.find(filter)
      .populate("site", "name")
      .populate("interviewedBy", "name")
      .select(
        "preferredName firstName lastName employmentDate jobDescription site interviewedBy"
      )
      .sort({ "site.name": 1, lastName: 1 });

    // Group by site for organized reporting
    const reportBySite = {};
    interviewees.forEach((interviewee) => {
      const siteName = interviewee.site?.name || "Unknown Site";
      if (!reportBySite[siteName]) {
        reportBySite[siteName] = [];
      }

      reportBySite[siteName].push({
        id: interviewee._id,
        name: `${interviewee.preferredName} ${interviewee.lastName}`,
        employmentDate: interviewee.employmentDate,
        jobDescription: interviewee.jobDescription,
        interviewedBy: interviewee.interviewedBy?.name,
      });
    });

    res.json({
      reportType: "birthdays",
      month: birthdayMonth,
      site: siteId ? await Site.findById(siteId).select("name") : null,
      totalCount: interviewees.length,
      data: reportBySite,
      generatedAt: new Date(),
      generatedBy: {
        id: req.user._id,
        name: req.user.name,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const photoReport = async (req, res, next) => {
  try {
    const { siteId, orientation } = req.query;

    // Validate orientation parameter
    const validOrientations = ["portrait", "landscape", "all"];
    if (orientation && !validOrientations.includes(orientation)) {
      throw new BadRequestError(
        "Orientation must be 'portrait', 'landscape', or 'all'"
      );
    }

    // Build filter - only interviewees with photos
    const filter = {
      active: true,
      "photo.url": { $exists: true, $ne: null },
    };

    // Site scoping for non-admins
    if (req.user.role !== "admin") {
      filter.site = { $in: req.user.sites || [] };
    } else if (siteId) {
      filter.site = siteId;
    }

    const interviewees = await Interviewee.find(filter)
      .populate("site", "name")
      .select("preferredName firstName lastName photo jobDescription site")
      .sort({ "site.name": 1, lastName: 1 });

    // Filter by orientation if specified (this is a simple mock - in reality you'd analyze image dimensions)
    let filteredInterviewees = interviewees;
    if (orientation && orientation !== "all") {
      // Mock orientation filter - in production, you'd check actual image dimensions
      filteredInterviewees = interviewees.filter((_, index) => {
        // Simple mock: alternate between portrait and landscape for demo
        return orientation === "portrait" ? index % 2 === 0 : index % 2 === 1;
      });
    }

    // Organize data for grid display
    const reportData = {
      portrait: [],
      landscape: [],
    };

    filteredInterviewees.forEach((interviewee, index) => {
      const photoItem = {
        id: interviewee._id,
        name: `${interviewee.preferredName} ${interviewee.lastName}`,
        photoUrl: interviewee.photo?.url,
        jobDescription: interviewee.jobDescription,
        site: interviewee.site?.name,
        // Mock orientation for demo - in real implementation, analyze image dimensions
        orientation: index % 2 === 0 ? "portrait" : "landscape",
      };

      if (photoItem.orientation === "portrait") {
        reportData.portrait.push(photoItem);
      } else {
        reportData.landscape.push(photoItem);
      }
    });

    res.json({
      reportType: "photos",
      orientation: orientation || "all",
      site: siteId ? await Site.findById(siteId).select("name") : null,
      counts: {
        total: filteredInterviewees.length,
        portrait: reportData.portrait.length,
        landscape: reportData.landscape.length,
      },
      data: reportData,
      generatedAt: new Date(),
      generatedBy: {
        id: req.user._id,
        name: req.user.name,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const profileReport = async (req, res, next) => {
  try {
    const { id } = req.params;

    const interviewee = await Interviewee.findById(id)
      .populate("site", "name address contactInfo")
      .populate("interviewedBy", "name email")
      .populate("createdBy", "name");

    if (!interviewee) {
      throw new NotFoundError("Interviewee not found");
    }

    // Check site access for non-admins
    if (
      req.user.role !== "admin" &&
      !req.user.sites.includes(interviewee.site._id.toString())
    ) {
      throw new ForbiddenError("Access denied to this interviewee profile");
    }

    // Format data for printable profile
    const profileData = {
      id: interviewee._id,
      personalInfo: {
        preferredName: interviewee.preferredName,
        fullName: `${interviewee.firstName} ${interviewee.lastName}`,
        initials: interviewee.initials,
        language: interviewee.language,
        jobDescription: interviewee.jobDescription,
        employmentDate: interviewee.employmentDate,
        contact: {
          email: interviewee.email,
          mobile: interviewee.mobile,
        },
      },
      family: interviewee.familyMembers,
      education: interviewee.education,
      physicalCharacteristics: interviewee.physicalCharacteristics,
      personalAttributes: {
        characteristics: interviewee.characteristics,
        facts: interviewee.facts,
        behaviors: interviewee.behaviors,
        passions: interviewee.passions,
      },
      employmentHistory: interviewee.employmentHistory,
      interviewDetails: {
        interviewedDate: interviewee.interviewedDate,
        interviewedBy: interviewee.interviewedBy?.name,
        site: interviewee.site?.name,
      },
      photo: interviewee.photo,
      reportMeta: {
        generatedAt: new Date(),
        generatedBy: req.user.name,
        reportType: "profile",
      },
    };

    res.json(profileData);
  } catch (error) {
    next(error);
  }
};

// Optional: Combined report endpoint
export const focusReports = async (req, res, next) => {
  try {
    const { type, ...queryParams } = req.query;

    switch (type) {
      case "birthdays":
        return birthdaysReport(req, res, next);
      case "photos":
        return photoReport(req, res, next);
      case "profile":
        // For profile, we need to handle the ID parameter differently
        req.params.id = queryParams.id;
        return profileReport(req, res, next);
      default:
        throw new BadRequestError(
          "Invalid report type. Use 'birthdays', 'photos', or 'profile'"
        );
    }
  } catch (error) {
    next(error);
  }
};

// ====== Planning Reports Controllers ======

import TransactionFuel from '../models/TransactionFuel.js';
import TransactionAllowance from '../models/TransactionAllowance.js';
import TransactionOther from '../models/TransactionOther.js';
import PlanningMonth from '../models/PlanningMonth.js';

export const planningCsvReport = async (req, res) => {
  try {
    const {
      siteId,
      userId,
      finYear,
      monthId,
      categoryIds,
      fromDate,
      toDate
    } = req.query;

    // Build common filter for all transaction types
    const filter = {};
    if (siteId) filter.siteId = siteId;
    if (userId) filter.userId = userId;
    if (monthId) filter.monthId = monthId;

    // Apply user access restrictions
    if (req.user.role === 'user') {
      filter.userId = req.user._id;
    } else if (req.user.role === 'site_admin') {
      filter.siteId = { $in: req.user.sites };
    }

    // Date range filter for fuel and other transactions
    const dateFilter = {};
    if (fromDate || toDate) {
      if (fromDate) dateFilter.$gte = new Date(fromDate);
      if (toDate) dateFilter.$lte = new Date(toDate);
    }

    // Get all transactions
    const [fuelTxns, allowanceTxns, otherTxns] = await Promise.all([
      TransactionFuel.find({ 
        ...filter, 
        ...(Object.keys(dateFilter).length > 0 ? { date: dateFilter } : {}),
        ...(categoryIds ? { categoryId: { $in: categoryIds.split(',') } } : {})
      })
        .populate('user', 'name email')
        .populate('site', 'name')
        .populate('month', 'name code')
        .populate('category', 'name')
        .sort({ date: -1 }),
        
      TransactionAllowance.find(filter)
        .populate('user', 'name email')
        .populate('site', 'name')  
        .populate('month', 'name code')
        .sort({ createdAt: -1 }),
        
      TransactionOther.find({
        ...filter,
        ...(Object.keys(dateFilter).length > 0 ? { date: dateFilter } : {}),
        ...(categoryIds ? { categoryId: { $in: categoryIds.split(',') } } : {})
      })
        .populate('user', 'name email')
        .populate('site', 'name')
        .populate('month', 'name code')
        .populate('category', 'name')
        .sort({ date: -1 })
    ]);

    // Build CSV content
    const csvRows = [];
    
    // Header row
    csvRows.push([
      'Type',
      'User',
      'Site', 
      'Month',
      'Date',
      'Category',
      'Description',
      'Amount',
      'Litres',
      'Distance',
      'Route',
      'Frequency',
      'Trips/Week'
    ]);

    // Add fuel transactions
    fuelTxns.forEach(txn => {
      csvRows.push([
        'Fuel',
        txn.user?.name || '',
        txn.site?.name || '',
        txn.month?.name || '',
        new Date(txn.date).toLocaleDateString(),
        txn.category?.name || '',
        txn.notes || '',
        txn.amount,
        txn.litres,
        '', '', '', ''
      ]);
    });

    // Add allowance transactions  
    allowanceTxns.forEach(txn => {
      csvRows.push([
        'Allowance',
        txn.user?.name || '',
        txn.site?.name || '',
        txn.month?.name || '', 
        '',
        'Travel Allowance',
        txn.notes || '',
        txn.amount,
        '',
        txn.distance,
        txn.route,
        txn.frequency,
        txn.tripsPerWeek
      ]);
    });

    // Add other transactions
    otherTxns.forEach(txn => {
      csvRows.push([
        'Other',
        txn.user?.name || '',
        txn.site?.name || '',
        txn.month?.name || '',
        new Date(txn.date).toLocaleDateString(),
        txn.category?.name || '',
        txn.description || '',
        txn.amount,
        '', '', '', '', ''
      ]);
    });

    // Convert to CSV string
    const csvContent = csvRows.map(row => 
      row.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(',')
    ).join('\n');

    // Set headers for file download
    const filename = `planning-report-${new Date().toISOString().split('T')[0]}.csv`;
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    
    res.send(csvContent);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const planningPdfReport = async (req, res) => {
  try {
    // For now, return a simple PDF placeholder
    // In a real implementation, you'd use a library like puppeteer, jsPDF, or PDFKit
    
    const {
      siteId,
      userId, 
      finYear,
      monthId
    } = req.query;

    // Get summary data for PDF
    const filter = {};
    if (siteId) filter.siteId = siteId;
    if (userId) filter.userId = userId;
    if (monthId) filter.monthId = monthId;

    // Apply user access restrictions
    if (req.user.role === 'user') {
      filter.userId = req.user._id;
    } else if (req.user.role === 'site_admin') {
      filter.siteId = { $in: req.user.sites };
    }

    const [fuelCount, allowanceCount, otherCount] = await Promise.all([
      TransactionFuel.countDocuments(filter),
      TransactionAllowance.countDocuments(filter),
      TransactionOther.countDocuments(filter)
    ]);

    // Simple HTML that could be converted to PDF
    const htmlContent = `
      <!DOCTYPE html>
      <html>
        <head>
          <title>Planning Report</title>
          <style>
            body { font-family: Arial, sans-serif; margin: 40px; }
            h1 { color: #333; border-bottom: 2px solid #3b82f6; }
            .summary { background: #f8f9fa; padding: 20px; border-radius: 8px; }
            .metric { display: inline-block; margin: 10px 20px; }
          </style>
        </head>
        <body>
          <h1>Monthly Planning Report</h1>
          <div class="summary">
            <h2>Transaction Summary</h2>
            <div class="metric">Fuel Transactions: ${fuelCount}</div>
            <div class="metric">Allowance Transactions: ${allowanceCount}</div>
            <div class="metric">Other Transactions: ${otherCount}</div>
          </div>
          <p>Generated on: ${new Date().toLocaleDateString()}</p>
        </body>
      </html>
    `;

    res.setHeader('Content-Type', 'text/html');
    res.send(htmlContent);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

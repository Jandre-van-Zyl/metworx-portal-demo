import Interviewee from "../models/Interviewee.js";
import Site from "../models/Site.js";

export class ReportsService {
  /**
   * Build birthday report query
   * @param {Object} filter - Filter criteria { siteId, month }
   * @param {Object} user - Current user for access control
   * @returns {Object} MongoDB query and options
   */
  static buildBirthdayReportQuery(filter = {}, user) {
    const { siteId, month } = filter;

    // Base query - active interviewees only
    const query = { active: true };

    // Site scoping for non-admins
    if (user.role !== "admin") {
      query.site = { $in: user.sites || [] };
    } else if (siteId) {
      query.site = siteId;
    }

    // Birthday month filter
    if (month) {
      const birthdayMonth = parseInt(month);
      if (birthdayMonth >= 1 && birthdayMonth <= 12) {
        query.$expr = {
          $eq: [{ $month: "$employmentDate" }, birthdayMonth],
        };
      }
    }

    // Sort by site and last name for organized reporting
    const options = {
      sort: { "site.name": 1, lastName: 1, firstName: 1 },
    };

    return { query, options };
  }

  /**
   * Build photo report query
   * @param {Object} filter - Filter criteria { siteId, orientation }
   * @param {Object} user - Current user for access control
   * @returns {Object} MongoDB query and options
   */
  static buildPhotoReportQuery(filter = {}, user) {
    const { siteId, orientation } = filter;

    // Base query - active interviewees with photos
    const query = {
      active: true,
      "photo.url": { $exists: true, $ne: null },
    };

    // Site scoping for non-admins
    if (user.role !== "admin") {
      query.site = { $in: user.sites || [] };
    } else if (siteId) {
      query.site = siteId;
    }

    // Note: Orientation filtering would require image dimension analysis
    // This is handled in the controller for now

    // Sort for consistent photo grid
    const options = {
      sort: { "site.name": 1, lastName: 1, firstName: 1 },
    };

    return { query, options };
  }

  /**
   * Build profile report data for a specific interviewee
   * @param {string} intervieweeId - The interviewee ID
   * @returns {Object} Populated query
   */
  static buildProfileReportQuery(intervieweeId) {
    return Interviewee.findById(intervieweeId)
      .populate("site", "name address contactInfo")
      .populate("interviewedBy", "name email")
      .populate("createdBy", "name");
  }

  /**
   * Generate simple HTML template for reports
   * @param {Object} data - Report data
   * @param {string} reportType - Type of report
   * @param {Object} branding - Company branding info
   * @returns {string} HTML string
   */
  static buildReportHtml(data, reportType, branding = {}) {
    const {
      companyName = "Metworx",
      logoUrl = "",
      contactInfo = "",
    } = branding;

    const baseTemplate = `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>${this.getReportTitle(reportType)} - ${companyName}</title>
    <style>
        body { 
            font-family: Arial, sans-serif; 
            margin: 0;
            padding: 20px;
            color: #333;
        }
        .header { 
            border-bottom: 2px solid #2c5aa0; 
            padding-bottom: 10px;
            margin-bottom: 20px;
            display: flex;
            justify-content: space-between;
            align-items: center;
        }
        .company-info h1 { 
            margin: 0; 
            color: #2c5aa0;
        }
        .report-title { 
            text-align: center; 
            margin: 20px 0;
            color: #2c5aa0;
        }
        .report-meta {
            text-align: right;
            font-size: 0.9em;
            color: #666;
        }
        .footer {
            border-top: 1px solid #ddd;
            margin-top: 30px;
            padding-top: 10px;
            text-align: center;
            font-size: 0.8em;
            color: #666;
        }
        table {
            width: 100%;
            border-collapse: collapse;
            margin: 20px 0;
        }
        th, td {
            border: 1px solid #ddd;
            padding: 8px 12px;
            text-align: left;
        }
        th {
            background-color: #f5f5f5;
            font-weight: bold;
        }
        .photo-grid {
            display: grid;
            grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
            gap: 15px;
            margin: 20px 0;
        }
        .photo-item {
            text-align: center;
            border: 1px solid #ddd;
            padding: 10px;
        }
        .photo-item img {
            max-width: 100%;
            height: auto;
            max-height: 200px;
        }
        .profile-section {
            margin-bottom: 20px;
        }
        .profile-section h3 {
            color: #2c5aa0;
            border-bottom: 1px solid #ddd;
            padding-bottom: 5px;
        }
    </style>
</head>
<body>
    <div class="header">
        <div class="company-info">
            <h1>${companyName}</h1>
            ${contactInfo ? `<div>${contactInfo}</div>` : ""}
        </div>
        ${logoUrl ? `<img src="${logoUrl}" alt="${companyName} Logo" style="max-height: 60px;">` : ""}
    </div>
    
    ${this.buildReportContent(data, reportType)}
    
    <div class="footer">
        Generated on ${new Date().toLocaleDateString()} at ${new Date().toLocaleTimeString()} 
        | ${companyName} Focus Interviews System
    </div>
</body>
</html>`;

    return baseTemplate;
  }

  /**
   * Build specific report content based on report type
   * @param {Object} data - Report data
   * @param {string} reportType - Type of report
   * @returns {string} HTML content
   */
  static buildReportContent(data, reportType) {
    switch (reportType) {
      case "birthdays":
        return this.buildBirthdaysContent(data);
      case "photos":
        return this.buildPhotosContent(data);
      case "profile":
        return this.buildProfileContent(data);
      default:
        return `<div class="report-title"><h2>Report</h2></div><pre>${JSON.stringify(data, null, 2)}</pre>`;
    }
  }

  /**
   * Build birthdays report content
   * @param {Object} data - Birthday report data
   * @returns {string} HTML content
   */
  static buildBirthdaysContent(data) {
    let content = `<div class="report-title"><h2>Birthday Report - Month ${data.month}</h2></div>`;

    if (data.site) {
      content += `<div class="report-meta">Site: ${data.site.name}</div>`;
    }

    content += `<div class="report-meta">Total: ${data.totalCount} interviewees</div>`;

    for (const [siteName, interviewees] of Object.entries(data.data)) {
      content += `<div class="profile-section">
        <h3>${siteName}</h3>
        <table>
            <thead>
                <tr>
                    <th>Name</th>
                    <th>Employment Date</th>
                    <th>Job Description</th>
                    <th>Interviewed By</th>
                </tr>
            </thead>
            <tbody>`;

      interviewees.forEach((interviewee) => {
        content += `<tr>
            <td>${interviewee.name}</td>
            <td>${new Date(interviewee.employmentDate).toLocaleDateString()}</td>
            <td>${interviewee.jobDescription}</td>
            <td>${interviewee.interviewedBy || "N/A"}</td>
        </tr>`;
      });

      content += `</tbody></table></div>`;
    }

    return content;
  }

  /**
   * Build photos report content
   * @param {Object} data - Photos report data
   * @returns {string} HTML content
   */
  static buildPhotosContent(data) {
    let content = `<div class="report-title"><h2>Photo Report</h2></div>`;

    if (data.site) {
      content += `<div class="report-meta">Site: ${data.site.name}</div>`;
    }

    content += `<div class="report-meta">
        Total: ${data.counts.total} photos 
        (Portrait: ${data.counts.portrait}, Landscape: ${data.counts.landscape})
    </div>`;

    // Portrait photos grid
    if (data.data.portrait.length > 0) {
      content += `<div class="profile-section">
        <h3>Portrait Photos (${data.data.portrait.length})</h3>
        <div class="photo-grid">`;

      data.data.portrait.forEach((photo) => {
        content += `<div class="photo-item">
            <img src="${photo.photoUrl}" alt="${photo.name}" onerror="this.style.display='none'">
            <div><strong>${photo.name}</strong></div>
            <div>${photo.jobDescription}</div>
            <div><small>${photo.site}</small></div>
        </div>`;
      });

      content += `</div></div>`;
    }

    // Landscape photos grid
    if (data.data.landscape.length > 0) {
      content += `<div class="profile-section">
        <h3>Landscape Photos (${data.data.landscape.length})</h3>
        <div class="photo-grid">`;

      data.data.landscape.forEach((photo) => {
        content += `<div class="photo-item">
            <img src="${photo.photoUrl}" alt="${photo.name}" onerror="this.style.display='none'">
            <div><strong>${photo.name}</strong></div>
            <div>${photo.jobDescription}</div>
            <div><small>${photo.site}</small></div>
        </div>`;
      });

      content += `</div></div>`;
    }

    return content;
  }

  /**
   * Build profile report content
   * @param {Object} data - Profile report data
   * @returns {string} HTML content
   */
  static buildProfileContent(data) {
    return `<div class="report-title">
        <h2>Profile Report - ${data.personalInfo.fullName}</h2>
    </div>
    
    <div class="profile-section">
        <h3>Personal Information</h3>
        <table>
            <tr><td><strong>Preferred Name:</strong></td><td>${data.personalInfo.preferredName}</td></tr>
            <tr><td><strong>Full Name:</strong></td><td>${data.personalInfo.fullName}</td></tr>
            <tr><td><strong>Language:</strong></td><td>${data.personalInfo.language}</td></tr>
            <tr><td><strong>Job Description:</strong></td><td>${data.personalInfo.jobDescription}</td></tr>
            <tr><td><strong>Employment Date:</strong></td><td>${new Date(data.personalInfo.employmentDate).toLocaleDateString()}</td></tr>
            ${data.personalInfo.contact.email ? `<tr><td><strong>Email:</strong></td><td>${data.personalInfo.contact.email}</td></tr>` : ""}
            ${data.personalInfo.contact.mobile ? `<tr><td><strong>Mobile:</strong></td><td>${data.personalInfo.contact.mobile}</td></tr>` : ""}
        </table>
    </div>
    
    ${this.buildProfileSection("Characteristics", data.personalAttributes.characteristics)}
    ${this.buildArraySection("Interesting Facts", data.personalAttributes.facts)}
    ${this.buildArraySection("Observed Behaviors", data.personalAttributes.behaviors)}
    ${this.buildArraySection("Passions", data.personalAttributes.passions)}
    
    <div class="profile-section">
        <h3>Interview Details</h3>
        <table>
            <tr><td><strong>Interviewed Date:</strong></td><td>${new Date(data.interviewDetails.interviewedDate).toLocaleDateString()}</td></tr>
            <tr><td><strong>Interviewed By:</strong></td><td>${data.interviewDetails.interviewedBy}</td></tr>
            <tr><td><strong>Site:</strong></td><td>${data.interviewDetails.site}</td></tr>
        </table>
    </div>`;
  }

  /**
   * Helper to build profile section HTML
   * @param {string} title - Section title
   * @param {string} content - Section content
   * @returns {string} HTML section
   */
  static buildProfileSection(title, content) {
    if (!content) return "";

    return `<div class="profile-section">
        <h3>${title}</h3>
        <p>${content}</p>
    </div>`;
  }

  /**
   * Helper to build array section HTML
   * @param {string} title - Section title
   * @param {Array} items - Array items
   * @returns {string} HTML section
   */
  static buildArraySection(title, items) {
    if (!items || items.length === 0) return "";

    const itemsHtml = items.map((item) => `<li>${item}</li>`).join("");

    return `<div class="profile-section">
        <h3>${title}</h3>
        <ul>${itemsHtml}</ul>
    </div>`;
  }

  /**
   * Get report title based on type
   * @param {string} reportType - Type of report
   * @returns {string} Report title
   */
  static getReportTitle(reportType) {
    const titles = {
      birthdays: "Birthday Report",
      photos: "Photo Report",
      profile: "Profile Report",
    };

    return titles[reportType] || "Report";
  }
}

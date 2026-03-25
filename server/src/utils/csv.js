import { Parser } from "json2csv";

export class CSVService {
  static convertToCSV(data, fields) {
    try {
      const parser = new Parser({ fields });
      return parser.parse(data);
    } catch (error) {
      throw new Error(`CSV conversion failed: ${error.message}`);
    }
  }

  static getToolkitUploadsFields() {
    return [
      { label: "Module Code", value: "module.code" },
      { label: "Module Name", value: "module.name" },
      { label: "Site", value: "module.site.name" },
      { label: "File Name", value: "attachment.originalName" },
      { label: "File Type", value: "attachment.mimeType" },
      {
        label: "File Size (KB)",
        value: (row) => Math.round(row.attachment.size / 1024),
      },
      { label: "Version", value: "version" },
      { label: "Uploaded By", value: "uploadedBy.name" },
      { label: "Upload Date", value: "uploadedAt" },
    ];
  }

  static getIntervieweesFields() {
    return [
      { label: "Preferred Name", value: "preferredName" },
      { label: "First Name", value: "firstName" },
      { label: "Last Name", value: "lastName" },
      { label: "Job Description", value: "jobDescription" },
      { label: "Employment Date", value: "employmentDate" },
      { label: "Email", value: "email" },
      { label: "Mobile", value: "mobile" },
      { label: "Site", value: "site.name" },
      { label: "Interviewed Date", value: "interviewedDate" },
      { label: "Interviewed By", value: "interviewedBy.name" },
    ];
  }

  static getAssetsFields() {
    return [
      { label: "Asset Number", value: "assetNumber" },
      { label: "Name", value: "name" },
      { label: "Description", value: "description" },
      { label: "Manufacturer", value: "manufacturer" },
      { label: "Model", value: "model" },
      { label: "Serial", value: "serial" },
      { label: "Category", value: "category.name" },
      { label: "Site", value: "site.name" },
      { label: "Status", value: "status" },
      { label: "Price", value: "price" },
      { label: "Insured", value: "insured" },
      { label: "Insured Value", value: "insuredValue" },
    ];
  }

  static getLibraryFields() {
    return [
      { label: "Item Number", value: "itemNumber" },
      { label: "Type", value: "type" },
      { label: "Title", value: "title" },
      { label: "Author", value: "author" },
      { label: "Category", value: "category.name" },
      { label: "Site", value: "site.name" },
      { label: "Status", value: "status" },
      { label: "Price", value: "price" },
    ];
  }

  static generateCSVResponse(res, csvData, filename) {
    res.setHeader("Content-Type", "text/csv");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="${filename}.csv"`
    );
    res.send(csvData);
  }
}

export default CSVService;

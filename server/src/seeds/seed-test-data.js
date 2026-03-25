import mongoose from "mongoose";
import LibraryItem from "../models/LibraryItem.js";
import AssetItem from "../models/AssetItem.js";
import ToolkitModule from "../models/ToolkitModule.js";
import Interviewee from "../models/Interviewee.js";
import Category from "../models/Category.js";
import Site from "../models/Site.js";
import User from "../models/User.js";

const seedTestData = async () => {
  try {
    console.log("🌱 Seeding test data...");

    // Get existing data
    const bookCategory = await Category.findOne({
      type: "Library",
      name: "Books",
    });
    const softwareCategory = await Category.findOne({
      type: "Library",
      name: "Software",
    });
    const laptopCategory = await Category.findOne({
      type: "Asset",
      name: "Laptops",
    });
    const trainingCategory = await Category.findOne({
      type: "Toolkit",
      name: "Training",
    });
    const proceduresCategory = await Category.findOne({
      type: "Toolkit",
      name: "Procedures",
    });

    const headquarters = await Site.findOne({ name: "Head Office" });
    const headOffice = await Site.findOne({ name: "SC" });
    const adminUser = await User.findOne({ email: "admin@example.com" });

    if (!bookCategory || !laptopCategory || !headquarters || !adminUser) {
      console.log("❌ Required data not found. Run basic seeds first.");
      return;
    }

    // Create sample library items
    const libraryItems = [
      {
        type: "book",
        title: "Clean Code: A Handbook of Agile Software Craftsmanship",
        author: "Robert C. Martin",
        description: "Essential software development principles and patterns",
        category: bookCategory._id,
        site: headquarters._id,
        price: 45.99,
      },
      {
        type: "book",
        title: "Design Patterns: Elements of Reusable Object-Oriented Software",
        author: "Erich Gamma, Richard Helm, Ralph Johnson, John Vlissides",
        description: "Classic software design patterns reference",
        category: bookCategory._id,
        site: headOffice._id,
        price: 55.5,
      },
      {
        type: "software",
        title: "Visual Studio Code",
        description: "Popular code editor with extensive extensions",
        category: softwareCategory._id,
        site: headquarters._id,
      },
    ];

    // Create sample asset items
    const assetItems = [
      {
        name: "Dell XPS 15 Laptop",
        description: "High-performance development laptop",
        manufacturer: "Dell",
        model: "XPS 15 9530",
        serial: "DXPS001",
        category: laptopCategory._id,
        site: headquarters._id,
        price: 2499.99,
        insured: true,
        insuredValue: 2500,
      },
      {
        name: "MacBook Pro 16-inch",
        description: "Apple laptop for design team",
        manufacturer: "Apple",
        model: 'MacBook Pro 16"',
        serial: "MBP001",
        category: laptopCategory._id,
        site: headOffice._id,
        price: 2999.99,
        insured: true,
        insuredValue: 3000,
      },
    ];

    // Create sample toolkit modules
    const toolkitModules = [
      {
        code: "SAFETY001",
        name: "Workplace Safety Procedures",
        description:
          "Complete workplace safety guidelines and emergency procedures",
        category: proceduresCategory._id,
        type: "Active",
        keywords: ["safety", "procedures", "emergency"],
        site: headquarters._id,
        modifiedBy: adminUser._id,
      },
      {
        code: "TRAIN001",
        name: "New Employee Orientation",
        description: "Training materials for new employee orientation program",
        category: trainingCategory._id,
        type: "Active",
        keywords: ["training", "orientation", "onboarding"],
        site: headOffice._id,
        modifiedBy: adminUser._id,
      },
    ];

    // Create sample interviewees
    const interviewees = [
      {
        preferredName: "John",
        firstName: "John",
        lastName: "Smith",
        initials: "JS",
        jobDescription: "Senior Software Developer",
        employmentDate: new Date("2020-03-15"),
        email: "john.smith@example.com",
        mobile: "+1-555-0101",
        characteristics: "Analytical, detail-oriented, team player",
        facts: "Loves hiking and photography",
        behaviors: "Punctual, methodical approach to problem-solving",
        passions: "Open source contributions, mentoring junior developers",
        interviewedDate: new Date("2024-01-15"),
        interviewedBy: adminUser._id,
        site: headquarters._id,
      },
      {
        preferredName: "Sarah",
        firstName: "Sarah",
        lastName: "Johnson",
        initials: "SJ",
        jobDescription: "UX Design Lead",
        employmentDate: new Date("2019-08-22"),
        email: "sarah.johnson@example.com",
        mobile: "+1-555-0102",
        characteristics: "Creative, empathetic, excellent communicator",
        facts: "Former graphic designer, speaks 3 languages",
        behaviors: "Collaborative, user-focused design approach",
        passions: "Accessibility in design, user research",
        interviewedDate: new Date("2024-01-20"),
        interviewedBy: adminUser._id,
        site: headOffice._id,
      },
    ];

    // Create library items
    for (const itemData of libraryItems) {
      const exists = await LibraryItem.findOne({ title: itemData.title });
      if (!exists) {
        const count = await LibraryItem.countDocuments();
        itemData.itemNumber = `LIB${String(count + 1).padStart(4, "0")}`;
        await LibraryItem.create(itemData);
        console.log(`✅ Created library item: ${itemData.title}`);
      }
    }

    // Create asset items
    for (const assetData of assetItems) {
      const exists = await AssetItem.findOne({ serial: assetData.serial });
      if (!exists) {
        const count = await AssetItem.countDocuments();
        assetData.assetNumber = `AST${String(count + 1).padStart(4, "0")}`;
        await AssetItem.create(assetData);
        console.log(`✅ Created asset item: ${assetData.name}`);
      }
    }

    // Create toolkit modules
    for (const moduleData of toolkitModules) {
      const exists = await ToolkitModule.findOne({ code: moduleData.code });
      if (!exists) {
        await ToolkitModule.create(moduleData);
        console.log(
          `✅ Created toolkit module: ${moduleData.name} (${moduleData.code})`
        );
      }
    }

    // Create interviewees
    for (const intervieweeData of interviewees) {
      const exists = await Interviewee.findOne({
        firstName: intervieweeData.firstName,
        lastName: intervieweeData.lastName,
      });
      if (!exists) {
        await Interviewee.create(intervieweeData);
        console.log(
          `✅ Created interviewee: ${intervieweeData.preferredName} ${intervieweeData.lastName}`
        );
      }
    }

    console.log("✅ Test data seeding completed");
  } catch (error) {
    console.error("❌ Error seeding test data:", error);
  }
};

export default seedTestData;

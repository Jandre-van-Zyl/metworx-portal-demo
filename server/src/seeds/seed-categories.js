import mongoose from "mongoose";
import Category from "../models/Category.js";

const seedCategories = async () => {
  try {
    const categories = [
      // Asset categories
      {
        type: "Asset",
        name: "Laptops",
        description: "Laptop computers and accessories",
      },
      {
        type: "Asset",
        name: "Monitors",
        description: "Computer monitors and displays",
      },
      {
        type: "Asset",
        name: "Furniture",
        description: "Office furniture and equipment",
      },
      {
        type: "Asset",
        name: "Networking",
        description: "Network equipment and accessories",
      },

      // Library categories
      {
        type: "Library",
        name: "Books",
        description: "Physical and digital books",
      },
      { type: "Library", name: "CDs", description: "Audio CDs and media" },
      {
        type: "Library",
        name: "Software",
        description: "Software licenses and media",
      },

      // Toolkit categories
      {
        type: "Toolkit",
        name: "Training",
        description: "Training materials and courses",
      },
      {
        type: "Toolkit",
        name: "Templates",
        description: "Document templates and forms",
      },
      {
        type: "Toolkit",
        name: "Procedures",
        description: "Standard operating procedures",
      },

      // Reimbursives categories
      {
        type: "Reimbursives",
        name: "Fuel",
        description: "Vehicle fuel expenses",
      },
      {
        type: "Reimbursives",
        name: "Allowances",
        description: "Travel and meal allowances",
      },
      {
        type: "Reimbursives",
        name: "Other",
        description: "Other reimbursable expenses",
      },

      // Planning categories
      {
        type: "Planning",
        name: "Fuel",
        description: "Fuel-related planning transactions",
      },
      {
        type: "Planning",
        name: "Travel",
        description: "Travel and accommodation planning",
      },
      {
        type: "Planning",
        name: "Equipment",
        description: "Equipment and supplies planning",
      },
      {
        type: "Planning",
        name: "Other",
        description: "Other planning transactions",
      },
    ];

    for (const categoryData of categories) {
      const exists = await Category.findOne({
        type: categoryData.type,
        name: categoryData.name,
      });

      if (!exists) {
        await Category.create(categoryData);
        console.log(
          `✅ Created category: ${categoryData.type} - ${categoryData.name}`
        );
      }
    }

    console.log("✅ Categories seeding completed");
  } catch (error) {
    console.error("❌ Error seeding categories:", error);
  }
};

export default seedCategories;

import mongoose from "mongoose";
import Site from "../models/Site.js"; // Should be default export

const seedSites = async () => {
  try {
    const sites = [
      { name: "Head Office", active: true },
      { name: "SC", active: true },
      { name: "Ergo", active: true },
      { name: "Harmony", active: true },
    ];

    for (const siteData of sites) {
      const exists = await Site.findOne({ name: siteData.name });

      if (!exists) {
        await Site.create(siteData);
        console.log(`✅ Created site: ${siteData.name}`);
      }
    }

    console.log("✅ Sites seeding completed");
  } catch (error) {
    console.error("❌ Error seeding sites:", error);
  }
};

export default seedSites;

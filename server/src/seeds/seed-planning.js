import mongoose from "mongoose";
import PlanningMonth from "../models/PlanningMonth.js";
import UserMonthOpen from "../models/UserMonthOpen.js";
import TransactionFuel from "../models/TransactionFuel.js";
import TransactionAllowance from "../models/TransactionAllowance.js";
import TransactionOther from "../models/TransactionOther.js";
import User from "../models/User.js";
import Site from "../models/Site.js";
import Category from "../models/Category.js";

const seedPlanningData = async () => {
  try {
    console.log("🌱 Seeding planning data...");

    // Get existing data
    const adminUser = await User.findOne({ email: "admin@example.com" });
    const headquarters = await Site.findOne({ name: "Head Office" });
    const headOffice = await Site.findOne({ name: "SC" });
    const fuelCategory = await Category.findOne({ name: "Fuel", type: "Planning" });
    const otherCategory = await Category.findOne({ name: "Other", type: "Planning" });

    if (!adminUser || !headquarters) {
      console.log("❌ Required base data not found. Run basic seeds first.");
      return;
    }

    // Create planning months for current year
    const currentYear = new Date().getFullYear();
    const planningMonths = [
      {
        code: `${currentYear}-01`,
        name: `January ${currentYear}`,
        fromDate: new Date(`${currentYear}-01-01`),
        toDate: new Date(`${currentYear}-01-31`),
        financialYear: currentYear,
        active: true,
      },
      {
        code: `${currentYear}-02`,
        name: `February ${currentYear}`,
        fromDate: new Date(`${currentYear}-02-01`),
        toDate: new Date(`${currentYear}-02-28`),
        financialYear: currentYear,
        active: true,
      },
      {
        code: `${currentYear}-03`,
        name: `March ${currentYear}`,
        fromDate: new Date(`${currentYear}-03-01`),
        toDate: new Date(`${currentYear}-03-31`),
        financialYear: currentYear,
        active: true,
      },
    ];

    // Create planning months
    const createdMonths = [];
    for (const monthData of planningMonths) {
      const exists = await PlanningMonth.findOne({ code: monthData.code });
      if (!exists) {
        const month = await PlanningMonth.create(monthData);
        createdMonths.push(month);
        console.log(`✅ Created planning month: ${monthData.name}`);
      } else {
        createdMonths.push(exists);
      }
    }

    // Open months for admin user
    for (const month of createdMonths) {
      const exists = await UserMonthOpen.findOne({
        userId: adminUser._id,
        monthId: month._id,
      });
      if (!exists) {
        await UserMonthOpen.create({
          userId: adminUser._id,
          monthId: month._id,
        });
        console.log(`✅ Opened month ${month.name} for admin user`);
      }
    }

    // Create sample fuel transactions
    if (fuelCategory && createdMonths.length > 0) {
      const fuelTransactions = [
        {
          userId: adminUser._id,
          siteId: headquarters._id,
          monthId: createdMonths[0]._id,
          categoryId: fuelCategory._id,
          litres: 45.5,
          amount: 650.75,
          date: new Date(`${currentYear}-01-15`),
          notes: "Monthly fuel for site vehicle",
        },
        {
          userId: adminUser._id,
          siteId: headOffice ? headOffice._id : headquarters._id,
          monthId: createdMonths[0]._id,
          categoryId: fuelCategory._id,
          litres: 32.8,
          amount: 469.12,
          date: new Date(`${currentYear}-01-20`),
          notes: "Emergency fuel purchase",
        },
      ];

      for (const txnData of fuelTransactions) {
        const exists = await TransactionFuel.findOne({
          userId: txnData.userId,
          monthId: txnData.monthId,
          date: txnData.date,
        });
        if (!exists) {
          await TransactionFuel.create(txnData);
          console.log(`✅ Created fuel transaction: ${txnData.litres}L`);
        }
      }
    }

    // Create sample allowance transactions
    if (createdMonths.length > 0) {
      const allowanceTransactions = [
        {
          userId: adminUser._id,
          siteId: headquarters._id,
          monthId: createdMonths[0]._id,
          route: "Home to Headquarters",
          distance: 25.5,
          tripsPerWeek: 5,
          frequency: "weekly",
          amount: 2040.0, // 25.5km × 5 trips × 4 weeks × R4/km
          notes: "Daily commute allowance",
        },
        {
          userId: adminUser._id,
          siteId: headOffice ? headOffice._id : headquarters._id,
          monthId: createdMonths[1]._id,
          route: "Headquarters to Head Office",
          distance: 15.2,
          tripsPerWeek: 2,
          frequency: "weekly",
          amount: 486.4, // 15.2km × 2 trips × 4 weeks × R4/km
          notes: "Weekly meetings travel",
        },
      ];

      for (const txnData of allowanceTransactions) {
        const exists = await TransactionAllowance.findOne({
          userId: txnData.userId,
          monthId: txnData.monthId,
          route: txnData.route,
        });
        if (!exists) {
          await TransactionAllowance.create(txnData);
          console.log(`✅ Created allowance transaction: ${txnData.route}`);
        }
      }
    }

    // Create sample other transactions
    if (otherCategory && createdMonths.length > 0) {
      const otherTransactions = [
        {
          userId: adminUser._id,
          siteId: headquarters._id,
          monthId: createdMonths[0]._id,
          categoryId: otherCategory._id,
          amount: 150.0,
          description: "Office supplies and stationery",
          date: new Date(`${currentYear}-01-10`),
        },
        {
          userId: adminUser._id,
          siteId: headquarters._id,
          monthId: createdMonths[1]._id,
          categoryId: otherCategory._id,
          amount: 75.5,
          description: "Parking fees for month",
          date: new Date(`${currentYear}-02-01`),
        },
      ];

      for (const txnData of otherTransactions) {
        const exists = await TransactionOther.findOne({
          userId: txnData.userId,
          monthId: txnData.monthId,
          description: txnData.description,
        });
        if (!exists) {
          await TransactionOther.create(txnData);
          console.log(`✅ Created other transaction: ${txnData.description}`);
        }
      }
    }

    console.log("✅ Planning data seeding completed");
  } catch (error) {
    console.error("❌ Error seeding planning data:", error);
  }
};

export default seedPlanningData;
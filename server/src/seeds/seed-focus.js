import mongoose from "mongoose";
import Interviewee from "../models/Interviewee.js";
import User from "../models/User.js";
import Site from "../models/Site.js";
import { FilesService } from "../services/files.service.js";

/**
 * Seed focus interviews with sample data
 */
export const seedFocusInterviewees = async () => {
  try {
    console.log("🌱 Seeding focus interviews data...");

    // Get admin user and sites for references
    const adminUser = await User.findOne({ email: "admin@example.com" });
    const sites = await Site.find().limit(3);

    if (!adminUser) {
      console.log("❌ Admin user not found. Please seed users first.");
      return;
    }

    if (sites.length === 0) {
      console.log("❌ No sites found. Please seed sites first.");
      return;
    }

    // Clear existing interviewees (optional - comment out to keep existing data)
    await Interviewee.deleteMany({});
    console.log("🧹 Cleared existing interviewees");

    const sampleInterviewees = [
      // Site 1 - Headquarters
      {
        preferredName: "John",
        firstName: "John",
        lastName: "Smith",
        initials: "JS",
        language: "English",
        jobDescription: "Senior Software Developer",
        employmentDate: new Date("2020-03-15"),
        email: "john.smith@example.com",
        mobile: "+1-555-0101",
        familyMembers: [
          {
            relationship: "Spouse",
            name: "Mary Smith",
            age: 32,
            occupation: "Teacher",
          },
          {
            relationship: "Child",
            name: "Emily Smith",
            age: 6,
            occupation: "Student",
          },
        ],
        education: [
          {
            institution: "Tech University",
            qualification: "Bachelor of Computer Science",
            yearCompleted: 2015,
            fieldOfStudy: "Computer Science",
          },
          {
            institution: "Code Academy",
            qualification: "Advanced Web Development",
            yearCompleted: 2016,
            fieldOfStudy: "Web Technologies",
          },
        ],
        physicalCharacteristics: {
          height: "180cm",
          build: "Athletic",
          distinguishingFeatures: ["Glasses", "Beard"],
          healthConsiderations: "None",
        },
        characteristics:
          "Analytical, detail-oriented, team player, excellent problem-solving skills",
        facts: [
          "Loves hiking and photography",
          "Volunteers at local coding bootcamp",
          "Speaks fluent Spanish",
        ],
        behaviors: [
          "Punctual and methodical approach to problem-solving",
          "Collaborative team member",
          "Proactive in learning new technologies",
        ],
        passions: [
          "Open source contributions",
          "Mentoring junior developers",
          "Photography and outdoor activities",
        ],
        employmentHistory: [
          {
            employer: "Tech Solutions Inc",
            position: "Junior Developer",
            startDate: new Date("2015-07-01"),
            endDate: new Date("2018-06-30"),
            description: "Full-stack web development",
          },
          {
            employer: "Digital Innovations",
            position: "Mid-level Developer",
            startDate: new Date("2018-07-01"),
            endDate: new Date("2020-02-28"),
            description: "Backend systems and API development",
          },
        ],
        interviewedDate: new Date("2024-01-15"),
        interviewedBy: adminUser._id,
        site: sites[0]._id,
        createdBy: adminUser._id,
      },

      // Site 1 - Headquarters
      {
        preferredName: "Sarah",
        firstName: "Sarah",
        lastName: "Johnson",
        initials: "SJ",
        language: "English",
        jobDescription: "UX Design Lead",
        employmentDate: new Date("2019-08-22"),
        email: "sarah.johnson@example.com",
        mobile: "+1-555-0102",
        familyMembers: [
          {
            relationship: "Spouse",
            name: "David Chen",
            age: 35,
            occupation: "Architect",
          },
        ],
        education: [
          {
            institution: "Design Institute",
            qualification: "Bachelor of Design",
            yearCompleted: 2014,
            fieldOfStudy: "User Experience Design",
          },
          {
            institution: "Art College",
            qualification: "Diploma in Graphic Design",
            yearCompleted: 2012,
            fieldOfStudy: "Visual Communication",
          },
        ],
        physicalCharacteristics: {
          height: "165cm",
          build: "Slim",
          distinguishingFeatures: ["Red hair", "Green eyes"],
          healthConsiderations: "Vegetarian",
        },
        characteristics:
          "Creative, empathetic, excellent communicator, user-focused",
        facts: [
          "Former graphic designer",
          "Speaks 3 languages fluently",
          "Exhibition artist in college",
        ],
        behaviors: [
          "Collaborative design approach",
          "Excellent presentation skills",
          "User research advocate",
        ],
        passions: [
          "Accessibility in design",
          "User research methodologies",
          "Painting and illustration",
        ],
        employmentHistory: [
          {
            employer: "Creative Studio",
            position: "Graphic Designer",
            startDate: new Date("2014-09-01"),
            endDate: new Date("2017-08-31"),
            description: "Brand identity and print design",
          },
          {
            employer: "Digital Agency",
            position: "UX Designer",
            startDate: new Date("2017-09-01"),
            endDate: new Date("2019-07-31"),
            description: "User research and interface design",
          },
        ],
        interviewedDate: new Date("2024-01-20"),
        interviewedBy: adminUser._id,
        site: sites[0]._id,
        createdBy: adminUser._id,
      },

      // Site 2 - Head Office
      {
        preferredName: "Mike",
        firstName: "Michael",
        lastName: "Brown",
        initials: "MB",
        language: "English",
        jobDescription: "Operations Manager",
        employmentDate: new Date("2018-11-10"),
        email: "mike.brown@example.com",
        mobile: "+1-555-0103",
        familyMembers: [
          {
            relationship: "Spouse",
            name: "Lisa Brown",
            age: 38,
            occupation: "Nurse",
          },
          {
            relationship: "Child",
            name: "James Brown",
            age: 8,
            occupation: "Student",
          },
          {
            relationship: "Child",
            name: "Sophia Brown",
            age: 5,
            occupation: "Student",
          },
        ],
        education: [
          {
            institution: "Business School",
            qualification: "MBA",
            yearCompleted: 2015,
            fieldOfStudy: "Business Administration",
          },
          {
            institution: "State University",
            qualification: "Bachelor of Commerce",
            yearCompleted: 2010,
            fieldOfStudy: "Business Management",
          },
        ],
        physicalCharacteristics: {
          height: "175cm",
          build: "Average",
          distinguishingFeatures: ["Bald", "Blue eyes"],
          healthConsiderations: "Regular exercise",
        },
        characteristics:
          "Strategic thinker, organized, excellent leadership skills",
        facts: [
          "Former military officer",
          "Black belt in karate",
          "Community sports coach",
        ],
        behaviors: [
          "Structured approach to problem-solving",
          "Calm under pressure",
          "Excellent team motivator",
        ],
        passions: [
          "Process optimization",
          "Team development",
          "Martial arts and fitness",
        ],
        employmentHistory: [
          {
            employer: "Logistics Corp",
            position: "Operations Supervisor",
            startDate: new Date("2015-03-01"),
            endDate: new Date("2018-10-31"),
            description: "Warehouse operations and team management",
          },
        ],
        interviewedDate: new Date("2024-02-05"),
        interviewedBy: adminUser._id,
        site: sites[1]._id,
        createdBy: adminUser._id,
      },

      // Site 2 - Head Office (Birthday in December)
      {
        preferredName: "Emma",
        firstName: "Emma",
        lastName: "Davis",
        initials: "ED",
        language: "English",
        jobDescription: "Marketing Specialist",
        employmentDate: new Date("2021-12-15"),
        email: "emma.davis@example.com",
        mobile: "+1-555-0104",
        familyMembers: [],
        education: [
          {
            institution: "Marketing College",
            qualification: "Bachelor of Marketing",
            yearCompleted: 2020,
            fieldOfStudy: "Digital Marketing",
          },
        ],
        physicalCharacteristics: {
          height: "170cm",
          build: "Average",
          distinguishingFeatures: ["Long brown hair", "Dimples"],
          healthConsiderations: "None",
        },
        characteristics: "Creative, data-driven, excellent copywriting skills",
        facts: [
          "Travel blogger with 10k followers",
          "Former exchange student in Japan",
          "Certified Google Ads specialist",
        ],
        behaviors: [
          "Data-driven decision making",
          "Creative campaign development",
          "Strong analytical skills",
        ],
        passions: [
          "Digital marketing trends",
          "Content creation",
          "Travel and cultural experiences",
        ],
        employmentHistory: [
          {
            employer: "Startup Ventures",
            position: "Marketing Intern",
            startDate: new Date("2020-07-01"),
            endDate: new Date("2021-11-30"),
            description: "Social media management and content creation",
          },
        ],
        interviewedDate: new Date("2024-02-10"),
        interviewedBy: adminUser._id,
        site: sites[1]._id,
        createdBy: adminUser._id,
      },

      // Site 3 - Different site for variety
      {
        preferredName: "Alex",
        firstName: "Alexander",
        lastName: "Wilson",
        initials: "AW",
        language: "English",
        jobDescription: "Data Analyst",
        employmentDate: new Date("2019-06-20"),
        email: "alex.wilson@example.com",
        mobile: "+1-555-0105",
        familyMembers: [
          {
            relationship: "Spouse",
            name: "Rachel Wilson",
            age: 29,
            occupation: "Data Scientist",
          },
        ],
        education: [
          {
            institution: "Tech Institute",
            qualification: "Master of Data Science",
            yearCompleted: 2019,
            fieldOfStudy: "Data Analytics",
          },
          {
            institution: "State College",
            qualification: "Bachelor of Statistics",
            yearCompleted: 2017,
            fieldOfStudy: "Statistical Analysis",
          },
        ],
        physicalCharacteristics: {
          height: "182cm",
          build: "Slim",
          distinguishingFeatures: ["Glasses", "Short beard"],
          healthConsiderations: "Lactose intolerant",
        },
        characteristics:
          "Analytical, meticulous, strong statistical background",
        facts: [
          "Competitive chess player",
          "Open data advocate",
          "Python programming expert",
        ],
        behaviors: [
          "Thorough data validation",
          "Clear data visualization",
          "Methodical analysis approach",
        ],
        passions: [
          "Data visualization",
          "Machine learning",
          "Chess and strategy games",
        ],
        employmentHistory: [
          {
            employer: "Research Institute",
            position: "Research Assistant",
            startDate: new Date("2017-08-01"),
            endDate: new Date("2019-05-31"),
            description: "Data collection and statistical analysis",
          },
        ],
        interviewedDate: new Date("2024-01-25"),
        interviewedBy: adminUser._id,
        site: sites[2]?._id || sites[0]._id,
        createdBy: adminUser._id,
      },
    ];

    // Insert sample interviewees
    const createdInterviewees =
      await Interviewee.insertMany(sampleInterviewees);
    console.log(`✅ Created ${createdInterviewees.length} sample interviewees`);

    // Log sample data for testing
    console.log("\n📊 Sample Interviewees Created:");
    createdInterviewees.forEach((interviewee) => {
      console.log(
        `   - ${interviewee.preferredName} ${interviewee.lastName} (${interviewee.jobDescription})`
      );
    });

    console.log("\n🎯 Testing Notes:");
    console.log("   • John Smith - March birthday (month 3)");
    console.log("   • Emma Davis - December birthday (month 12)");
    console.log("   • Multiple sites for testing site filtering");
    console.log("   • Varied family structures and education backgrounds");
    console.log("   • Diverse characteristics and employment histories");

    return createdInterviewees;
  } catch (error) {
    console.error("❌ Error seeding focus interviews:", error);
    throw error;
  }
};

// Run if called directly
if (import.meta.url === `file://${process.argv[1]}`) {
  import("../config/db.js").then(() => {
    seedFocusInterviewees()
      .then(() => {
        console.log("🎉 Focus interviews seeding completed!");
        process.exit(0);
      })
      .catch((error) => {
        console.error("💥 Seeding failed:", error);
        process.exit(1);
      });
  });
}

export default seedFocusInterviewees;

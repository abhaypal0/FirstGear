
import "dotenv/config";
import mongoose from "mongoose";
import courseModel from "../models/course.model.js";

const courses = [
  {
    name: "Two-Wheeler",
    description:
      "Scooter training with practical lessons and road signs class.",

    vehicleType: "scooter",
    pricingType: "package",
    price: 3500,
    lessonCount: 10,
    durationMins: 30,
    simulatorSessions: 0,

    includesHomePickup: false,
    includesTheory: false,
    includesRoadSignsClass: true,
    includesRtoAssistance: false,
    includesTestDayVehicle: false,
    requiresDrivingLicence: false,

    extraLessonRate: 450,
    isActive: true,
  },

  {
    name: "Car Learner",
    description:
      "Dual-control car training with home pickup, theory and simulator sessions.",

    vehicleType: "car",
    pricingType: "package",
    price: 7500,
    lessonCount: 20,
    durationMins: 45,
    simulatorSessions: 4,

    includesHomePickup: true,
    includesTheory: true,
    includesRoadSignsClass: false,
    includesRtoAssistance: false,
    includesTestDayVehicle: false,
    requiresDrivingLicence: false,

    extraLessonRate: 450,
    isActive: true,
  },

  {
    name: "Car + Licence",
    description:
      "Complete car training with RTO documentation, test booking and test-day vehicle.",

    vehicleType: "car",
    pricingType: "package",
    price: 10500,
    lessonCount: 20,
    durationMins: 45,
    simulatorSessions: 4,

    includesHomePickup: true,
    includesTheory: true,
    includesRoadSignsClass: false,
    includesRtoAssistance: true,
    includesTestDayVehicle: true,
    requiresDrivingLicence: false,

    extraLessonRate: 450,
    isActive: true,
  },

  {
    name: "Refresher",
    description:
      "Individual driving lessons for existing driving licence holders.",

    vehicleType: "car",
    pricingType: "per_lesson",
    price: 700,
    lessonCount: 1,
    durationMins: 60,
    simulatorSessions: 0,

    includesHomePickup: false,
    includesTheory: false,
    includesRoadSignsClass: false,
    includesRtoAssistance: false,
    includesTestDayVehicle: false,
    requiresDrivingLicence: true,

    extraLessonRate: 700,
    isActive: true,
  },
];

const seedCourses = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);

    console.log("MongoDB connected");

    for (const course of courses) {
      const result = await courseModel.updateOne(
        { name: course.name },
        { $setOnInsert: course },
        {
          upsert: true,
          runValidators: true,
          setDefaultsOnInsert: true,
        }
      );

      if (result.upsertedCount > 0) {
        console.log(`${course.name} created`);
      } else {
        console.log(`${course.name} already exists`);
      }
    }

    console.log("Course seeding completed");

  } catch (error) {
    console.error("Seeding failed:", error.message);
    process.exitCode = 1;

  } finally {
    await mongoose.disconnect();
  }
};

seedCourses();

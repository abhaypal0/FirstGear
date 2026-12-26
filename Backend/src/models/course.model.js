
import mongoose from "mongoose";

const courseSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      unique: true,
    },

    description: {
      type: String,
      trim: true,
      default: "",
    },

    vehicleType: {
      type: String,
      enum: ["car", "scooter"],
      required: true,
    },

    pricingType: {
      type: String,
      enum: ["package", "per_lesson"],
      default: "package",
    },

    price: {
      type: Number,
      required: true,
      min: 0,
    },

    lessonCount: {
      type: Number,
      required: true,
      min: 1,
      validate: Number.isInteger,
    },

    durationMins: {
      type: Number,
      required: true,
      enum: [30, 45, 60],
    },

    simulatorSessions: {
      type: Number,
      default: 0,
      min: 0,
      validate: Number.isInteger,
    },

    includesHomePickup: {
      type: Boolean,
      default: false,
    },

    includesTheory: {
      type: Boolean,
      default: false,
    },

    includesRoadSignsClass: {
      type: Boolean,
      default: false,
    },

    includesRtoAssistance: {
      type: Boolean,
      default: false,
    },

    includesTestDayVehicle: {
      type: Boolean,
      default: false,
    },

    requiresDrivingLicence: {
      type: Boolean,
      default: false,
    },

    govtRtoFee: {
      type: Number,
      default: 0,
      min: 0,
    },

    extraLessonRate: {
      type: Number,
      default: 450,
      min: 0,
    },

    isActive: {
      type: Boolean,
      default: true,
    },

    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
  },
  {
    timestamps: true,
  }
);

const courseModel = mongoose.model("Course", courseSchema);

export default courseModel;

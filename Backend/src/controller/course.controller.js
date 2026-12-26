
import courseModel from "../models/course.model.js";
import mongoose from "mongoose";

// ================= CREATE COURSE =================

export const createCourse = async (req, res) => {
  try {
    const {
      name,
      description,
      vehicleType,
      pricingType,
      price,
      lessonCount,
      durationMins,
      simulatorSessions,
      includesHomePickup,
      includesTheory,
      includesRoadSignsClass,
      includesRtoAssistance,
      includesTestDayVehicle,
      requiresDrivingLicence,
      govtRtoFee,
      extraLessonRate,
    } = req.body;

    if (
      typeof name !== "string" ||
      !name.trim() ||
      !vehicleType ||
      price == null ||
      lessonCount == null ||
      durationMins == null
    ) {
      return res.status(400).json({
        message: "Required fields are missing",
        success: false,
      });
    }

    const existingCourse = await courseModel.findOne({
      name: name.trim(),
    });

    if (existingCourse) {
      return res.status(409).json({
        message: "Course already exists",
        success: false,
      });
    }

    const course = await courseModel.create({
      name: name.trim(),
      description,
      vehicleType,
      pricingType,
      price,
      lessonCount,
      durationMins,
      simulatorSessions,
      includesHomePickup,
      includesTheory,
      includesRoadSignsClass,
      includesRtoAssistance,
      includesTestDayVehicle,
      requiresDrivingLicence,
      govtRtoFee,
      extraLessonRate,
      createdBy: req.user.id,
    });

    return res.status(201).json({
      message: "Course created successfully",
      success: true,
      course,
    });

  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        message: "Course already exists",
        success: false,
      });
    }

    if (
      error.name === "ValidationError" ||
      error.name === "CastError"
    ) {
      return res.status(400).json({
        message: error.message,
        success: false,
      });
    }

    console.error("Create Course Error:", error.message);

    return res.status(500).json({
      message: "Failed to create course",
      success: false,
    });
  }
};


// ================= GET ALL ACTIVE COURSES =================

export const getAllCourses = async (req, res) => {
  try {
    const courses = await courseModel
      .find({ isActive: true })
      .sort({ price: 1 });

    return res.status(200).json({
      message: "Courses fetched successfully",
      success: true,
      totalCourses: courses.length,
      courses,
    });

  } catch (error) {
    console.error("Get Courses Error:", error.message);

    return res.status(500).json({
      message: "Failed to fetch courses",
      success: false,
    });
  }
};


// ================= GET ALL COURSES FOR ADMIN =================

export const getAdminCourses = async (req, res) => {
  try {
    const courses = await courseModel
      .find()
      .sort({ createdAt: -1 });

    return res.status(200).json({
      message: "Courses fetched successfully",
      success: true,
      totalCourses: courses.length,
      courses,
    });

  } catch (error) {
    console.error("Admin Courses Error:", error.message);

    return res.status(500).json({
      message: "Failed to fetch courses",
      success: false,
    });
  }
};


// ================= GET SINGLE COURSE =================

export const getCourseById = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        message: "Invalid course ID",
        success: false,
      });
    }

    const course = await courseModel.findOne({
      _id: id,
      isActive: true,
    });

    if (!course) {
      return res.status(404).json({
        message: "Course not found",
        success: false,
      });
    }

    return res.status(200).json({
      message: "Course fetched successfully",
      success: true,
      course,
    });

  } catch (error) {
    console.error("Get Course Error:", error.message);

    return res.status(500).json({
      message: "Failed to fetch course",
      success: false,
    });
  }
};


// ================= UPDATE COURSE =================

export const updateCourse = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        message: "Invalid course ID",
        success: false,
      });
    }

    const allowedFields = [
      "name",
      "description",
      "vehicleType",
      "pricingType",
      "price",
      "lessonCount",
      "durationMins",
      "simulatorSessions",
      "includesHomePickup",
      "includesTheory",
      "includesRoadSignsClass",
      "includesRtoAssistance",
      "includesTestDayVehicle",
      "requiresDrivingLicence",
      "govtRtoFee",
      "extraLessonRate",
    ];

    const updates = {};

    for (const field of allowedFields) {
      if (Object.hasOwn(req.body, field)) {
        updates[field] = req.body[field];
      }
    }

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({
        message: "No valid fields provided",
        success: false,
      });
    }

    const course = await courseModel.findByIdAndUpdate(
      id,
      { $set: updates },
      {
        new: true,
        runValidators: true,
      }
    );

    if (!course) {
      return res.status(404).json({
        message: "Course not found",
        success: false,
      });
    }

    return res.status(200).json({
      message: "Course updated successfully",
      success: true,
      course,
    });

  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        message: "Course name already exists",
        success: false,
      });
    }

    if (
      error.name === "ValidationError" ||
      error.name === "CastError"
    ) {
      return res.status(400).json({
        message: error.message,
        success: false,
      });
    }

    console.error("Update Course Error:", error.message);

    return res.status(500).json({
      message: "Failed to update course",
      success: false,
    });
  }
};


// ================= ACTIVATE / DEACTIVATE COURSE =================

export const updateCourseStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { isActive } = req.body;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        message: "Invalid course ID",
        success: false,
      });
    }

    if (typeof isActive !== "boolean") {
      return res.status(400).json({
        message: "isActive must be a boolean",
        success: false,
      });
    }

    const course = await courseModel.findByIdAndUpdate(
      id,
      { $set: { isActive } },
      {
        new: true,
        runValidators: true,
      }
    );

    if (!course) {
      return res.status(404).json({
        message: "Course not found",
        success: false,
      });
    }

    return res.status(200).json({
      message: isActive
        ? "Course activated successfully"
        : "Course deactivated successfully",
      success: true,
      course,
    });

  } catch (error) {
    console.error("Course Status Error:", error.message);

    return res.status(500).json({
      message: "Failed to update course status",
      success: false,
    });
  }
};


import mongoose from "mongoose";
import validator from "validator";
import leadModel from "../models/lead.model.js";
import courseModel from "../models/course.model.js";
import userModel from "../models/user.model.js";

// ================= CONSTANTS =================

const leadStatuses = [
  "new",
  "contacted",
  "trial_scheduled",
  "interested",
  "converted",
  "lost",
];

const leadSources = [
  "walk_in",
  "whatsapp",
  "phone_call",
  "website",
  "referral",
  "other",
];

const priorities = ["low", "medium", "high"];

const escapeRegex = (value) =>
  value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");


// ================= ERROR HANDLER =================

const handleError = (res, error, message) => {
  console.error(message, error.message);

  if (
    error.name === "ValidationError" ||
    error.name === "CastError"
  ) {
    return res.status(400).json({
      message: error.message,
      success: false,
    });
  }

  return res.status(500).json({
    message,
    success: false,
  });
};


// ================= CREATE LEAD =================

export const createLead = async (req, res) => {
  try {
    const {
      name,
      phone,
      email,
      address,
      source,
      interestedCourse,
      priority,
      nextFollowUp,
    } = req.body;

    if (
      typeof name !== "string" ||
      !name.trim() ||
      typeof phone !== "string" ||
      !source
    ) {
      return res.status(400).json({
        message: "Name, phone and source are required",
        success: false,
      });
    }

    if (!/^[6-9]\d{9}$/.test(phone)) {
      return res.status(400).json({
        message: "Invalid phone number",
        success: false,
      });
    }

    if (!leadSources.includes(source)) {
      return res.status(400).json({
        message: "Invalid lead source",
        success: false,
      });
    }

    if (
      email &&
      (typeof email !== "string" ||
        !validator.isEmail(email))
    ) {
      return res.status(400).json({
        message: "Invalid email address",
        success: false,
      });
    }

    if (interestedCourse) {
      if (!mongoose.isValidObjectId(interestedCourse)) {
        return res.status(400).json({
          message: "Invalid course ID",
          success: false,
        });
      }

      const course = await courseModel.findOne({
        _id: interestedCourse,
        isActive: true,
      });

      if (!course) {
        return res.status(404).json({
          message: "Active course not found",
          success: false,
        });
      }
    }

    const lead = await leadModel.create({
      name,
      phone,
      email,
      address,
      source,
      interestedCourse,
      priority,
      nextFollowUp,
      status: "new",
      createdBy: req.user.id,
    });

    return res.status(201).json({
      message: "Lead created successfully",
      success: true,
      lead,
    });

  } catch (error) {
    return handleError(
      res,
      error,
      "Failed to create lead"
    );
  }
};


// ================= GET ALL LEADS =================

export const getAllLeads = async (req, res) => {
  try {
    const {
      search,
      status,
      source,
      priority,
      assignedTo,
    } = req.query;

    const page = Math.max(
      1,
      parseInt(req.query.page, 10) || 1
    );

    const limit = Math.min(
      100,
      Math.max(1, parseInt(req.query.limit, 10) || 10)
    );

    const skip = (page - 1) * limit;

    const filter = {};

    // Search by name, phone or email

    if (typeof search === "string" && search.trim()) {
      const regex = new RegExp(
        escapeRegex(search.trim().slice(0, 100)),
        "i"
      );

      filter.$or = [
        { name: regex },
        { phone: regex },
        { email: regex },
      ];
    }

    // Filters

    if (status) {
      if (!leadStatuses.includes(status)) {
        return res.status(400).json({
          message: "Invalid status filter",
          success: false,
        });
      }

      filter.status = status;
    }

    if (source) {
      if (!leadSources.includes(source)) {
        return res.status(400).json({
          message: "Invalid source filter",
          success: false,
        });
      }

      filter.source = source;
    }

    if (priority) {
      if (!priorities.includes(priority)) {
        return res.status(400).json({
          message: "Invalid priority filter",
          success: false,
        });
      }

      filter.priority = priority;
    }

    if (assignedTo) {
      if (!mongoose.isValidObjectId(assignedTo)) {
        return res.status(400).json({
          message: "Invalid assigned user ID",
          success: false,
        });
      }

      filter.assignedTo = assignedTo;
    }

    const [leads, totalLeads] = await Promise.all([
      leadModel
        .find(filter)
        .populate("interestedCourse", "name price")
        .populate("assignedTo", "name email role")
        .populate("createdBy", "name role")
        .select("-notes")
        .sort({ createdAt: -1, _id: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),

      leadModel.countDocuments(filter),
    ]);

    return res.status(200).json({
      message: "Leads fetched successfully",
      success: true,
      leads,

      pagination: {
        totalLeads,
        currentPage: page,
        totalPages: Math.ceil(totalLeads / limit),
        limit,
      },
    });

  } catch (error) {
    return handleError(
      res,
      error,
      "Failed to fetch leads"
    );
  }
};


// ================= GET SINGLE LEAD =================

export const getLeadById = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        message: "Invalid lead ID",
        success: false,
      });
    }

    const lead = await leadModel
      .findById(id)
      .populate("interestedCourse")
      .populate("assignedTo", "name email role")
      .populate("createdBy", "name role")
      .populate("notes.addedBy", "name role")
      .populate("convertedLearner", "name email phone");

    if (!lead) {
      return res.status(404).json({
        message: "Lead not found",
        success: false,
      });
    }

    return res.status(200).json({
      message: "Lead fetched successfully",
      success: true,
      lead,
    });

  } catch (error) {
    return handleError(
      res,
      error,
      "Failed to fetch lead"
    );
  }
};


// ================= UPDATE LEAD =================

export const updateLead = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        message: "Invalid lead ID",
        success: false,
      });
    }

    const allowedFields = [
      "name",
      "phone",
      "email",
      "address",
      "source",
      "interestedCourse",
      "priority",
      "nextFollowUp",
    ];

    const updates = {};

    for (const field of allowedFields) {
      if (Object.hasOwn(req.body, field)) {
        updates[field] = req.body[field];
      }
    }

    if (!Object.keys(updates).length) {
      return res.status(400).json({
        message: "No valid fields provided",
        success: false,
      });
    }

    if (
      updates.email &&
      (typeof updates.email !== "string" ||
        !validator.isEmail(updates.email))
    ) {
      return res.status(400).json({
        message: "Invalid email address",
        success: false,
      });
    }

    if (updates.interestedCourse) {
      if (!mongoose.isValidObjectId(updates.interestedCourse)) {
        return res.status(400).json({
          message: "Invalid course ID",
          success: false,
        });
      }

      const course = await courseModel.findOne({
        _id: updates.interestedCourse,
        isActive: true,
      });

      if (!course) {
        return res.status(404).json({
          message: "Active course not found",
          success: false,
        });
      }
    }

    const lead = await leadModel.findOneAndUpdate(
      {
        _id: id,
        status: { $ne: "converted" },
      },
      { $set: updates },
      {
        new: true,
        runValidators: true,
      }
    );

    if (!lead) {
      return res.status(404).json({
        message: "Lead not found or already converted",
        success: false,
      });
    }

    return res.status(200).json({
      message: "Lead updated successfully",
      success: true,
      lead,
    });

  } catch (error) {
    return handleError(
      res,
      error,
      "Failed to update lead"
    );
  }
};


// ================= UPDATE LEAD STATUS =================

export const updateLeadStatus = async (req, res) => {
  try {
    const { id } = req.params;

    const {
      status,
      lostReason,
      trialDate,
    } = req.body;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        message: "Invalid lead ID",
        success: false,
      });
    }

    if (!leadStatuses.includes(status)) {
      return res.status(400).json({
        message: "Invalid lead status",
        success: false,
      });
    }

    // Conversion must happen through enrollment API

    if (status === "converted") {
      return res.status(400).json({
        message: "Use the enrollment API to convert a lead",
        success: false,
      });
    }

    const updates = { status };

    if (status === "contacted") {
      updates.lastContactedAt = new Date();
    }

    if (status === "trial_scheduled") {
      const date = new Date(trialDate);

      if (
        !trialDate ||
        Number.isNaN(date.getTime()) ||
        date <= new Date()
      ) {
        return res.status(400).json({
          message: "A valid future trial date is required",
          success: false,
        });
      }

      updates.trialDate = date;
    }

    if (status === "lost") {
      if (
        typeof lostReason !== "string" ||
        !lostReason.trim()
      ) {
        return res.status(400).json({
          message: "Lost reason is required",
          success: false,
        });
      }

      updates.lostReason = lostReason.trim();
      updates.nextFollowUp = null;
    } else {
      updates.lostReason = "";
    }

    const lead = await leadModel.findOneAndUpdate(
      {
        _id: id,
        status: { $ne: "converted" },
      },
      { $set: updates },
      {
        new: true,
        runValidators: true,
      }
    );

    if (!lead) {
      return res.status(404).json({
        message: "Lead not found or already converted",
        success: false,
      });
    }

    return res.status(200).json({
      message: "Lead status updated successfully",
      success: true,
      lead,
    });

  } catch (error) {
    return handleError(
      res,
      error,
      "Failed to update lead status"
    );
  }
};


// ================= ADD LEAD NOTE =================

export const addLeadNote = async (req, res) => {
  try {
    const { id } = req.params;
    const { message } = req.body;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        message: "Invalid lead ID",
        success: false,
      });
    }

    if (
      typeof message !== "string" ||
      !message.trim() ||
      message.trim().length > 2000
    ) {
      return res.status(400).json({
        message: "Note must contain 1 to 2000 characters",
        success: false,
      });
    }

    const lead = await leadModel
      .findByIdAndUpdate(
        id,
        {
          $push: {
            notes: {
              message: message.trim(),
              addedBy: req.user.id,
              createdAt: new Date(),
            },
          },
        },
        {
          new: true,
          runValidators: true,
        }
      )
      .populate("notes.addedBy", "name role");

    if (!lead) {
      return res.status(404).json({
        message: "Lead not found",
        success: false,
      });
    }

    return res.status(200).json({
      message: "Note added successfully",
      success: true,
      lead,
    });

  } catch (error) {
    return handleError(
      res,
      error,
      "Failed to add note"
    );
  }
};


// ================= ASSIGN LEAD =================

export const assignLead = async (req, res) => {
  try {
    const { id } = req.params;
    const { assignedTo } = req.body;

    if (
      !mongoose.isValidObjectId(id) ||
      !mongoose.isValidObjectId(assignedTo)
    ) {
      return res.status(400).json({
        message: "Invalid lead or user ID",
        success: false,
      });
    }

    const staff = await userModel.findOne({
      _id: assignedTo,
      role: { $in: ["owner", "admin"] },
      status: "active",
      verified: true,
    });

    if (!staff) {
      return res.status(404).json({
        message: "Active staff member not found",
        success: false,
      });
    }

    const lead = await leadModel
      .findOneAndUpdate(
        {
          _id: id,
          status: { $nin: ["converted", "lost"] },
        },
        { $set: { assignedTo } },
        { new: true, runValidators: true }
      )
      .populate("assignedTo", "name email role");

    if (!lead) {
      return res.status(404).json({
        message: "Open lead not found",
        success: false,
      });
    }

    return res.status(200).json({
      message: "Lead assigned successfully",
      success: true,
      lead,
    });

  } catch (error) {
    return handleError(
      res,
      error,
      "Failed to assign lead"
    );
  }
};


// ================= GET PENDING FOLLOW-UPS =================

export const getPendingFollowUps = async (req, res) => {
  try {
    const now = new Date();

    const leads = await leadModel
      .find({
        status: {
          $nin: ["converted", "lost"],
        },

        nextFollowUp: {
          $ne: null,
          $lte: now,
        },
      })
      .populate("interestedCourse", "name price")
      .populate("assignedTo", "name email")
      .select("-notes")
      .sort({ nextFollowUp: 1 });

    return res.status(200).json({
      message: "Pending follow-ups fetched successfully",
      success: true,
      totalFollowUps: leads.length,
      leads,
    });

  } catch (error) {
    return handleError(
      res,
      error,
      "Failed to fetch follow-ups"
    );
  }
};


// ================= CRM STATISTICS =================

export const getLeadStats = async (req, res) => {
  try {
    const [result] = await leadModel.aggregate([
      {
        $facet: {
          statusStats: [
            {
              $group: {
                _id: "$status",
                count: { $sum: 1 },
              },
            },
          ],

          sourceStats: [
            {
              $group: {
                _id: "$source",

                totalLeads: { $sum: 1 },

                convertedLeads: {
                  $sum: {
                    $cond: [
                      { $eq: ["$status", "converted"] },
                      1,
                      0,
                    ],
                  },
                },
              },
            },

            {
              $addFields: {
                conversionRate: {
                  $round: [
                    {
                      $multiply: [
                        {
                          $divide: [
                            "$convertedLeads",
                            "$totalLeads",
                          ],
                        },
                        100,
                      ],
                    },
                    2,
                  ],
                },
              },
            },

            { $sort: { totalLeads: -1 } },
          ],

          followUpStats: [
            {
              $match: {
                status: {
                  $nin: ["converted", "lost"],
                },

                nextFollowUp: {
                  $ne: null,
                  $lte: new Date(),
                },
              },
            },

            { $count: "count" },
          ],
        },
      },
    ]);

    const statusCounts = Object.fromEntries(
      leadStatuses.map((status) => [status, 0])
    );

    for (const item of result.statusStats) {
      statusCounts[item._id] = item.count;
    }

    const totalLeads = Object.values(statusCounts)
      .reduce((sum, count) => sum + count, 0);

    const convertedLeads = statusCounts.converted;

    const conversionRate = totalLeads
      ? Number(
          ((convertedLeads / totalLeads) * 100).toFixed(2)
        )
      : 0;

    return res.status(200).json({
      message: "CRM statistics fetched successfully",
      success: true,

      stats: {
        totalLeads,
        newLeads: statusCounts.new,
        contactedLeads: statusCounts.contacted,
        trialScheduled: statusCounts.trial_scheduled,
        interestedLeads: statusCounts.interested,
        convertedLeads,
        lostLeads: statusCounts.lost,

        pendingFollowUps:
          result.followUpStats[0]?.count || 0,

        conversionRate,
        statusCounts,
        sourceStats: result.sourceStats,
      },
    });

  } catch (error) {
    return handleError(
      res,
      error,
      "Failed to fetch CRM statistics"
    );
  }
};

import mongoose from "mongoose";

const slotLockSchema = new mongoose.Schema(
  {
    resourceType: {
      type: String,
      enum: ["learner", "instructor", "vehicle"],
      required: true,
    },

    resourceId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
    },

    slotStart: {
      type: Date,
      required: true,
    },

    lesson: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Lesson",
      required: true,
    },
  },
  {
    timestamps: true,
  },
);

// ================= UNIQUE INDEX =================

slotLockSchema.index(
  {
    resourceType: 1,
    resourceId: 1,
    slotStart: 1,
  },
  {
    unique: true,
  },
);

slotLockSchema.index({
  lesson: 1,
});

const slotLockModel = mongoose.model("SlotLock", slotLockSchema);

export default slotLockModel;

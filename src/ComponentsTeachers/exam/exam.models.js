// import mongoose from "mongoose";
// import { Schema, model, Types } from "mongoose";

// const schema = new Schema({
//   title: String,
//   totalMark: Number,
//   grade: {
//     type: String,
//     required: [true, "please enter grade"],
//     enum: ["1st", "2nd", "3rd"],
//   },
//   groupId: {
//     type: Types.ObjectId,
//     required: [true, "Group is required"],
//     ref: "group",
//   },
//   marksStudent: [
//     {
//       studentId: Types.ObjectId,
//       mark: Number,

//     },
//   ],
//   sessionId: {
//     type: Types.ObjectId,
//     required: [true, "session is required"],
//     ref: "session",
//   },

//   teacherId:
//   {
//     type: Types.ObjectId,
//     required: [true, "studentid is required"],
//     ref: "teacher",
//   },
// });
// export const examSchema = model("exam", schema);

import { Schema, model, Types } from "mongoose";

const studentMarkSchema = new Schema(
  {
    studentId: {
      type: Types.ObjectId,
      ref: "student",
      required: true,
    },
    mark: {
      type: Number,
      required: true,
      min: [0, "Mark cannot be negative"],
    },
  },
  { _id: false }
);

const schema = new Schema(
  {
    title: {
      type: String,
      required: [true, "Exam title is required"],
      trim: true,
      uniqe: true
    },

    totalMark: {
      type: Number,
      required: [true, "Total mark is required"],
      min: [1, "Total mark must be greater than 0"],
    },

    grade: {
      type: String,
      required: [true, "Please enter grade"],
      enum: ["1st", "2nd", "3rd"],
    },

    groupId: {
      type: Types.ObjectId,
      required: true,
      ref: "group",
    },

    studentId: {
      type: [studentMarkSchema],
      default: [], // 🔥 مهم
    },

    sessionId: {
      type: Types.ObjectId,
      required: true,
      ref: "session",
    },

    teacherId: {
      type: Types.ObjectId,
      required: true,
      ref: "teacher",
    },
  },
  { timestamps: true }
);
schema.index({ teacherId: 1, createdAt: -1 });
schema.index({ sessionId: 1, teacherId: 1 }, { unique: true });
// 🔥 Validation: mark <= totalMark
schema.pre("save", function (next) {
  for (const s of this.studentId) {
    if (s.mark > this.totalMark) {
      return next(
        new Error("Student mark cannot exceed total mark")
      );
    }
  }
  next();
});

export const examSchema = model("exam", schema);

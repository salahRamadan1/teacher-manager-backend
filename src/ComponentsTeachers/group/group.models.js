import { Schema, model, Types } from "mongoose";

// Subdocument schema لكل طالب
const studentInfoSchema = new Schema(
  {
    studentId: {
      type: Types.ObjectId,
      ref: "student",   // 🔥 reference للـ student collection
      required: true,
    },

  },
  { _id: false }        // مش محتاج _id لكل subdocument
);

// Schema الرئيسي للجروب
const schema = new Schema(
  {
    place: {
      type: String,
      required: true,
      trim: true,
      minlength: 3,
      maxlength: 50,
    },
    price: {
      type: Number,
      required: [true, "please enter price"],
    },
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 3,
      maxlength: 50,
    },

    grade: {
      type: String,
      required: true,
      enum: ["1st", "2nd", "3rd"],
    },
    time: {
      type: String,
      required: true,
      match: /^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/,
    },
    day: {
      type: String,
      required: true,
      enum: ["Saturday", "Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday"],
    },
    studentIds: {
      type: [studentInfoSchema],   // array من subdocuments
      default: [],
    },
    teacherId: {
      type: Types.ObjectId,
      ref: "teacher",
      required: true,
    },
  },
  { timestamps: true, strictPopulate: false }
);
schema.index({ teacherId: 1, createdAt: -1 });
schema.index({ teacherId: 1, day: 1, time: 1 }); // لأنك بتمنع التكرار (day+time+teacher)
export const groupModel = model("group", schema);
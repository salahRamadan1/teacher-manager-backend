import { Schema, model, Types } from "mongoose";

const studentSchema = new Schema(
  {
    studentId: { type: Types.ObjectId, ref: "student", required: true },
    payment: { type: Number, default: 0 },       // المبلغ اللي دفعه الطالب
    note: { type: String, default: "" },         // ملاحظة عن الطالب في الحصة
  },
  { _id: false }
);

const schema = new Schema({
  description: {
    type: String,
    trim: true,
    minlength: 10,
    maxlength: 500,
  },

  place: { type: String, required: true, trim: true, minlength: 3, maxlength: 50, },
  grade: { type: String, required: [true, "please enter grade"], enum: ["1st", "2nd", "3rd"] },
  groupId: { type: Types.ObjectId, required: [true, "Group is required"], ref: "group" },
  teacherId: { type: Types.ObjectId, required: [true, "teacherId is required"], ref: "teacher" },
  sessionPrice: { type: Number, required: [true, "Please enter session price"] },
  centerPrice: { type: Number, required: [true, "Please enter center price"], default: 10 },
  attendance: [
    {
      studentId: { type: Types.ObjectId, ref: "student", required: true },
      status: { type: String, enum: ["present", "absent"], default: "absent" },
    }
  ],
  presentStudents: { type: [studentSchema], default: [] },
  absentStudents: { type: [studentSchema], default: [] },
  totalCenterPrice: { type: Number, default: 0 },
  totalTeacherPrice: { type: Number, default: 0 },
  examId: { type: Types.ObjectId, ref: "exam" },
}, { timestamps: true });
schema.index({ teacherId: 1, createdAt: -1 });
schema.index({ groupId: 1, createdAt: -1 }); // لتجميعات الجروب
export const sessionSchema = model("session", schema);

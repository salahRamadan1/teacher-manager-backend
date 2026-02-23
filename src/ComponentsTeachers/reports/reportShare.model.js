// modules/reports/reportShare.model.js
import { Schema, model, Types } from "mongoose";

const schema = new Schema(
  {
    token: { type: String, required: true, unique: true, index: true },
    teacherId: { type: Types.ObjectId, ref: "teacher", required: true, index: true },
    studentId: { type: Types.ObjectId, ref: "student", required: true, index: true },
    expiresAt: { type: Date, required: true, index: true },
  },
  { timestamps: true }
);

// ✅ TTL: document هيتحذف تلقائيًا بعد expiresAt
schema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export const ReportShare = model("ReportShare", schema);
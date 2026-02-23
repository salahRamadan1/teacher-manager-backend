// modules/reports/report.controller.js
import crypto from "crypto";
import AppError from "../../utils/HandelError/appError/APPERROR.js";
import { catchAsyncError } from "../../utils/HandelError/catchError/catchError.js";
import { ReportShare } from "./reportShare.model.js";
import { studentSchema } from "../students/students.models.js";
import { normalizeEgyptPhoneToWhatsApp } from "../../utils/normalizeEgyptPhone.js";

export const createStudentReportShare = catchAsyncError(async (req, res, next) => {
  const { id: studentId } = req.params;

  // ✅ student must belong to teacher
  const student = await studentSchema.findOne({ _id: studentId, teacherId: req.user._id }).select("name grade parentPhone");
  if (!student) return next(new AppError("Student not found", 404));

  const token = crypto.randomBytes(24).toString("hex");
  const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24h

  await ReportShare.create({
    token,
    teacherId: req.user._id,
    studentId: student._id,
    expiresAt,
  });

  // ✅ public url (لازم API يكون live)
  const base = process.env.API_PUBLIC_BASE_URL; // مثال: https://your-api.onrender.com
  if (!base) return next(new AppError("API_PUBLIC_BASE_URL missing", 500));

  const publicUrl = `${base}/public/student-report/${token}`;

  // ✅ whatsapp
  const waNumber = normalizeEgyptPhoneToWhatsApp(student.parentPhone);
  const msg = `تقرير الطالب: ${student.name} (الصف: ${student.grade})%0A${publicUrl}`;
  const waUrl = `https://wa.me/${waNumber}?text=${msg}`;

  res.status(200).json({
    status: 200,
    publicUrl,
    waUrl,
  });
});
// modules/reports/report.controller.js (تكملة)
import { generateStudentReportPdf } from "./generateStudentReportPdf.js";

export const getPublicStudentReportPdf = catchAsyncError(async (req, res, next) => {
  const { token } = req.params;

  const share = await ReportShare.findOne({ token });
  if (!share) return next(new AppError("Link is invalid or expired", 404));
  if (share.expiresAt.getTime() < Date.now()) return next(new AppError("Link expired", 410));

  // ✅ جيب بيانات الطالب كاملة + populate
  const student = await studentSchema
    .findById(share.studentId)
    .populate([
      { path: "sessionIds", select: "createdAt place sessionPrice attendance presentStudents absentStudents" },
      { path: "examsIds", select: "title totalMark studentId sessionId createdAt" },
      { path: "groupId", select: "place day time grade" },
      { path: "previousGroupIds", select: "place day time grade" },
    ]);

  if (!student) return next(new AppError("Student not found", 404));

  const doc = generateStudentReportPdf({ student });

  res.setHeader("Content-Type", "application/pdf");
  res.setHeader("Content-Disposition", `inline; filename="student-report-${student._id}.pdf"`);

  doc.pipe(res);
  doc.end();
});
import AppError from "../../utils/HandelError/appError/APPERROR.js"
import { catchAsyncError } from "../../utils/HandelError/catchError/catchError.js"
import { sessionSchema } from "../session/session.models.js";
import { studentSchema } from "../students/students.models.js";
import { examSchema } from "./exam.models.js"

export const createExam = catchAsyncError(async (req, res, next) => {
    // 1️⃣ Check if exam already exists for this session & teacher
    const examExist = await examSchema.findOne({
        sessionId: req.body.sessionId,
        teacherId: req.user._id,
    });

    if (examExist) return next(new AppError("Exam already exists", 409));

    // 2️⃣ Create the exam
    const exam = await examSchema.create({
        ...req.body,
        teacherId: req.user._id,
    });

    // 3️⃣ Get the session and all students in it
    const session = await sessionSchema.findById(req.body.sessionId)
        .populate("presentStudents.studentId")
        .populate("absentStudents.studentId")
        .populate("attendance.studentId");

    if (session) {
        const studentIdsSet = new Set();

        // Collect unique student IDs
        session.presentStudents.forEach((s) => {
            if (s.studentId?._id) studentIdsSet.add(s.studentId._id.toString());
        });

        session.absentStudents.forEach((s) => {
            if (s.studentId?._id) studentIdsSet.add(s.studentId._id.toString());
        });

        session.attendance.forEach((s) => {
            if (s.studentId?._id) studentIdsSet.add(s.studentId._id.toString());
        });

        const studentIds = Array.from(studentIdsSet);

        // 4️⃣ Update all students: add examId to examsIds array
        if (studentIds.length > 0) {
            await studentSchema.updateMany(
                { _id: { $in: studentIds } },
                { $addToSet: { examsIds: exam._id } } // addToSet prevents duplicates
            );
        }

        // 5️⃣ Update the session to store examId
        session.examId = exam._id; // <-- اضف examId هنا
        await session.save();
    }

    // 6️⃣ Respond with the created exam
    res.status(201).json({
        message: "Exam created",
        exam,
    });
});



export const addStudentsToExam = catchAsyncError(async (req, res, next) => {
    const exam = await examSchema.findOne({ _id: req.body.examId, teacherId: req.user._id });
    if (!exam) {
        return next(new AppError("Exam not found", 404));
    }

    for (const s of req.body.students) {
        if (s.mark > exam.totalMark) {
            return next(
                new AppError("Mark exceeds total mark", 400)
            );
        }

        const exists = exam.studentId.find(
            (st) => st.studentId.toString() === s.studentId
        );

        if (!exists) {
            exam.studentId.push(s);
        }
    }

    await exam.save();
    const populatedExam = await examSchema.findById(exam._id).populate({
        path: "studentId.studentId",
        select: "name", // اختار اللي تحب ترجعه
    });
    res.status(200).json({
        message: "Students added successfully",

        populatedExam
    });
});
export const getExamBySession = catchAsyncError(async (req, res, next) => {
    const { sessionId } = req.params;

    // 1️⃣ exam
    const exam = await examSchema
        .findOne({
            sessionId,
            teacherId: req.user._id,
        })
        .populate({
            path: "studentId.studentId",
            select: "name phone",
        });

    if (!exam) {
        return next(new AppError("Exam not found for this session", 404));
    }

    // 2️⃣ session (attendance)
    const session = await sessionSchema
        .findById(sessionId)
        .populate({
            path: "attendance.studentId",
            select: "name phone",
        });

    if (!session) {
        return next(new AppError("Session not found", 404));
    }

    // 3️⃣ map attendance status
    const attendanceMap = new Map();
    session.attendance.forEach((a) => {
        attendanceMap.set(a.studentId._id.toString(), a.status);
    });

    // 4️⃣ merge exam students with attendance
    const studentsWithStatus = exam.studentId.map((s) => ({
        _id: s._id,
        studentId: s.studentId,
        mark: s.mark,
        status: attendanceMap.get(s.studentId._id.toString()) || "absent",
    }));

    // 5️⃣ sort → present first, absent last
    studentsWithStatus.sort((a, b) => {
        if (a.status === "present" && b.status === "absent") return -1;
        if (a.status === "absent" && b.status === "present") return 1;
        return 0;
    });

    res.status(200).json({
        message: "Exam fetched successfully",
        exam: {
            ...exam.toObject(),
            students: studentsWithStatus,
        },
    });
});


export const updateStudentMark = catchAsyncError(async (req, res, next) => {
  const exam = await examSchema.findOne({ _id: req.body.examId, teacherId: req.user._id });
  if (!exam) return next(new AppError("Exam not found", 404));

  const student = exam.studentId.find((s) => s.studentId.toString() === req.body.studentId);
  if (!student) return next(new AppError("Student not found", 404));

  if (req.body.mark > exam.totalMark) return next(new AppError("Invalid mark", 400));

  student.mark = req.body.mark;
  await exam.save();

  // ✅ رجّعه populated تاني
  const populatedExam = await examSchema
    .findById(exam._id)
    .populate("studentId.studentId"); // عدّل مسار populate حسب schema عندك

  res.status(200).json({
    message: "Mark updated",
    exam: populatedExam,
  });
});
export const getExams = catchAsyncError(async (req, res, next) => {
    const exams = await examSchema
        .find({
            teacherId: req.user._id,
            sessionId: req.params.sessionId
        })
        .populate({
            path: "studentId.studentId",
            select: "name phone grade parentPhone"
        })
        .populate("groupId", "place grade") // اختياري لو تحب تجيب بيانات الجروب
        .populate("teacherId", "name email") // اختياري
        .populate("sessionId", "name startDate endDate") // اختياري
        .sort({ createdAt: -1 }); // جديد أولاً
    console.log(exams);

    res.status(200).json({
        message: "Exams fetched successfully",
        exams
    });
});


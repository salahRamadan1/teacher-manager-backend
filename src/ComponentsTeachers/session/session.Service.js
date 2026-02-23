import mongoose from "mongoose"
import AppError from "../../utils/HandelError/appError/APPERROR.js"
import { catchAsyncError } from "../../utils/HandelError/catchError/catchError.js"
import { groupModel } from "../group/group.models.js"
import { sessionSchema } from "./session.models.js"
import { Types } from "mongoose";
import dayjs from "dayjs"
import { studentSchema } from "../students/students.models.js"
import ServiceFuture from "../../utils/factoryServiceFuture/futureService.js"

export const createSession = catchAsyncError(async (req, res, next) => {
    req.body.teacherId = req.user._id;

    const {
        presentStudents = [],
        sessionPrice,
        centerPrice,
        grade,
        groupId,
        place,
        description
    } = req.body;

    // ----------- التأكد لو فيه session لليوم ----------- 
    const startOfDay = dayjs().startOf('day').toDate();
    const endOfDay = dayjs().endOf('day').toDate();

    const existingSession = await sessionSchema.findOne({
        groupId,
        createdAt: { $gte: startOfDay, $lte: endOfDay }
    });

    if (existingSession) {
        return res.status(200).json({
            message: "There is already a session scheduled today. You cannot create another session for the same day",
            sessionId: existingSession._id
        });
    }

    // ----------- جلب الجروب بكل الطلاب ----------- 
    const group = await groupModel.findById(groupId).populate("studentIds.studentId");

    if (!group) return next(new AppError("Group not found", 404));

    // ----------- IDs للطلاب الحاضرين ----------- 
    const presentIds = presentStudents.map(s => s.studentId.toString());

    // ----------- إعداد الطلاب الحاضرين + الغائبين ----------- 
    const studentsData = group.studentIds.map(s => {
        const id = s.studentId._id ? s.studentId._id : s.studentId;

        const presentStudent = presentStudents.find(ps => ps.studentId.toString() === id.toString());

        // قيمة الدفع: لو موجود في presentStudents يبعت الـpayment أو الرقم الموجود عند الطالب نفسه
        const payment = presentStudent?.payment !== undefined
            ? presentStudent.payment
            : s.studentId?.payment || 0;

        const note = presentStudent?.note || "";

        const isPresent = !!presentStudent;

        return {
            studentId: id,
            payment,
            note,
            status: isPresent ? "present" : "absent"
        };
    });

    // ----------- إعداد presentStudents و absentStudents ----------- 
    const updatedPresentStudents = studentsData
        .filter(s => s.status === "present")
        .map(s => ({ studentId: s.studentId, payment: s.payment, note: s.note }));

    const absentStudents = studentsData
        .filter(s => s.status === "absent")
        .map(s => ({ studentId: s.studentId, payment: s.payment, note: s.note }));

    // ----------- إعداد attendance ----------- 
    const attendance = studentsData.map(s => ({ studentId: s.studentId, status: s.status }));

    // ----------- حساب الأرباح ----------- 
    let totalCenterPrice = 0;
    let totalTeacherPrice = 0;

    updatedPresentStudents.forEach(student => {
        let studentCenterPrice = 0;
        let studentTeacherPrice = student.payment || 0;

        if (student.payment >= sessionPrice) {
            studentCenterPrice = centerPrice;
            studentTeacherPrice = student.payment - centerPrice;
        }

        totalCenterPrice += studentCenterPrice;
        totalTeacherPrice += studentTeacherPrice;
    });

    // ----------- إنشاء الحصة ----------- 
    const session = new sessionSchema({
        grade,
        groupId,
        teacherId: req.user._id,
        sessionPrice,
        centerPrice,
        presentStudents: updatedPresentStudents,
        absentStudents,
        attendance,
        totalCenterPrice,
        totalTeacherPrice,
        place,
        description
    });

    await session.save();

    // ----------- إضافة sessionIds لكل طالب ----------- 
    const studentIds = group.studentIds.map(s => s.studentId._id ? s.studentId._id : s.studentId);

    await studentSchema.updateMany(
        { _id: { $in: studentIds } },
        { $addToSet: { sessionIds: session._id } }
    );

    res.status(200).json({
        message: "Session created successfully",
        sessionId: session._id
    });
});

export const updateSessionData = catchAsyncError(async (req, res, next) => {
    const { sessionId } = req.params;
    const teacherId = req.user._id;

    // ----------- 1️⃣ جلب الحصة ----------- 
    const session = await sessionSchema.findById(sessionId);
    if (!session) {
        return next(new AppError("Session not found", 404));
    }

    if (session.teacherId.toString() !== teacherId.toString()) {
        return next(new AppError("Not authorized to update this session", 403));
    }

    // ----------- 2️⃣ تحديث البيانات الأساسية ----------- 
    const updatableFields = ["place", "description", "sessionPrice", "centerPrice"];
    let sessionPriceChanged = false;
    let centerPriceChanged = false;

    updatableFields.forEach(field => {
        if (req.body[field] !== undefined) {
            if (field === "sessionPrice" && req.body[field] !== session.sessionPrice) {
                sessionPriceChanged = true;
            }
            if (field === "centerPrice" && req.body[field] !== session.centerPrice) {
                centerPriceChanged = true;
            }
            session[field] = req.body[field];
        }
    });

    // ----------- 3️⃣ لو السعر اتغير → تحقق وأعد الحساب ----------- 
    if (sessionPriceChanged || centerPriceChanged) {
        // جلب الجروب
        const group = await groupModel.findById(session.groupId);
        if (!group) {
            return next(new AppError("Group not found", 404));
        }

        // ✅ منع إن سعر الحصة يبقى أكبر من سعر الجروب
        if (session.sessionPrice > group.price) {
            return next(
                new AppError(
                    `Session price (${session.sessionPrice}) cannot exceed group price (${group.price})`,
                    400
                )
            );
        }

        // ----------- 4️⃣ إعادة حساب الأرباح ----------- 

        recalcSessionPrices(session);

    }

    // ----------- 5️⃣ حفظ التعديلات ----------- 
    await session.save();

    res.status(200).json({
        message: "Session data updated successfully",
        session
    });
});


export const updateStudentAttendanceOrNote = catchAsyncError(async (req, res, next) => {
    const { sessionId } = req.params;
    const { studentId, note, toggleAttendance } = req.body; // toggleAttendance boolean
    const teacherId = req.user._id;

    // --------- 1️⃣ جلب الحصة ---------
    const session = await sessionSchema.findById(sessionId);
    if (!session) return next(new AppError("Session not found", 404));
    if (session.teacherId.toString() !== teacherId.toString()) {
        return next(new AppError("Not authorized to update this session", 403));
    }

    // --------- 2️⃣ البحث عن الطالب ---------
    const presentIndex = session.presentStudents.findIndex(s => s.studentId.toString() === studentId);
    const absentIndex = session.absentStudents.findIndex(s => s.studentId.toString() === studentId);

    let studentRecord;

    if (presentIndex !== -1) {
        studentRecord = session.presentStudents[presentIndex];
    } else if (absentIndex !== -1) {
        studentRecord = session.absentStudents[absentIndex];
    } else {
        // الطالب جديد → نضيفه حاضر
        studentRecord = {
            studentId,
            payment: 0,
            note: ""
        };
        session.presentStudents.push(studentRecord);
    }

    // --------- 3️⃣ تحديث النوت إذا بعت ---------
    if (note !== undefined) {
        studentRecord.note = note;
    }

    // --------- 4️⃣ تغيير الحضور إذا بعت toggleAttendance ---------
    if (toggleAttendance) {
        if (presentIndex !== -1) {
            // حاضر → غائب
            session.presentStudents.splice(presentIndex, 1);
            session.absentStudents.push(studentRecord);
        } else if (absentIndex !== -1) {
            // غائب → حاضر
            session.absentStudents.splice(absentIndex, 1);
            session.presentStudents.push(studentRecord);
        }
    }

    // --------- 5️⃣ تحديث attendance array ---------
    session.attendance = [
        ...session.presentStudents.map(s => ({ studentId: s.studentId, status: "present" })),
        ...session.absentStudents.map(s => ({ studentId: s.studentId, status: "absent" })),
    ];
    recalcSessionPrices(session);
    await session.save();

    res.status(200).json({
        message: "Student attendance/note updated successfully",
        session
    });
});
export const getOneSession = catchAsyncError(async (req, res, next) => {
    const { sessionId } = req.params;
    const teacherId = req.user._id;

    // ----------- 1️⃣ جلب الحصة ----------- 
    const session = await sessionSchema
        .findOne({ _id: sessionId })
        .populate("presentStudents.studentId", "name grade phone")
        .populate("absentStudents.studentId", "name grade phone")
        .populate("attendance.studentId")
        .populate("groupId", "name grade day time")


    if (!session) {
        return next(new AppError("Session not found", 404));
    }
    console.log(session.teacherId);

    // ----------- 2️⃣ التأكد إن المدرس صاحب الحصة ----------- 
    if (session.teacherId.toString() !== teacherId.toString()) {
        return next(new AppError("Not authorized to view this session", 403));
    }

    res.status(200).json({
        message: "Session fetched successfully",
        session
    });
});

export const deleteSession = catchAsyncError(async (req, res, next) => {
    const { sessionId } = req.params;
    const teacherId = req.user._id;

    // --------- 1️⃣ Find the session ---------
    const session = await sessionSchema.findById(sessionId);
    if (!session) return next(new AppError("Session not found", 404));

    // --------- 2️⃣ Check authorization ---------
    if (session.teacherId.toString() !== teacherId.toString()) {
        return next(new AppError("Not authorized to delete this session", 403));
    }

    // --------- 3️⃣ Collect all student IDs from present & absent ---------
    const studentIds = [
        ...session.presentStudents.map(s => s.studentId.toString()),
        ...session.absentStudents.map(s => s.studentId.toString())
    ];

    // --------- 4️⃣ Remove sessionId AND examId from each student's arrays ---------
    if (studentIds.length > 0) {
        await studentSchema.updateMany(
            { _id: { $in: studentIds } },
            { 
                $pull: { 
                    sessionIds: session._id,
                    examsIds: session.examId // <-- مسح examId المرتبط بالجلسة
                } 
            }
        );
    }

    // --------- 5️⃣ Delete the session ---------
    await sessionSchema.findByIdAndDelete(sessionId);

    res.status(200).json({
        message: "Session deleted successfully",
        groupId: session.groupId
    });
});


export const getSessionsTeacher = catchAsyncError(async (req, res, next) => {

    // 1️⃣ Base query جديد لكل مرة
    const baseQueryForCount = groupModel.find({ teacherId: req.user._id });

    const apiFeaturesForCount = new ServiceFuture(baseQueryForCount, req.query)
        .filter()
        .search();

    const totalSession = await apiFeaturesForCount.mongooseQuery.countDocuments();

    // 2️⃣ Base query جديد لجلب البيانات
    const baseQueryForData = sessionSchema.find({ teacherId: req.user._id })
    const apiFeatures = new ServiceFuture(baseQueryForData, req.query)
        .filter()
        .search()
        .sort()
        .paginate(req.query.limit || 9);

    const session = await apiFeatures.mongooseQuery;

    res.status(200).json({
        message: "Session fetched successfully",
        page: apiFeatures.page,
        limit: apiFeatures.limit,
        totalSession,
        totalPages: Math.ceil(totalSession / apiFeatures.limit),
        results: session.length,
        session,

    });

});
// ==============================
// Get all sessions for a specific group
// ==============================
export const getSessionsByGroup = catchAsyncError(async (req, res, next) => {
    const { groupId } = req.params;

    // 1️⃣ التحقق من وجود groupId
    if (!groupId) {
        return next(new AppError("Group ID is required", 400));
    }

    // 2️⃣ البحث عن الحصص المرتبطة بالجروب
    const sessions = await sessionSchema.find({ groupId }).sort("-createdAt"); // لو عايز تجيب بيانات المدرس

    // 3️⃣ التحقق لو مفيش حصص
    if (!sessions || sessions.length === 0) {
        return res.status(404).json({
            status: "fail",
            message: "No sessions found for this group",
        });
    }

    // 4️⃣ الرد بالحصص
    res.status(200).json({
        message: "Session fetched successfully",
        results: sessions.length,
        session: sessions,
    });
});

const recalcSessionPrices = (session) => {
    let totalCenterPrice = 0;
    let totalTeacherPrice = 0;

    session.presentStudents.forEach(student => {
        let studentCenterPrice = 0;
        let studentTeacherPrice = student.payment || 0;

        // If student paid enough for session
        if (student.payment >= session.sessionPrice) {
            studentCenterPrice = session.centerPrice;
            studentTeacherPrice = student.payment - session.centerPrice;
        }

        totalCenterPrice += studentCenterPrice;
        totalTeacherPrice += studentTeacherPrice;
    });

    session.totalCenterPrice = totalCenterPrice;
    session.totalTeacherPrice = totalTeacherPrice;
};
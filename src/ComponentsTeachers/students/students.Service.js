
import ServiceFuture from "../../utils/factoryServiceFuture/futureService.js"
import AppError from "../../utils/HandelError/appError/APPERROR.js"
import { catchAsyncError } from "../../utils/HandelError/catchError/catchError.js"
import { groupModel } from "../group/group.models.js"
import { studentSchema } from "./students.models.js"
export const createStudent = catchAsyncError(async (req, res, next) => {
    const { phone } = req.body


    const studentExist = await studentSchema.findOne({ phone, teacherId: req.user._id })
    if (studentExist) return next(new AppError('student already exists', 409))
    //create student
    req.body.teacherId = req.user._id
    const student = new studentSchema(req.body)
    await student.save()
    res.status(200).json({ message: "Student created successfully", student })
})
export const getStudents = catchAsyncError(async (req, res) => {
    const { groupId } = req.query; // هنبعت groupId من الفرانت إند

    // 1️⃣ نجيب الطلاب اللي موجودين في الجروب لو groupId موجود
    let excludedStudentIds = [];
    if (groupId) {
        const group = await groupModel.findById(groupId); // افترض ان عندك schema للجروب
        if (group) {
            excludedStudentIds = group.studentIds.map(s => s.studentId.toString());
        }
    }

    // 2️⃣ Base query جديد لكل مرة
    const baseQueryForCount = studentSchema.find({
        teacherId: req.user._id,
        _id: { $nin: excludedStudentIds } // استبعد الطلاب الموجودين بالفعل في الجروب
    });

    const apiFeaturesForCount = new ServiceFuture(baseQueryForCount, req.query)
        .filter()
        .search();

    const totalStudents = await apiFeaturesForCount.mongooseQuery.countDocuments();

    // 3️⃣ Base query جديد لجلب البيانات
    const baseQueryForData = studentSchema.find({
        teacherId: req.user._id,
        _id: { $nin: excludedStudentIds } // استبعد الطلاب الموجودين بالفعل في الجروب
    });
    const apiFeatures = new ServiceFuture(baseQueryForData, req.query)
        .filter()
        .search()
        .sort()
        .paginate(req.query.limit || 9);

    const students = await apiFeatures.mongooseQuery;

    res.status(200).json({
        message: "Students fetched successfully",
        page: apiFeatures.page,
        limit: apiFeatures.limit,
        totalStudents,
        totalPages: Math.ceil(totalStudents / apiFeatures.limit),
        results: students.length,
        students,
    });
});

export const getStudentById = catchAsyncError(async (req, res, next) => {
    // جلب الـ student بالـ id والتأكد إنه تابع للـ teacher الحالي
    const student = await studentSchema
        .findOne({ _id: req.params.id, teacherId: req.user._id })
        .select("name grade phone parentPhone payment"); // اختار الحقول المهمة فقط

    // لو مفيش student مطابق
    if (!student) {
        return next(new AppError("Student not found", 404));
    }

    // إرسال البيانات
    res.status(200).json({
        message: "Student fetched successfully",
        student
    });
});
export const updateStudentId = catchAsyncError(async (req, res, next) => {
    const studentId = req.params.id;
    const teacherId = req.user._id;

    // جلب الطالب والتأكد أنه تابع للـ teacher الحالي
    const student = await studentSchema.findOne({ _id: studentId, teacherId });

    if (!student) {
        return next(new AppError("Student not found", 404));
    }

    // تحديث الحقول الموجودة فقط
    Object.keys(req.body).forEach((key) => {
        student[key] = req.body[key];
    });

    // حفظ التغييرات
    await student.save();

    res.status(200).json({
        message: "Student updated successfully",
        student
    });
});

export const getStudentDetails = catchAsyncError(async (req, res, next) => {
    const { id } = req.params;

    const student = await studentSchema
        .findOne({
            _id: id,
            teacherId: req.user._id, // مهم جداً
        })
        .populate([
            { path: "groupId", select: "place price grade time day" },
            { path: "previousGroupIds", select: "place grade time day" },
            { path: "sessionIds", select: "createdAt place grade sessionPrice centerPrice attendance presentStudents absentStudents totalCenterPrice totalTeacherPrice groupId examId" },
            { path: "examsIds", select: "title totalMark grade groupId studentId sessionId createdAt" },
        ]);

    if (!student) {
        return next(new AppError("Student not found", 404));
    }

    res.status(200).json({
        status: "success",
        student,
    });
});
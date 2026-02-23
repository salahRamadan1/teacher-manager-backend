import mongoose from "mongoose";
import AppError from "../../utils/HandelError/appError/APPERROR.js"
import { catchAsyncError } from "../../utils/HandelError/catchError/catchError.js"
import { groupModel } from "./group.models.js"
import ServiceFuture from "../../utils/factoryServiceFuture/futureService.js";
import { studentSchema } from "../students/students.models.js";

export const createGroup = catchAsyncError(async (req, res, next) => {
    const { place, price, grade, time, day } = req.body;

    const exist = await groupModel.findOne({ time, day, teacherId: req.user.id });
    if (exist) return next(new AppError("Group already exists", 409));
    const group = await groupModel.create({
        ...req.body,
        teacherId: req.user._id,
        studentId: [],
    });
    console.log(req.body);

    res.status(201).json({
        message: "Group created successfully",
        group,
    });
});
// Add Students to Group not use yet 
export const addStudentsToGroup = catchAsyncError(async (req, res, next) => {
    const { groupId, studentIds } = req.body;

    // 1️⃣ جلب الجروب الخاص بالمعلم
    const group = await groupModel.findOne({ _id: groupId, teacherId: req.user._id });
    if (!group) {
        return next(new AppError("Group not found", 404));
    }

    // 2️⃣ تجهيز مصفوفة studentIds للتعامل معها بشكل موحد (string فقط)
    const newStudentIds = studentIds.map(s => (typeof s === "string" ? s : s.studentId));

    // 3️⃣ إزالة الطلاب الموجودين بالفعل في الجروب لتجنب التكرار
    const existingIds = group.studentIds.map(s => s.studentId.toString());
    const filteredIds = newStudentIds.filter(id => !existingIds.includes(id));

    // 4️⃣ إضافة الطلاب الجدد للجروب
    if (filteredIds.length > 0) {
        group.studentIds.push(...filteredIds.map(id => ({ studentId: id })));
        await group.save();

        // 5️⃣ تحديث كل طالب ليحتوي على groupId الجديد
        await studentSchema.updateMany(
            { _id: { $in: filteredIds } },
            { groupId: group._id }
        );
    }

    // 6️⃣ جلب الجروب بعد populate الطلاب والمعلم
    const populatedGroup = await groupModel.findById(group._id)
  
    res.status(200).json({
        message: "Students added successfully",
        populatedGroup
    });
});
// remove Student from Group

export const removeStudentFromGroup = catchAsyncError(async (req, res, next) => {
    const { groupId, studentId } = req.body;

    // 1️⃣ جلب الجروب الخاص بالمعلم
    const group = await groupModel.findOne({
        _id: groupId,
        teacherId: req.user._id
    });

    if (!group) {
        return next(new AppError("Group not found", 404));
    }

    // 2️⃣ التأكد إن الطالب موجود في الجروب
    const studentExists = group.studentIds.some(
        (st) => st.studentId.toString() === studentId
    );

    if (!studentExists) {
        return next(new AppError("Student not found in this group", 404));
    }

    // 3️⃣ إزالة الطالب من الجروب
    group.studentIds = group.studentIds.filter(
        (st) => st.studentId.toString() !== studentId
    );
    await group.save();

    // 4️⃣ مسح الـ groupId عند الطالب نفسه
    await studentSchema.findByIdAndUpdate(studentId, { $unset: { groupId: "" } });
    res.status(200).json({
        message: "Student removed successfully",

    });
});

// Get Single Group by ID
export const getGroupById = catchAsyncError(async (req, res, next) => {
    const group = await groupModel
        .findOne({
            teacherId: req.user._id,
            _id: req.params.groupId
        })
        .populate("studentIds.studentId", "name phone grade parentPhone payment")
    if (!group) return next(new AppError("Group not found", 404));
    res.status(200).json({
        message: "Group fetched successfully",
        group,
    });
});
// update single group
export const updateGroupId = catchAsyncError(async (req, res, next) => {
    const groupId = req.params.id;
    const teacherId = req.user._id;

    // جلب الطالب والتأكد أنه تابع للـ teacher الحالي
    const group = await groupModel.findOne({ _id: groupId, teacherId });

    if (!group) {
        return next(new AppError("group not found", 404));
    }

    // تحديث الحقول الموجودة فقط
    Object.keys(req.body).forEach((key) => {
        group[key] = req.body[key];
    });

    // حفظ التغييرات
    await group.save();

    res.status(200).json({
        message: "group updated successfully",
        group
    });
});

// Get Groups by Teacher
export const getGroupsByTeacher = catchAsyncError(async (req, res, next) => {

    // 1️⃣ Base query جديد لكل مرة
    const baseQueryForCount = groupModel.find({ teacherId: req.user._id });

    const apiFeaturesForCount = new ServiceFuture(baseQueryForCount, req.query)
        .filter()
        .search();

    const totalGroups = await apiFeaturesForCount.mongooseQuery.countDocuments();

    // 2️⃣ Base query جديد لجلب البيانات
    const baseQueryForData = groupModel.find({ teacherId: req.user._id }).populate("studentIds.studentId", "name phone grade parentPhone")
    const apiFeatures = new ServiceFuture(baseQueryForData, req.query)
        .filter()
        .search()
        .sort()
        .paginate(req.query.limit || 9);

    const groups = await apiFeatures.mongooseQuery;

    res.status(200).json({
        message: "Groups fetched successfully",
        page: apiFeatures.page,
        limit: apiFeatures.limit,
        totalGroups,
        totalPages: Math.ceil(totalGroups / apiFeatures.limit),
        results: groups.length,
        groups,

    });

});
export const transferStudentBetweenGroups = catchAsyncError(async (req, res, next) => {
  const { studentId, fromGroupId, toGroupId } = req.body;

  if (fromGroupId === toGroupId) {
    return next(new AppError("Source and target groups cannot be the same", 400));
  }

  const fromGroup = await groupModel.findOne({ _id: fromGroupId, teacherId: req.user._id });
  if (!fromGroup) return next(new AppError("Source group not found", 404));

  const toGroup = await groupModel.findOne({ _id: toGroupId, teacherId: req.user._id });
  if (!toGroup) return next(new AppError("Target group not found", 404));

  const existsInFromGroup = fromGroup.studentIds.some(s => String(s.studentId) === String(studentId));
  if (!existsInFromGroup) return next(new AppError("Student not found in source group", 400));

  const existsInTargetGroup = toGroup.studentIds.some(s => String(s.studentId) === String(studentId));
  if (existsInTargetGroup) return next(new AppError("Student already exists in target group", 400));

  // حذف الطالب من الجروب القديم
  fromGroup.studentIds = fromGroup.studentIds.filter(s => String(s.studentId) !== String(studentId));

  // إضافة الطالب للجروب الجديد
  toGroup.studentIds.push({ studentId });

  // تحديث الطالب
  const student = await studentSchema.findOne({ _id: studentId, teacherId: req.user._id });
  if (!student) return next(new AppError("Student not found", 404));

  if (!student.previousGroupIds) student.previousGroupIds = [];

  // ✅ أضف الجروب القديم للـ previous (بمقارنة صحيحة)
  const alreadyInPrev = student.previousGroupIds.some(id => String(id) === String(fromGroupId));
  if (!alreadyInPrev) student.previousGroupIds.push(fromGroupId);

  // ✅ المهم: تحديث الجروب الحالي
  student.groupId = toGroupId;

  await fromGroup.save();
  await toGroup.save();
  await student.save();

  res.status(200).json({ message: "Student transferred successfully" });
});




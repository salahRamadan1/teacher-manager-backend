// controllers/dashboard.controller.js
import dayjs from "dayjs";
import { catchAsyncError } from "../../utils/HandelError/catchError/catchError.js";
import { groupModel } from "../group/group.models.js";
import { studentSchema } from "../students/students.models.js";
import { sessionSchema } from "../session/session.models.js";

export const getDashboardSummary = catchAsyncError(async (req, res) => {
  const teacherId = req.user._id;

  // ===== Date Ranges =====
  const now = dayjs();

  const startOfToday = now.startOf("day").toDate();
  const endOfToday = now.endOf("day").toDate();

  const startOfWeek = now.startOf("week").toDate(); // لو عايزه يبدأ السبت: هقولك تعديل سريع تحت
  const endOfWeek = now.endOf("week").toDate();

  const startOfMonth = now.startOf("month").toDate();
  const endOfMonth = now.endOf("month").toDate();

  const start7d = now.subtract(7, "day").toDate();
  const start30d = now.subtract(30, "day").toDate();

  // ===== 1) Students counts =====
  const [totalStudents, newStudents7d, newStudents30d] = await Promise.all([
    studentSchema.countDocuments({ teacherId }),
    studentSchema.countDocuments({ teacherId, createdAt: { $gte: start7d } }),
    studentSchema.countDocuments({ teacherId, createdAt: { $gte: start30d } }),
  ]);

  // ===== 2) Groups counts + top by students =====
  const [totalGroups, topGroupsByStudents] = await Promise.all([
    groupModel.countDocuments({ teacherId }),
    groupModel.aggregate([
      { $match: { teacherId } },
      {
        $addFields: {
          studentsCount: { $size: { $ifNull: ["$studentIds", []] } },
        },
      },
      { $sort: { studentsCount: -1, createdAt: -1 } },
      { $limit: 5 },
      {
        $project: {
          _id: 1,
          name: 1,
          grade: 1,
          day: 1,
          time: 1,
          place: 1,
          price: 1,
          studentsCount: 1,
        },
      },
    ]),
  ]);

  // ===== 3) Sessions today / week =====
  const [sessionsToday, sessionsThisWeek] = await Promise.all([
    sessionSchema.countDocuments({
      teacherId,
      createdAt: { $gte: startOfToday, $lte: endOfToday },
    }),
    sessionSchema.countDocuments({
      teacherId,
      createdAt: { $gte: startOfWeek, $lte: endOfWeek },
    }),
  ]);

  // ===== 4) Attendance rate this week =====
  const attendanceWeekAgg = await sessionSchema.aggregate([
    {
      $match: {
        teacherId,
        createdAt: { $gte: startOfWeek, $lte: endOfWeek },
      },
    },
    { $unwind: { path: "$attendance", preserveNullAndEmptyArrays: true } },
    {
      $group: {
        _id: "$attendance.status",
        count: { $sum: 1 },
      },
    },
  ]);

  const presentThisWeek =
    attendanceWeekAgg.find((x) => x._id === "present")?.count || 0;
  const absentThisWeek =
    attendanceWeekAgg.find((x) => x._id === "absent")?.count || 0;

  const attendanceRateThisWeek =
    presentThisWeek + absentThisWeek === 0
      ? 0
      : presentThisWeek / (presentThisWeek + absentThisWeek);

  // ===== 5) Money: revenue month + today + unpaid month (expected - actual) =====
  const moneyAgg = await sessionSchema.aggregate([
    {
      $match: {
        teacherId,
        createdAt: { $gte: startOfMonth, $lte: endOfMonth },
      },
    },
    {
      $addFields: {
        presentCount: { $size: { $ifNull: ["$presentStudents", []] } },
        actualPaid: {
          $sum: {
            $map: {
              input: { $ifNull: ["$presentStudents", []] },
              as: "p",
              in: { $ifNull: ["$$p.payment", 0] },
            },
          },
        },
        expectedPaid: {
          $multiply: [
            { $ifNull: ["$sessionPrice", 0] },
            { $size: { $ifNull: ["$presentStudents", []] } },
          ],
        },
      },
    },
    {
      $addFields: {
        unpaid: {
          $max: [{ $subtract: ["$expectedPaid", "$actualPaid"] }, 0],
        },
      },
    },
    {
      $group: {
        _id: null,
        teacherRevenueThisMonth: { $sum: { $ifNull: ["$totalTeacherPrice", 0] } },
        unpaidThisMonth: { $sum: "$unpaid" },
      },
    },
  ]);

  const teacherRevenueThisMonth = moneyAgg?.[0]?.teacherRevenueThisMonth || 0;
  const unpaidThisMonth = moneyAgg?.[0]?.unpaidThisMonth || 0;

  const moneyTodayAgg = await sessionSchema.aggregate([
    {
      $match: {
        teacherId,
        createdAt: { $gte: startOfToday, $lte: endOfToday },
      },
    },
    {
      $group: {
        _id: null,
        teacherRevenueToday: { $sum: { $ifNull: ["$totalTeacherPrice", 0] } },
      },
    },
  ]);
  const teacherRevenueToday = moneyTodayAgg?.[0]?.teacherRevenueToday || 0;

  // ===== 6) Top groups by attendance & revenue (month) =====
  const [topGroupsByAttendance, topGroupsByRevenue] = await Promise.all([
    sessionSchema.aggregate([
      {
        $match: {
          teacherId,
          createdAt: { $gte: startOfMonth, $lte: endOfMonth },
        },
      },
      {
        $addFields: {
          presentCount: { $size: { $ifNull: ["$presentStudents", []] } },
        },
      },
      {
        $group: {
          _id: "$groupId",
          totalPresent: { $sum: "$presentCount" },
          sessionsCount: { $sum: 1 },
        },
      },
      { $sort: { totalPresent: -1 } },
      { $limit: 5 },
      {
        $lookup: {
          from: "groups",
          localField: "_id",
          foreignField: "_id",
          as: "group",
        },
      },
      { $unwind: "$group" },
      {
        $project: {
          _id: 0,
          groupId: "$group._id",
          name: "$group.name",
          grade: "$group.grade",
          day: "$group.day",
          time: "$group.time",
          totalPresent: 1,
          sessionsCount: 1,
        },
      },
    ]),
    sessionSchema.aggregate([
      {
        $match: {
          teacherId,
          createdAt: { $gte: startOfMonth, $lte: endOfMonth },
        },
      },
      {
        $group: {
          _id: "$groupId",
          teacherRevenue: { $sum: { $ifNull: ["$totalTeacherPrice", 0] } },
          sessionsCount: { $sum: 1 },
        },
      },
      { $sort: { teacherRevenue: -1 } },
      { $limit: 5 },
      {
        $lookup: {
          from: "groups",
          localField: "_id",
          foreignField: "_id",
          as: "group",
        },
      },
      { $unwind: "$group" },
      {
        $project: {
          _id: 0,
          groupId: "$group._id",
          name: "$group.name",
          grade: "$group.grade",
          day: "$group.day",
          time: "$group.time",
          teacherRevenue: 1,
          sessionsCount: 1,
        },
      },
    ]),
  ]);

  // ===== 7) Students at risk (last 30d) =====
  const studentsAtRisk = await sessionSchema.aggregate([
    {
      $match: {
        teacherId,
        createdAt: { $gte: start30d, $lte: now.toDate() },
      },
    },
    { $unwind: "$attendance" },
    {
      $group: {
        _id: "$attendance.studentId",
        presentCount30d: {
          $sum: { $cond: [{ $eq: ["$attendance.status", "present"] }, 1, 0] },
        },
        absentCount30d: {
          $sum: { $cond: [{ $eq: ["$attendance.status", "absent"] }, 1, 0] },
        },
        lastSeenAt: { $max: "$createdAt" },
      },
    },

    // paid/expected/unpaid from presentStudents (last 30d)
    // هنضمهم بمرحلة تانية: نرجع نجيب sessions تاني بس نعمل lookup عبر pipeline أصغر:
    {
      $lookup: {
        from: "sessions",
        let: { sid: "$_id" },
        pipeline: [
          {
            $match: {
              teacherId,
              createdAt: { $gte: start30d, $lte: now.toDate() },
            },
          },
          {
            $addFields: {
              presentMatch: {
                $filter: {
                  input: { $ifNull: ["$presentStudents", []] },
                  as: "p",
                  cond: { $eq: ["$$p.studentId", "$$sid"] },
                },
              },
            },
          },
          {
            $addFields: {
              paid: {
                $sum: {
                  $map: {
                    input: "$presentMatch",
                    as: "m",
                    in: { $ifNull: ["$$m.payment", 0] },
                  },
                },
              },
              expected: {
                $multiply: [
                  { $ifNull: ["$sessionPrice", 0] },
                  { $size: "$presentMatch" },
                ],
              },
            },
          },
          {
            $project: {
              paid: 1,
              expected: 1,
            },
          },
        ],
        as: "payRows",
      },
    },
    {
      $addFields: {
        paid30d: { $sum: "$payRows.paid" },
        expected30d: { $sum: "$payRows.expected" },
      },
    },
    {
      $addFields: {
        unpaid30d: {
          $max: [{ $subtract: ["$expected30d", "$paid30d"] }, 0],
        },
      },
    },

    // risk filter
    {
      $match: {
        $or: [{ absentCount30d: { $gte: 3 } }, { unpaid30d: { $gt: 0 } }],
      },
    },
    { $sort: { absentCount30d: -1, unpaid30d: -1, lastSeenAt: -1 } },
    { $limit: 10 },

    // populate student basic info
    {
      $lookup: {
        from: "students",
        localField: "_id",
        foreignField: "_id",
        as: "student",
      },
    },
    { $unwind: "$student" },
    {
      $project: {
        _id: 0,
        studentId: "$student._id",
        name: "$student.name",
        phone: "$student.phone",
        grade: "$student.grade",
        parentPhone: "$student.parentPhone",
        presentCount30d: 1,
        absentCount30d: 1,
        paid30d: 1,
        expected30d: 1,
        unpaid30d: 1,
        lastSeenAt: 1,
      },
    },
  ]);

  res.status(200).json({
    message: "Dashboard summary fetched successfully",
    students: {
      total: totalStudents,
      new7d: newStudents7d,
      new30d: newStudents30d,
    },
    groups: {
      total: totalGroups,
      topByStudents: topGroupsByStudents,
    },
    sessions: {
      today: sessionsToday,
      thisWeek: sessionsThisWeek,
    },
    attendance: {
      presentThisWeek,
      absentThisWeek,
      rateThisWeek: attendanceRateThisWeek, // 0..1
    },
    money: {
      teacherRevenueThisMonth,
      teacherRevenueToday,
      unpaidThisMonth,
    },
    topGroups: {
      byAttendance: topGroupsByAttendance,
      byRevenue: topGroupsByRevenue,
    },
    studentsAtRisk,
  });
});
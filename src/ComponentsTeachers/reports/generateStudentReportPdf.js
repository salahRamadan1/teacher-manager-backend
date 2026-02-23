// modules/reports/generateStudentReportPdf.js
import PDFDocument from "pdfkit";

export function generateStudentReportPdf({ student }) {
  const doc = new PDFDocument({ size: "A4", margin: 40 });

  // Header
  doc.fontSize(18).text("Student Report", { align: "center" });
  doc.moveDown(1);

  // Basic info
  doc.fontSize(12);
  doc.text(`Name: ${student?.name || "-"}`);
  doc.text(`Phone: ${student?.phone || "-"}`);
  doc.text(`Parent Phone: ${student?.parentPhone || "-"}`);
  doc.text(`Grade: ${student?.grade || "-"}`);
  doc.text(`Payment (base): ${student?.payment ?? "-"}`);
  doc.moveDown(1);

  // Summary
  const sessions = Array.isArray(student?.sessionIds) ? student.sessionIds : [];
  const exams = Array.isArray(student?.examsIds) ? student.examsIds : [];

  doc.fontSize(14).text("Summary", { underline: true });
  doc.fontSize(12).text(`Sessions count: ${sessions.length}`);
  doc.fontSize(12).text(`Exams count: ${exams.length}`);
  doc.moveDown(1);

  // Sessions table-ish
  doc.fontSize(14).text("Sessions", { underline: true });
  doc.moveDown(0.5);

  const sid = String(student?._id);

  const totalPaid = sessions.reduce((sum, s) => {
    const p = s?.presentStudents?.find((x) => String(x.studentId) === sid);
    const a = s?.absentStudents?.find((x) => String(x.studentId) === sid);
    const meta = p || a;
    return sum + (Number(meta?.payment) || 0);
  }, 0);

  doc.fontSize(12).text(`Total paid from sessions: ${totalPaid}`);
  doc.moveDown(0.5);

  sessions
    .slice()
    .sort((a, b) => new Date(b?.createdAt || 0) - new Date(a?.createdAt || 0))
    .slice(0, 40) // منع PDF يبقى ضخم جدًا
    .forEach((s, idx) => {
      const attendanceObj = s?.attendance?.find((x) => String(x.studentId) === sid);
      const status = attendanceObj?.status || "absent";
      const p = s?.presentStudents?.find((x) => String(x.studentId) === sid);
      const a = s?.absentStudents?.find((x) => String(x.studentId) === sid);
      const meta = p || a;

      doc.text(
        `${idx + 1}) ${s?.place || "Session"} | ${new Date(s?.createdAt || Date.now()).toLocaleDateString()} | ` +
          `Status: ${status} | Paid: ${meta?.payment ?? 0} | Note: ${meta?.note || ""}`
      );
    });

  doc.moveDown(1);

  // Exams
  doc.fontSize(14).text("Exams", { underline: true });
  doc.moveDown(0.5);

  exams
    .slice()
    .sort((a, b) => new Date(b?.createdAt || 0) - new Date(a?.createdAt || 0))
    .slice(0, 50)
    .forEach((ex, idx) => {
      const rec = ex?.studentId?.find((x) => String(x.studentId) === sid);
      const mark = typeof rec?.mark === "number" ? rec.mark : null;
      doc.text(
        `${idx + 1}) ${ex?.title || "Exam"} | ${new Date(ex?.createdAt || Date.now()).toLocaleDateString()} | ` +
          `Mark: ${mark === null ? "N/A" : `${mark}/${ex?.totalMark ?? 0}`} | ` +
          `Session: ${ex?.sessionId ? String(ex.sessionId) : "-"}`
      );
    });

  return doc;
}
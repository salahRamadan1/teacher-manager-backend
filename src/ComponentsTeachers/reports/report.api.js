// routes/report.routes.js
import { Router } from "express";
import { protect } from "../middlewares/protect.js";
import { createStudentReportShare, getPublicStudentReportPdf } from "./report.service.js";
 

const router = Router();

// teacher protected
router.post("/students/:id/share-report", protect, createStudentReportShare);

// public
router.get("/public/student-report/:token", getPublicStudentReportPdf);

export default router;
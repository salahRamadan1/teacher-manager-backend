import { Router } from "express";
import { addStudentsToExam, createExam, getExamBySession, getExams, updateStudentMark } from "./exam.Service.js";
import { addStudentsMarkValidation, createExamValidation, updateMarkValidation, validate } from "../../middleWare/validation.js";
import { protectedRoutes } from "../auth/auth.Service.js";


const routerExam = Router();
// Login
routerExam.use(protectedRoutes)
routerExam.post("/createExam", validate(createExamValidation), createExam);
routerExam.patch("/addMarkandStudentInExams", validate(addStudentsMarkValidation), addStudentsToExam);
routerExam.get("/oneExam/:sessionId", getExamBySession);
routerExam.patch("/updateStudentMark", validate(updateMarkValidation), updateStudentMark);
routerExam.get("/getExams/:sessionId", getExams)

export { routerExam };

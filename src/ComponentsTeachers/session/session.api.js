import { Router } from "express";

import { createSession, deleteSession, getOneSession, getSessionsByGroup, getSessionsTeacher, updateSessionData, updateStudentAttendanceOrNote } from "./session.Service.js";
import { protectedRoutes } from "../auth/auth.Service.js";
import { createSessionSchema, updateSessionValidation, updateSessionValidationValue, updateStudentAttendanceOrNoteValidation, validate } from "../../middleWare/validation.js";

const routerSession = Router();
// Login
routerSession.use(protectedRoutes)
routerSession.post("/createSession", validate(createSessionSchema), createSession);
routerSession.patch("/updateSessionData/:sessionId", validate(updateSessionValidationValue), updateSessionData);
routerSession.patch("/toggleStudentAttendance/:sessionId", validate(updateStudentAttendanceOrNoteValidation), updateStudentAttendanceOrNote);
routerSession.get("/sessionById/:sessionId", getOneSession);
routerSession.delete("/deleteSession/:sessionId", deleteSession);
routerSession.get("/getSessionsTeacher", getSessionsTeacher);
routerSession.get("/getSessionsByGroup/:groupId", getSessionsByGroup);



export { routerSession };

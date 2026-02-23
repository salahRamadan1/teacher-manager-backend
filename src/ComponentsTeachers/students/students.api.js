import { Router } from "express";
import { createStudent, getStudentById, getStudentDetails, getStudents, updateStudentId } from "./students.Service.js";
import { createStudentSchema, updateStudentSchema, validate } from "../../middleWare/validation.js";

import { get } from "mongoose";
import { protectedRoutes } from "../auth/auth.Service.js";



const routerStudent = Router();
// Login
routerStudent.use(protectedRoutes)
routerStudent.post("/createStudent", validate(createStudentSchema), createStudent);
routerStudent.get("/getStudents", getStudents);
routerStudent.get("/getStudentById/:id", getStudentById);
routerStudent.get("/getStudentDetails/:id", getStudentDetails);

routerStudent.patch("/updateStudent/:id", validate(updateStudentSchema), updateStudentId);


export { routerStudent };

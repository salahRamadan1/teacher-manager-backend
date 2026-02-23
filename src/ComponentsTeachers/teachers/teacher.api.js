import { Router } from "express";
import { logIn, signUp } from "./teacher.Service.js";
import { teacherValidation } from "./teacherValidation.js";
import { loginValidation, validate } from "../../middleWare/validation.js";



const routerTeacher = Router();

// Login

routerTeacher.post("/logIn", validate(loginValidation), logIn);
routerTeacher.post("/signUp", teacherValidation, signUp);


export { routerTeacher };

import { Router } from "express";
import { logIn, signUp } from "./auth.Service.js";
import { loginValidation, validate } from "../../middleWare/validation.js";



const routerAuth = Router();

// Login

routerAuth.post("/logIn", validate(loginValidation), logIn);
routerAuth.post("/signUp", signUp);


export { routerAuth };

// routes/dashboard.routes.js
import { Router } from "express";
 
 import { getDashboardSummary } from "./dashboard.service.js";
import { protectedRoutes } from "../auth/auth.Service.js";
const routerDashBoard = Router();

routerDashBoard.get("/summary", protectedRoutes, getDashboardSummary);

export default routerDashBoard;
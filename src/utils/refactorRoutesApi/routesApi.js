import { routerAuth } from "../../ComponentsTeachers/auth/auth.api.js";
import routerDashBoard from "../../ComponentsTeachers/dashboard/dashboard.api.js";
import { routerExam } from "../../ComponentsTeachers/exam/exam.api.js";
import { routerGroup } from "../../ComponentsTeachers/group/group.api.js";
import { routerSession } from "../../ComponentsTeachers/session/session.api.js";
import { routerStudent } from "../../ComponentsTeachers/students/students.api.js";
 /**
 * Configures the application's routes by mounting routers to specific paths.
 *
 * @param {express.Application} app - The Express application instance.
 */
export const routes = (app) => {
    // Mount the category router to the "/category" path.
    app.use("/auth", routerAuth);
    app.use("/group", routerGroup);
    app.use("/session", routerSession);
    app.use("/student", routerStudent);
    app.use("/exam", routerExam);
    app.use("/dashboard", routerDashBoard);

};
import { Router } from "express";
import { addStudentsToGroup, createGroup, getGroupById, getGroupsByTeacher, removeStudentFromGroup, transferStudentBetweenGroups, updateGroupId } from "./group.Service.js";

import { addStudentsToGroupValidation, createGroupValidation, updateGroupByIdSchema, validate } from "../../middleWare/validation.js";
import { protectedRoutes } from "../auth/auth.Service.js";

const routerGroup = Router();
// Login
routerGroup.use(protectedRoutes)
routerGroup.post("/createGroup", validate(createGroupValidation), createGroup);
routerGroup.get("/getGroupsByTeacher", getGroupsByTeacher);
routerGroup.get("/getGroupById/:groupId", getGroupById);
routerGroup.patch("/updateGroupId/:id", validate(updateGroupByIdSchema), updateGroupId);
routerGroup.patch("/addStudentsToGroup",   addStudentsToGroup);
routerGroup.patch('/removeStudentFromGroup' , removeStudentFromGroup)
routerGroup.patch('/transferStudentBetweenGroups' , transferStudentBetweenGroups)


export { routerGroup };

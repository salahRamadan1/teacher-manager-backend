import { Schema, model, Types } from "mongoose";

const schema = new Schema({
    teacherId: {
        type: Types.ObjectId,
        ref: "teacher",
    },
    groupId: {
        type: Types.ObjectId,
        ref: "group",
    },
    sessionIds: [{
        type: Types.ObjectId,
        ref: "session",
    }],
    examsIds: [{
        type: Types.ObjectId,
        ref: "exam",
    }],
    previousGroupIds: [{ type: Types.ObjectId, ref: "group" }],
 
    name: {
        type: String,
        required: [true, "User name is required"],
        trim: true,
        minlength: [2, "The minimum length is 2"],
        maxlength: [20, "The maximum length is 20"],
    },
    phone: {
        type: String,
        required: [true, "User name is required"],
        trim: true,
    },
    parentPhone: {
        type: String,
        required: [true, "User name is required"],
        trim: true,
    },
    payment: {
        type: Number,
        required: [true, "please enter payment"],

    },
    grade: {
        type: String,
        required: [true, "please enter grade"],
        enum: ["1st", "2nd", "3rd"],
    },


}, { timestamps: true });
schema.index({ teacherId: 1, createdAt: -1 });
schema.index({ teacherId: 1, phone: 1 }, { unique: true }); // لأنك بتعمل findOne(phone, teacherId)

export const studentSchema = model("student", schema);
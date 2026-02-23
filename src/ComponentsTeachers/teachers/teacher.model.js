import { Schema, model } from "mongoose";

const schema = new Schema({
  name: {
    type: String,
    required: [true, "User name is required"],
    trim: true,
    minlength: [2, "The minimum length is 2"],
    maxlength: [20, "The maximum length is 20"],
  },
  email: {
    type: String,
    unique: [true, "Email already exists"],
    required: [true, "User email is required"],
    trim: true,
  },
  password: {
    type: String,
    trim: true,
    required: [true, "Password is required"], // مهم
  },
  role: {
    type: String,
    default: "teacher",
  },
  refreshToken: String, // لتخزين refresh token
});

export const teachSchema = model("teacher", schema);

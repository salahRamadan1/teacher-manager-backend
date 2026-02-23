import AppError from "../../utils/HandelError/appError/APPERROR.js";
import { catchAsyncError } from "../../utils/HandelError/catchError/catchError.js";
import { teachSchema } from "./teacher.model.js";
import bcrypt from 'bcrypt'
import jwt from 'jsonwebtoken'

export const logIn = catchAsyncError(async (req, res, next) => {
    const { email, password } = req.body;

    // Find the teacher by email
    const teacher = await teachSchema.findOne({ email });
    if (!teacher)
        return next(new AppError("Incorrect email or password", 401));

    // Check password
    const isMatch = await bcrypt.compare(password, teacher.password);
    if (!isMatch)
        return next(new AppError("Incorrect email or password", 401));
    await teacher.save();
    // Generate JWT token
    var token = jwt.sign({ name: teacher.name, email: teacher.email, id: teacher._id, }, process.env.JWT_KEY); // send token
    // Send response
    res.status(200).json({
        message: "Logged in successfully",
        token
    });
});
export const signUp = catchAsyncError(async (req, res, next) => {
    // Check if a teacher with the provided email already exists
    const existingUser = await teachSchema.findOne({ email: req.body.email });
    if (existingUser) {
        return next(new AppError('Email already exists', 201)); // Use 400 for Bad Request
    }

    const user = new teachSchema({ ...req.body });
    user.password = bcrypt.hashSync(user.password, parseInt(process.env.SALTROUND));
    await user.save();


    res.status(201).json({ message: 'Registration successful', email: user.email });
});

export const protectedRoutes = catchAsyncError(async (req, res, next) => {
    // Extract the token from the request headers.
    const token = req.headers.token;
    // Check if a token is provided.
    if (!token) {
        return next(new AppError('token not provided', 201));
    }
    try {
        // Verify the token using the JWT secret key.
        const decode = await jwt.verify(token, process.env.JWT_KEY);

        // Find the user associated with the decoded token.
        const user = await teachSchema.findById(decode.id);

        // Check if the user exists.
        if (!user) {
            return next(new AppError('user not found', 201));
        }

        // Check if the user's password has been changed after the token was issued.
        if (user.passwordChangedAt) {
            const changePassword = parseInt(user.passwordChangedAt.getTime() / 1000);
            if (changePassword > decode.iat) {
                return next(new AppError('password changed', 201));
            }
        }

        // Attach the user object to the request for further use.
        req.user = user;

        // Proceed to the next middleware.
        next();
    } catch (error) {
        // Handle token verification errors.
        return next(new AppError('Invalid token', 201)); // Or a more specific error
    }
});

import Joi from "joi";
export const loginValidation = Joi.object({
    email: Joi.string().email().required(),
    password: Joi.string().min(8).max(16).required(),
});

export const createGroupValidation = Joi.object({
    place: Joi.string().min(3).max(50).required(),
    name: Joi.string().min(3).max(20).required(),
    price: Joi.number()
        .min(0)
        .required()
        .messages({
            "number.base": "Payment must be a number",
            "number.min": "Payment cannot be negative",
            "any.required": "Payment is required",
        }),
    grade: Joi.string().valid("1st", "2nd", "3rd").required(),
    time: Joi.string()
        .required(),
    day: Joi.string()
        .valid(
            "Saturday",
            "Sunday",
            "Monday",
            "Tuesday",
            "Wednesday",
            "Thursday",
            "Friday"
        )
        .required(),



    teacherId: Joi.string().hex().length(24),
});
export const updateGroupByIdSchema = Joi.object({
    place: Joi.string().min(3).max(50),
    name: Joi.string().min(3).max(20),
    price: Joi.number()
        .min(0)

        .messages({
            "number.base": "Payment must be a number",
            "number.min": "Payment cannot be negative",
            "any.required": "Payment is required",
        }),
    grade: Joi.string().valid("1st", "2nd", "3rd"),
    time: Joi.string()
    ,
    day: Joi.string()
        .valid(
            "Saturday",
            "Sunday",
            "Monday",
            "Tuesday",
            "Wednesday",
            "Thursday",
            "Friday"
        )
    ,



    teacherId: Joi.string().hex().length(24),
});


export const createStudentSchema = Joi.object({
    name: Joi.string()
        .trim()
        .min(2)
        .max(20)
        .required()
        .messages({
            "string.base": "Name must be a string",
            "string.empty": "Name is required",
            "string.min": "Name must be at least 2 characters",
            "string.max": "Name must be at most 20 characters",
            "any.required": "Name is required",
        }),

    phone: Joi.string()
        .pattern(/^01[0-2,5]{1}[0-9]{8}$/)
        .required()
        .messages({
            "string.empty": "Phone is required",
            "string.pattern.base": "Invalid phone number",
        }),

    parentPhone: Joi.string()
        .pattern(/^01[0-2,5]{1}[0-9]{8}$/)
        .required()
        .messages({
            "string.empty": "Parent phone is required",
            "string.pattern.base": "Invalid parent phone number",
        }),

    payment: Joi.number()
        .min(0)
        .required()
        .messages({
            "number.base": "Payment must be a number",
            "number.min": "Payment cannot be negative",
            "any.required": "Payment is required",
        }),

    grade: Joi.string()
        .valid("1st", "2nd", "3rd")
        .required()
        .messages({
            "any.only": "Grade must be one of 1st, 2nd, 3rd",
            "any.required": "Grade is required",
        }),
});
export const addStudentsToGroupValidation = Joi.object({
    name: Joi.string()
        .trim()
        .min(2)
        .max(20)
        .required()
        .messages({
            "string.base": "Name must be a string",
            "string.empty": "Name is required",
            "string.min": "Name must be at least 2 characters",
            "string.max": "Name must be at most 20 characters",
            "any.required": "Name is required",
        }),

    phone: Joi.string()
        .pattern(/^01[0-2,5]{1}[0-9]{8}$/)
        .required()
        .messages({
            "string.empty": "Phone is required",
            "string.pattern.base": "Invalid phone number",
        }),

    parentPhone: Joi.string()
        .pattern(/^01[0-2,5]{1}[0-9]{8}$/)
        .required()
        .messages({
            "string.empty": "Parent phone is required",
            "string.pattern.base": "Invalid parent phone number",
        }),

    payment: Joi.number()
        .min(0)
        .required()
        .messages({
            "number.base": "Payment must be a number",
            "number.min": "Payment cannot be negative",
            "any.required": "Payment is required",
        }),

    grade: Joi.string()
        .valid("1st", "2nd", "3rd")
        .required()
        .messages({
            "any.only": "Grade must be one of 1st, 2nd, 3rd",
            "any.required": "Grade is required",
        }),
});

export const updateStudentSchema = Joi.object({
    name: Joi.string().min(2).max(50).messages({
        "string.empty": "Name is required",
        "string.min": "Name must be at least 2 characters",
    }),
    phone: Joi.string()
        .pattern(/^[0-9]{10,15}$/)
        .messages({
            "string.pattern.base": "Phone must be a valid number (10-15 digits)",
        }),
    grade: Joi.string().valid("1st", "2nd", "3rd").messages({
        "any.only": "Grade must be 1st, 2nd, or 3rd",
    }),

    parentPhone: Joi.string()
        .pattern(/^[0-9]{10,15}$/)
        .allow("", null)
        .messages({
            "string.pattern.base": "Parent phone must be a valid number",
        }),
    payment: Joi.number().min(0).messages({
        "number.base": "Payment must be a number",
        "number.min": "Payment cannot be negative",
    }),
});

export const createExamValidation = Joi.object({
    title: Joi.string().min(3).max(50).required(),
    totalMark: Joi.number().min(1).required(),
    grade: Joi.string().valid("1st", "2nd", "3rd").required(),
    groupId: Joi.string().hex().length(24).required(),
    sessionId: Joi.string().hex().length(24).required(),
});
export const addStudentsMarkValidation = Joi.object({
    examId: Joi.string().hex().length(24).required(),
    students: Joi.array()
        .items(
            Joi.object({
                studentId: Joi.string().hex().length(24).required(),
                mark: Joi.number().min(0).required(),
            })
        )
        .min(1)
        .required(),
});
export const updateMarkValidation = Joi.object({
    examId: Joi.string().hex().length(24).required(),
    studentId: Joi.string().hex().length(24).required(),
    mark: Joi.number().min(0).required(),
});
export const createSessionSchema = Joi.object({
    grade: Joi.string().valid("1st", "2nd", "3rd").required(),
    groupId: Joi.string().required(),
    sessionPrice: Joi.number().positive().required(),
    centerPrice: Joi.number().min(1).required(),
    place: Joi.string().optional(),
    description: Joi.string().min(10).max(500).required(),
    presentStudents: Joi.array().items(
        Joi.object({
            studentId: Joi.string().required(),
            payment: Joi.number().min(0).required(),
            note: Joi.string().allow("").optional(),
            name: Joi.string().allow("").optional(),
        })
    ).optional(),
    absentStudents: Joi.array().items(
        Joi.object({
            studentId: Joi.string().required(),
        })
    ).optional()
});
export const updateSessionValidationValue = Joi.object({
    place: Joi.string().trim().min(1).optional(),
    description: Joi.string().trim().allow("").optional(),
    sessionPrice: Joi.number().min(1).optional(),
    centerPrice: Joi.number().min(1).optional(),
});
export const updateSessionValidation = Joi.object({
    grade: Joi.string().trim().min(1),

    place: Joi.string().trim().min(1),

    description: Joi.string().trim().allow(""),

    sessionPrice: Joi.number().min(0),

    centerPrice: Joi.number().min(0),

    presentStudents: Joi.array().items(
        Joi.object({
            studentId: Joi.string().hex().length(24).required(),
            payment: Joi.number().min(0).required(),
            note: Joi.string().allow("").optional()
        })
    )
}).min(1); // ❗ يمنع body فاضي
export const updateStudentAttendanceOrNoteValidation = Joi.object({
    studentId: Joi.string()
        .hex()
        .length(24)
        .required(),

    note: Joi.string()
        .allow("")
        .trim()
        .max(500)
        .optional(),

    toggleAttendance: Joi.boolean()
        .optional()
})
    // لازم يكون في حاجة واحدة على الأقل اتبعتت
    .or("note", "toggleAttendance");
export const validate = (schema) => {
    return (req, res, next) => {
        const { error } = schema.validate(req.body, {
            abortEarly: false,
        });

        error ? res.status(201).json({ error: error.details }) : next()


    };
};





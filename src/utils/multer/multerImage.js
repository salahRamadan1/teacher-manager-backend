
import AppError from "../HandelError/appError/APPERROR.js";
import multer from "multer";

/**
 * Configures multer for single image file uploads.
 *
 * @param {string} path - The destination path for uploaded images.
 * @param {string} fieldName - The name of the form field for the image upload.
 * @returns {multer.Multer} - Multer middleware for handling single image uploads.
 */
function uploadFileImage(path, fieldName) {
    // Configure disk storage for multer.
    const storage = multer.diskStorage({
        destination: function (req, file, cb) {
            // Set the destination directory for uploaded files.
            cb(null, `./src/uploads/${path}`);
        },
        filename: function (req, file, cb) {
            // Generate a unique filename for the uploaded file.
            const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
            cb(null, uniqueSuffix + file.originalname);
        },
    });

    // Configure file filter to allow only image files.
    function fileFilter(req, file, cb) {
        if (!file.mimetype.startsWith("image")) {
            // Reject files that are not images.
            cb(new AppError("image only", 404), false);
        } else {
            // Accept image files.
            cb(null, true);
        }
    }

    // Create multer instance with configured storage and file filter.
    const upload = multer({ storage, fileFilter });

    // Return multer middleware for single file uploads.
    return upload.single(fieldName);
}

/**
 * Configures multer for multiple image file uploads.
 *
 * @param {string} path - The destination path for uploaded images.
 * @param {Array<{ name: string, maxCount: number }>} fieldName - An array of objects specifying the form fields and max file counts.
 * @returns {multer.Multer} - Multer middleware for handling multiple image uploads.
 */
function uploadFilesImages(path, fieldName) {
    // Configure disk storage for multer.
    const storage = multer.diskStorage({
        destination: function (req, file, cb) {
            // Set the destination directory for uploaded files.
            cb(null, `./src/uploads/${path}`);
        },
        filename: function (req, file, cb) {
            // Generate a unique filename for the uploaded file.
            const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
            cb(null, uniqueSuffix + "-" + file.originalname);
        },
    });

    // Configure file filter to allow only image files.
    function fileFilter(req, file, cb) {
        if (!file.mimetype.startsWith("image")) {
            // Reject files that are not images.
            cb(new AppError("image only", 404), false);
        } else {
            // Accept image files.
            cb(null, true);
        }
    }

    // Create multer instance with configured storage and file filter.
    const upload = multer({ storage, fileFilter });

    // Return multer middleware for multiple file uploads based on the provided field configuration.
    return upload.fields(fieldName);
}

export { uploadFileImage, uploadFilesImages };
// import AppError from "../HandelError/appError/APPERROR.js";
// import multer from "multer";


// function uploadFileImage(path, fieldName) {

//     const storage = multer.diskStorage({
//         destination: function (req, file, cb) {

//             cb(null, `./src/uploads/${path}`)
//         },
//         filename: function (req, file, cb) {
//             const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9)
//             cb(null, uniqueSuffix + file.originalname)
//         }
//     })
//     function fileFilter(req, file, cb) {
//         if (!file.mimetype.startsWith("image")) {
//             cb(new AppError("image only", 404), false);
//         } else {
//             cb(null, true);
//         }
//     }
//     const upload = multer({ storage, fileFilter });
//     return upload.single(fieldName)
// }

// function uploadFilesImages(path, fieldName) {
//     const storage =
//         multer.diskStorage({
//             destination: function (req, file, cb) {
//                 cb(null, `./src/uploads/${path}`);

//             },
//             filename: function (req, file, cb) {
//                 console.log(file);
//                 const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
//                 cb(null, uniqueSuffix + "-" + file.originalname);
//             },
//         });
//     function fileFilter(req, file, cb) {
//         if (!file.mimetype.startsWith("image")) {
//             cb(new AppError("image only", 404), false);
//         } else {
//             cb(null, true);
//         }
//     }
//     const upload = multer({ storage, fileFilter });
//     return upload.fields(fieldName)
// }

// export { uploadFileImage, uploadFilesImages };

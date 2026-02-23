import AppError from "../HandelError/appError/APPERROR.js";
import { catchAsyncError } from "../HandelError/catchError/catchError.js";
import slugify from "slugify";
import { ServiceFuture } from "../factoryServiceFuture/futureService.js";
import fs from "fs";

// Function to delete an image file.
function deleteImg(path) {
    fs.unlink(path, (err) => {
        if (err) {
            console.error("Error deleting image:", err); // Log the error if deletion fails.
        }
    });
}

// Function to send a success response or handle a "not found" error.
function resultFun(Document, next, res) {
    if (!Document) {
        return next(new AppError("Document not found", 200));
    }
    res.status(200).json({ message: "success", result: Document });
}

// Factory function to add a document.
const factoryAddDocument = (model) => {
    return catchAsyncError(async (req, res, next) => {
        const existingDocument = await model.findOne({ name: req.body.name });
        if (existingDocument) {
            if (req.file) {
                deleteImg(req.file.destination + '/' + req.file.filename);
            }
            return next(new AppError('Document name is duplicate ', 202));
        }
        req.body.image = req.file?.filename;
        if (req.body.name) {
            req.body.slug = slugify(req.body.name);
        }
        const Document = new model(req.body);
        await Document.save();
        res.status(200).json({ message: 'success', Document });
    });
};

// Factory function to delete a document.
const factoryDelete = (model, nameFileUpload) => {
    return catchAsyncError(async (req, res, next) => {
        const { id } = req.params;
        const oneDocument = await model.findById(id);
        if (!oneDocument) {
            return next(new AppError('Document not found', 409));
        }
        deleteImg(`./src/uploads/${nameFileUpload + oneDocument.image}`);
        const Document = await model.findByIdAndDelete(id);
        resultFun(Document, next, res);
    });
};

// Factory function to update a document.
const factoryUpdate = (model, nameFileUpload) => {
    return catchAsyncError(async (req, res, next) => {
        const { id } = req.body;
        const oneDocument = await model.findById(id);
        if (!oneDocument) {
            if (req.file) {
                deleteImg(req.file.destination + '/' + req.file.filename);
            }
            return next(new AppError('Document not found', 201));
        }
        if (req.file) {
            deleteImg(`./src/uploads/${nameFileUpload + oneDocument.image}`);
        }
        req.body.image = req.file?.filename;
        if (req.body.name) {
            req.body.slug = slugify(req.body.name);
        }
        const Document = await model.findByIdAndUpdate(id, req.body);
        resultFun(Document, next, res);
    });
};

// Factory function to get one document by ID.
const factoryGetOneDocumentId = (model, field) => {
    return catchAsyncError(async (req, res, next) => {
        const { id } = req.params;
        const Document = await model.findById(id).populate(field);
        resultFun(Document, next, res);
    });
};

// Factory function to get all documents.
const factoryGetAllDocument = (model) => {
    return catchAsyncError(async (req, res, next) => {
        process.env.BASEURL = "http://" + req.get("host");
        let filter = {};
        if (req.params.categoryId) {
            filter = { categoryId: req.params.categoryId };
        }
        let serviceFuture = new ServiceFuture(model.find(filter), req.query)
            .paginating()
            .filter()
            .sorting()
            .searching()
            .fielding();
        const Document = await serviceFuture.mongooseQuery;
        if (!Document) {
            return next(new AppError("Document not found", 404));
        }
        const numberOfPage = await model.find();
        const numberPages = Math.ceil(numberOfPage.length / 12);
        res.status(200).json({
            massage: "success",
            numberOfPage: numberPages,
            page: serviceFuture.page,
            result: Document,
        });
    });
};

export {
    factoryDelete,
    factoryUpdate,
    factoryGetOneDocumentId,
    factoryGetAllDocument,
    factoryAddDocument,
    deleteImg,
};
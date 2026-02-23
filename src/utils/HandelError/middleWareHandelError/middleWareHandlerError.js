const middleWareHandlerErrorFun = (err, req, res, next) => {
  // Set a default status code if one is not provided.
  err.statusCode = err.statusCode || 201;

  // Handle a specific error message related to file uploads.
  if (err.message === "Unexpected field") {
      err.message = " maxCount to upload images  is  3";
  }

  // Send the error response as JSON.
  res.status(err.statusCode).json({
      status: err.statusCode,
      message: err.message,
      err, // Include the error object for debugging (consider removing in production).
  });
};

export { middleWareHandlerErrorFun };
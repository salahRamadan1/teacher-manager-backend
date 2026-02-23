export function catchAsyncError(fn) {
  return (req, res, next) => {
      // Execute the provided asynchronous function (fn) with request, response, and next.
      fn(req, res, next).catch((err) => {
          // If an error occurs during execution, pass it to the next middleware.
          next(err);
      });
  };
}
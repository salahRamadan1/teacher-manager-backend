class AppError extends Error {
  constructor(message, statusCode) {
      super(message); // Call the parent constructor with the message.
      this.statusCode = statusCode; // Set the status code.
      this.error = "error"; // Set the error type to "error".
  }
}

export default AppError;
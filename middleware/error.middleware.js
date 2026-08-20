const ApiError = require("../utils/apiError");

const errorMiddleware = (err, req, res, next) => {
  let error = err;

  if (error.name === "CastError") {
    error = new ApiError(400, `Invalid ${error.path}: ${error.value}`);
  } else if (error.code === 11000) {
    const field = Object.keys(error.keyValue)[0];
    error = new ApiError(409, `${field} already exists`);
  } else if (error.name === "ValidationError") {
    const message = Object.values(error.errors)
      .map((fieldError) => fieldError.message)
      .join(", ");
    error = new ApiError(400, message);
  } else if (!(error instanceof ApiError)) {
    error = new ApiError(error.statusCode || 500, error.message || "Internal Server Error");
  }

  res.status(error.statusCode).json({
    success: false,
    message: error.message,
    errors: error.errors || [],
  });
};

module.exports = errorMiddleware;

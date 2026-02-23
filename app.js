// Handle uncaught exceptions globally.
process.on('uncaughtException', (err) => {
  console.log("uncaughtException", err);
});

import express from "express";
import { config } from "dotenv";
import morgan from "morgan";
import AppError from "./src/utils/HandelError/appError/APPERROR.js";
import { middleWareHandlerErrorFun } from "./src/utils/HandelError/middleWareHandelError/middleWareHandlerError.js";
import { routes } from "./src/utils/refactorRoutesApi/routesApi.js";
import { dbCOnnection } from "./src/dataBase/dbConnection.js";
import cors from 'cors';
import { initIO } from "./src/utils/socket/socket.js";
import swaggerUi from "swagger-ui-express";
import swaggerSpec from "./src/utils/swagger/swagger.swagger.js";
 
// Load environment variables from .env file.
config({ path: "./config/.env" });

const app = express();

// Enable Cross-Origin Resource Sharing (CORS).
app.use(cors());

const port = process.env.PORT || 5000;

// Middleware for logging HTTP requests in development mode.
if (process.env.NODE_ENV === "~development") {
  app.use(morgan("dev"));
}

// Middleware for parsing JSON request bodies.
app.use(express.json());

// Middleware for serving static files from the 'uploads' directory.
app.use(express.static('./src/uploads'));

app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(swaggerSpec));
// Configure application routes.
routes(app);

// Handle 404 errors (route not found).
app.all("*", (req, res, next) => {
  next(new AppError(`can not find this ${req.originalUrl} on server`, 201));
});

// Global error handling middleware.
app.use(middleWareHandlerErrorFun);

// Establish database connection.
dbCOnnection();

// Create HTTP server and start listening on the specified port.
const httpServer = app.listen(port, () => {
  console.log(`server is running ${port}`);
});

// Initialize Socket.IO with the HTTP server.
const io = initIO(httpServer);

// Socket.IO connection handler.
io.on('connect', async (socket) => {
  // Handle new socket connections here.
  // console.log(socket);
});

// Handle unhandled promise rejections globally.
process.on("unhandledRejection", (err) => {
  console.log("unhandledRejection", err);
});
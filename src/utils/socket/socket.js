import { Server } from "socket.io";
import AppError from "../HandelError/appError/APPERROR.js";

let io; // Declare a variable to hold the Socket.IO server instance.

/**
 * Initializes the Socket.IO server.
 *
 * @param {http.Server} httpServer - The HTTP server instance to attach Socket.IO to.
 * @returns {Server} - The initialized Socket.IO server instance.
 */
export const initIO = (httpServer) => {
    // Create a new Socket.IO server instance, allowing cross-origin requests.
    io = new Server(httpServer, {
        cors: "*", // Allow all origins (for development; restrict in production).
    });

    return io; // Return the initialized Socket.IO server.
};

/**
 * Retrieves the Socket.IO server instance.
 *
 * @returns {Server|AppError} - The Socket.IO server instance, or an AppError if it's not initialized.
 */
export const getIo = () => {
    if (!io) {
        // If the Socket.IO server is not initialized, return an AppError.
        return new AppError('socket error', 201);
    } else {
        // If the Socket.IO server is initialized, return it.
        return io;
    }
};
// swagger.js
import swaggerJSDoc from "swagger-jsdoc";
 
const options = {
  definition: {
    openapi: "3.0.0",
    info: {
      title: "Your API Title",
      version: "1.0.0",
      description: "API documentation with Swagger",
    },
    servers: [
      {
        url: "http://localhost:5001",
        description: "Development server",
      },
    ],
  },
  apis: ["./../../utils/refactorRoutesApi/routesApi.js"], // Adjust the path to match your routes folder
};

const swaggerSpec = swaggerJSDoc(options);
export default swaggerSpec;

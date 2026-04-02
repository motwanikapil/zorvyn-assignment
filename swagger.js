const swaggerJsdoc = require('swagger-jsdoc');
const fs = require('fs');

const URL = process.env.URL || 'localhost:3000';
const PROTOCOL = process.env.NODE_ENV === 'production' ? 'https' : 'http';

const options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'Zorvyn Finance Dashboard API',
      version: '1.0.0',
      description: 'A RESTful API for finance dashboard with role-based access control',
    },
    servers: [
      {
        url: `${PROTOCOL}://${URL}/api`,
        description: process.env.NODE_ENV === 'production' ? 'Production server' : 'Development server',
      },
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
          description: 'Enter your JWT token',
        },
      },
      schemas: {
        User: {
          type: 'object',
          properties: {
            _id: { type: 'string', example: '64af1234567890abcdef1234' },
            name: { type: 'string', example: 'John Doe' },
            email: { type: 'string', example: 'john@example.com' },
            role: { type: 'string', enum: ['viewer', 'analyst', 'admin'], example: 'viewer' },
            status: { type: 'string', enum: ['active', 'inactive'], example: 'active' },
            createdAt: { type: 'string', format: 'date-time' },
            updatedAt: { type: 'string', format: 'date-time' },
          },
        },
        FinancialRecord: {
          type: 'object',
          properties: {
            _id: { type: 'string', example: '64af1234567890abcdef1234' },
            userId: { type: 'string', example: '64af1234567890abcdef1234' },
            amount: { type: 'number', example: 1000 },
            type: { type: 'string', enum: ['income', 'expense'], example: 'income' },
            category: { type: 'string', example: 'salary' },
            date: { type: 'string', format: 'date-time' },
            notes: { type: 'string', example: 'Monthly salary' },
            createdAt: { type: 'string', format: 'date-time' },
            updatedAt: { type: 'string', format: 'date-time' },
          },
        },
        Error: {
          type: 'object',
          properties: {
            error: { type: 'string', example: 'Error message' },
          },
        },
      },
    },
  },
  apis: ['./src/routes/*.js'],
};

const specs = swaggerJsdoc(options);

fs.writeFileSync('./swagger_output.json', JSON.stringify(specs, null, 2));

console.log('Swagger spec generated successfully');
console.log('Generated paths:', Object.keys(specs.paths));

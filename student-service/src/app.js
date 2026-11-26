const fastify = require('fastify')({ logger: true });
const cors = require('@fastify/cors');
const jwt = require('@fastify/jwt');
const studentRoutes = require('./modules/students/student.routes');

fastify.register(cors, { origin: '*' });
fastify.register(jwt, { secret: process.env.JWT_SECRET || 'campusconnect_secret_key_dev' });

fastify.get('/health', async () => ({ status: 'UP', service: 'student-service' }));
fastify.register(studentRoutes, { prefix: '/api/students' });

// Gestion centralisée des erreurs métier
fastify.setErrorHandler((error, request, reply) => {
  const statusCode = error.statusCode || 500;
  reply.code(statusCode).send({
    statusCode,
    error: error.name || 'Error',
    message: error.message,
  });
});

module.exports = fastify;
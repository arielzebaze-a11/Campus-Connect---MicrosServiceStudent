const studentService = require('./student.service');
const { verifyAuth } = require('../../middlewares/auth.middleware');

async function studentRoutes(fastify) {
  // Lister tous les étudiants
  fastify.get('/', async (request, reply) => {
    const students = await studentService.getAllStudents();
    return reply.send(students);
  });

  // Récupérer un étudiant par son students_id
  fastify.get('/:id', async (request, reply) => {
    const student = await studentService.getStudentById(request.params.id);
    return reply.send(student);
  });

  // Récupérer un étudiant par son user_id (lien logique avec auth_db)
  fastify.get('/user/:userId', async (request, reply) => {
    const student = await studentService.getStudentByUserId(request.params.userId);
    return reply.send(student);
  });

  // Créer un profil étudiant
  fastify.post('/', {
    schema: {
      body: {
        type: 'object',
        required: ['user_id', 'matricule', 'first_name', 'last_name'],
        properties: {
          user_id: { type: 'string', format: 'uuid' },
          matricule: { type: 'string', maxLength: 30 },
          first_name: { type: 'string', maxLength: 30 },
          last_name: { type: 'string', maxLength: 30 },
          date_of_birth: { type: 'string' },
          department: { type: 'string', maxLength: 30 },
          level: { type: 'string', maxLength: 30 },
          status: { type: 'string', maxLength: 30 },
        },
      },
    },
  }, async (request, reply) => {
    const created = await studentService.createStudent(request.body);
    return reply.code(201).send(created);
  });

  // Mettre à jour le profil étudiant (protégé par JWT + vérification user_id)
  fastify.put('/:id', { preHandler: [verifyAuth] }, async (request, reply) => {
    const updated = await studentService.updateStudent(request.params.id, request.body, request.user);
    return reply.send(updated);
  });

  // Supprimer un profil étudiant
  fastify.delete('/:id', async (request, reply) => {
    const result = await studentService.deleteStudent(request.params.id);
    return reply.send(result);
  });
}

module.exports = studentRoutes;
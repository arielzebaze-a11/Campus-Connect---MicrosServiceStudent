const studentRepository = require('./student.repository');

class StudentService {
  async getAllStudents() {
    return await studentRepository.findAll();
  }

  async getStudentById(studentsId) {
    const student = await studentRepository.findById(studentsId);
    if (!student) {
      const error = new Error('Profil étudiant introuvable');
      error.statusCode = 404;
      throw error;
    }
    return student;
  }

  async getStudentByUserId(userId) {
    const student = await studentRepository.findByUserId(userId);
    if (!student) {
      const error = new Error('Aucun profil étudiant associé à ce compte utilisateur');
      error.statusCode = 404;
      throw error;
    }
    return student;
  }

  async createStudent(data) {
    const existing = await studentRepository.findByUserId(data.user_id);
    if (existing) {
      const error = new Error('Un profil étudiant existe déjà pour cet utilisateur');
      error.statusCode = 409;
      throw error;
    }
    return await studentRepository.create(data);
  }

  async updateStudent(studentsId, data, requester) {
    // Règle d'exception du cahier de conception : interdiction de modifier le matricule ou les clés techniques
    if (data.matricule !== undefined || data.user_id !== undefined || data.students_id !== undefined) {
      const error = new Error('Le matricule et les identifiants techniques sont en lecture seule');
      error.statusCode = 400;
      throw error;
    }

    const student = await this.getStudentById(studentsId);

    // Fragment opt du diagramme de séquence : vérifier que le user_id du JWT correspond au profil (sauf ADMIN)
    const isAdmin = ['ADMINISTRATEUR', 'ADMIN'].includes(requester?.role);
    if (requester && !isAdmin && student.user_id !== requester.user_id) {
      const error = new Error('Accès refusé : vous ne pouvez modifier que votre propre profil');
      error.statusCode = 403;
      throw error;
    }

    return await studentRepository.update(studentsId, data);
  }

  async deleteStudent(studentsId) {
    const deleted = await studentRepository.delete(studentsId);
    if (!deleted) {
      const error = new Error('Impossible de supprimer : étudiant introuvable');
      error.statusCode = 404;
      throw error;
    }
    return { message: 'Profil étudiant supprimé avec succès' };
  }

  // Traitement idempotent de l'événement Kafka
  async handleUserRegisteredEvent(event) {
    if (await studentRepository.isEventProcessed(event.event_id)) {
      return; // Événement déjà traité, on l'ignore
    }

    const matricule = event.matricule || `ETU-${Date.now().toString().slice(-6)}`;
    await studentRepository.create({
      user_id: event.user_id,
      matricule,
      first_name: event.first_name,
      last_name: event.last_name,
    });

    await studentRepository.markEventProcessed(event.event_id);
  }
}

module.exports = new StudentService();
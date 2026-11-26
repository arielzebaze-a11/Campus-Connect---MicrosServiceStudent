const pool = require('../../config/database');
const { randomUUID } = require('crypto');

class StudentRepository {
  async findAll() {
    const { rows } = await pool.query('SELECT * FROM students ORDER BY created_at DESC');
    return rows;
  }

  async findById(studentsId) {
    const { rows } = await pool.query('SELECT * FROM students WHERE students_id = $1', [studentsId]);
    return rows[0] || null;
  }

  async findByUserId(userId) {
    const { rows } = await pool.query('SELECT * FROM students WHERE user_id = $1', [userId]);
    return rows[0] || null;
  }

  async create(data) {
    const studentsId = randomUUID();
    const query = `
      INSERT INTO students (
        students_id, user_id, matricule, first_name, last_name,
        date_of_birth, department, level, status
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
      RETURNING *;
    `;
    const values = [
      studentsId,
      data.user_id,
      data.matricule,
      data.first_name,
      data.last_name,
      data.date_of_birth || null,
      data.department || null,
      data.level || null,
      data.status || 'ACTIF',
    ];
    const { rows } = await pool.query(query, values);
    return rows[0];
  }

  // Règle métier : seuls les champs modifiables sont mis à jour (jamais students_id, user_id, matricule, created_at)
  async update(studentsId, data) {
    const query = `
      UPDATE students
      SET
        first_name = COALESCE($1, first_name),
        last_name = COALESCE($2, last_name),
        date_of_birth = COALESCE($3, date_of_birth),
        department = COALESCE($4, department),
        level = COALESCE($5, level),
        status = COALESCE($6, status),
        updated_at = CURRENT_TIMESTAMP
      WHERE students_id = $7
      RETURNING *;
    `;
    const values = [
      data.first_name ?? null,
      data.last_name ?? null,
      data.date_of_birth ?? null,
      data.department ?? null,
      data.level ?? null,
      data.status ?? null,
      studentsId,
    ];
    const { rows } = await pool.query(query, values);
    return rows[0] || null;
  }

  async delete(studentsId) {
    const { rowCount } = await pool.query('DELETE FROM students WHERE students_id = $1', [studentsId]);
    return rowCount > 0;
  }

  // Idempotence Kafka : vérifie si l'événement a déjà été traité
  async isEventProcessed(eventId) {
    const { rows } = await pool.query('SELECT event_id FROM processed_events WHERE event_id = $1', [eventId]);
    return rows.length > 0;
  }

  async markEventProcessed(eventId) {
    await pool.query('INSERT INTO processed_events (event_id) VALUES ($1) ON CONFLICT DO NOTHING', [eventId]);
  }
}

module.exports = new StudentRepository();
const { Kafka } = require('kafkajs');
const studentService = require('../modules/students/student.service');

const kafka = new Kafka({
  clientId: 'student-service',
  brokers: (process.env.KAFKA_BROKERS || 'localhost:9092').split(','),
  retry: { retries: 3 },
});

const consumer = kafka.consumer({ groupId: 'student-service-group' });

async function startKafkaConsumer() {
  try {
    const topic = process.env.KAFKA_TOPIC_USER_REGISTERED || 'user.registered';
    await consumer.connect();
    await consumer.subscribe({ topic, fromBeginning: false });

    await consumer.run({
      eachMessage: async ({ message }) => {
        const event = JSON.parse(message.value.toString());
        const normalizedEvent = {
          event_id: event.event_id || event.eventId,
          user_id: event.user_id || event.userId,
          first_name: event.first_name || event.firstName,
          last_name: event.last_name || event.lastName,
          role: event.role,
        };
        if (['ETUDIANT', 'STUDENT'].includes(normalizedEvent.role)) {
          await studentService.handleUserRegisteredEvent(normalizedEvent);
        }
      },
    });
    console.log(`Consumer Kafka connecté au topic ${topic}`);
  } catch (err) {
    console.warn('Kafka non joignable en local (le serveur REST reste opérationnel) :', err.message);
  }
}

module.exports = { startKafkaConsumer };
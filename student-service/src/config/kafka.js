const { Kafka } = require('kafkajs');
const studentService = require('../modules/students/student.service');

const kafka = new Kafka({
  clientId: 'student-service',
  brokers: (process.env.KAFKA_BROKERS || 'localhost:9092').split(','),
  retry: { retries: 3 }
});

const consumer = kafka.consumer({ groupId: 'student-service-group' });

async function startKafkaConsumer() {
  try {
    await consumer.connect();
    await consumer.subscribe({ topic: 'user-registered', fromBeginning: false });

    await consumer.run({
      eachMessage: async ({ message }) => {
        const event = JSON.parse(message.value.toString());
        // On ne traite que les comptes ayant le rôle ETUDIANT
        if (event.role === 'ETUDIANT') {
          await studentService.handleUserRegisteredEvent(event);
        }
      },
    });
    console.log('Consumer Kafka connecté au topic user-registered');
  } catch (err) {
    console.warn('Kafka non joignable en local (le serveur REST reste opérationnel) :', err.message);
  }
}

module.exports = { startKafkaConsumer };
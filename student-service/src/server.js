try { require('dotenv').config(); } catch (_) {}
const app = require('./app');
const { registerWithEureka } = require('./config/eureka');
const { startKafkaConsumer } = require('./config/kafka');

const PORT = Number(process.env.PORT) || 8002;

async function start() {
  try {
    await app.listen({ port: PORT, host: '0.0.0.0' });
    registerWithEureka(PORT);
    await startKafkaConsumer();
  } catch (err) {
    app.log.error(err);
    process.exit(1);
  }
}

start();
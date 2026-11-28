const { Eureka } = require('eureka-js-client');

function registerWithEureka(port) {
  const host = process.env.INSTANCE_HOST || process.env.HOSTNAME || 'localhost';

  const client = new Eureka({
    instance: {
      app: 'STUDENT-SERVICE',
      hostName: host,
      ipAddr: host,
      statusPageUrl: `http://${host}:${port}/health`,
      port: {
        '$': port,
        '@enabled': 'true',
      },
      vipAddress: 'student-service',
      secureVipAddress: 'student-service',
      dataCenterInfo: {
        '@class': 'com.netflix.appinfo.InstanceInfo$DefaultDataCenterInfo',
        name: 'MyOwn',
      },
    },
    eureka: {
      host: process.env.EUREKA_HOST || 'localhost',
      port: Number(process.env.EUREKA_PORT) || 8761,
      servicePath: '/eureka/apps/',
      maxRetries: 3,
    },
  });

  client.start((error) => {
    if (error) {
      console.warn('Eureka non disponible pour le moment (mode autonome actif) :', error.message);
    } else {
      console.log('student-service enregistré auprès de Eureka Server');
    }
  });

  return client;
}

module.exports = { registerWithEureka };
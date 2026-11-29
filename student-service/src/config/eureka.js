const { Eureka } = require('eureka-js-client');

function registerWithEureka(port) {
  const host = process.env.INSTANCE_HOST || process.env.HOSTNAME || 'localhost';
  const instanceProtocol = process.env.INSTANCE_PROTOCOL || (host.endsWith('.onrender.com') ? 'https' : 'http');
  const eurekaPort = Number(process.env.EUREKA_PORT) || 8761;
  const eurekaSsl = process.env.EUREKA_SSL === 'true' || eurekaPort === 443;

  const client = new Eureka({
    instance: {
      app: 'STUDENT-SERVICE',
      hostName: host,
      ipAddr: host,
      statusPageUrl: `${instanceProtocol}://${host}/health`,
      healthCheckUrl: `${instanceProtocol}://${host}/health`,
      homePageUrl: `${instanceProtocol}://${host}/`,
      port: {
        '$': instanceProtocol === 'https' ? 443 : port,
        '@enabled': instanceProtocol !== 'https',
      },
      securePort: {
        '$': 443,
        '@enabled': instanceProtocol === 'https',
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
      port: eurekaPort,
      ssl: eurekaSsl,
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
async function verifyAuth(request, reply) {
  try {
    if (request.headers.authorization) {
      await request.jwtVerify();
      if (!request.user.user_id) {
        request.user.user_id = request.user.userId || request.user.sub;
      }
      return;
    }

    // Mode test Postman sans Gateway : lecture des en-têtes simulés si présents
    if (process.env.NODE_ENV !== 'production' && request.headers['x-user-id']) {
      request.user = {
        user_id: request.headers['x-user-id'],
        role: request.headers['x-user-role'] || 'ETUDIANT',
      };
      return;
    }

    return reply.code(401).send({ error: 'Jeton JWT manquant ou invalide' });
  } catch (err) {
    return reply.code(401).send({ error: 'Jeton JWT expiré ou mal formé' });
  }
}

module.exports = { verifyAuth };
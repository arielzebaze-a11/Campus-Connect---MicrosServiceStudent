# Student Service (`student-service`) — CampusConnect

Microservice de gestion des profils étudiants de l'écosystème **CampusConnect**. Il gère le cycle de vie des profils académiques (création, consultation, mise à jour, suppression), garantit l'immutabilité du matricule, applique le contrôle d'accès par rôle (RBAC) et synchronise automatiquement les inscriptions via **Apache Kafka**.

---

## Architecture & Stack Technique

- **Runtime & Framework :** Node.js / Fastify (Port `8002`)
- **Base de données :** PostgreSQL (`student_db`, Port `5434` en local via Docker / `5432` en réseau interne Docker)
- **Messaging (Événements) :** Apache Kafka (`kafkajs`) — Consommation idempotente du topic `user-registered`
- **Service Discovery :** Netflix Eureka (`eureka-js-client`)
- **Sécurité :** Authentification par jeton JWT (`Authorization: Bearer <token>`) ou en-têtes injectés par l'API Gateway (`x-user-id`, `x-user-role`)
- **Tests :** Vitest & Supertest

---

## Prérequis

- **Node.js** (v18+ recommandé) et **npm**
- **Docker** et **Docker Compose**

---

## Installation et Configuration

1. **Accéder au répertoire du service :**
   ```bash
   cd campusconnect-infra/student-service
   ```

2. **Installer les dépendances :**
   ```bash
   npm install
   ```

3. **Configurer les variables d'environnement :**
   Copiez le fichier d'exemple `.env.example` vers `.env` :
   ```bash
   cp .env.example .env
   ```

   Contenu type du fichier `.env` pour le développement local :
   ```env
   PORT=8002
   HOST=0.0.0.0

   # Base de données PostgreSQL (campus-postgres-student)
   DB_HOST=localhost
   DB_PORT=5434
   DB_NAME=student_db
   DB_USER=campus_student
   DB_PASSWORD=student_password_dev

   # Sécurité JWT (doit correspondre à la clé de auth-service)
   JWT_SECRET=votre_cle_secrete_jwt_partagee

   # Kafka & Eureka
   KAFKA_BROKERS=localhost:9092
   KAFKA_CLIENT_ID=student-service
   KAFKA_GROUP_ID=student-service-group
   EUREKA_HOST=localhost
   EUREKA_PORT=8761
   ```

---

## Démarrage du Système

### Option 1 : Mode Développement Local (Base de données Docker + API en local)

Idéal pour développer et tester le service rapidement avec rechargement automatique (`nodemon`).

1. **Démarrer le conteneur PostgreSQL (`campus-postgres-student`) :**
   ```bash
   cd ~/Documents/CampusConnect/campusconnect-infra
   docker compose up -d postgres-student
   ```

2. **Initialiser les tables de la base de données (`students` et `processed_events`) :**
   ```bash
   cd ~/Documents/CampusConnect/campusconnect-infra/student-service
   docker exec -i campus-postgres-student psql -U campus_student -d student_db < init.sql
   ```

3. **Lancer le serveur Fastify :**
   ```bash
   npm run dev
   ```
   > **Note :** Si Kafka (`9092`) et Eureka (`8761`) ne sont pas démarrés, le service bascule automatiquement en **mode autonome** et reste 100 % fonctionnel pour les requêtes REST.

---

### Option 2 : Mode Écosystème Complet (Docker Compose)

Pour exécuter le microservice avec l'ensemble de l'infrastructure (**Eureka**, **Config Server**, **Kafka**, **API Gateway**, **Auth Service** et **PostgreSQL**) :

```bash
cd ~/Documents/CampusConnect/campusconnect-infra
docker compose up -d --build
```

---

## Endpoints de l'API REST

**URL de base (Directe) :** `http://localhost:8002/api/students`  
**URL via API Gateway :** `http://localhost:<PORT_GATEWAY>/api/students`

| Méthode | Endpoint | Description | Accès / Règles |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/students` | Créer un profil étudiant | Public / Interne |
| `GET` | `/api/students` | Lister tous les étudiants | Public / Authentifié |
| `GET` | `/api/students/:id` | Récupérer un étudiant par son `students_id` (UUID) | Public / Authentifié |
| `GET` | `/api/students/user/:userId` | Récupérer un étudiant par son `user_id` (lien `auth-service`) | Public / Authentifié |
| `PUT` | `/api/students/:id` | Mettre à jour un profil étudiant | **Propriétaire (`ETUDIANT`) ou `ADMINISTRATEUR`** |
| `DELETE` | `/api/students/:id` | Supprimer un profil étudiant | **`ADMINISTRATEUR`** |

### Exemple de requête `POST /api/students`
```json
{
  "user_id": "550e8400-e29b-41d4-a716-446655440001",
  "matricule": "23U2650",
  "first_name": "Ariel",
  "last_name": "Leperfectionniste",
  "date_of_birth": "2002-05-14",
  "department": "Informatique",
  "level": "Licence 3"
}
```

### Règles métier appliquées
- **Immutabilité :** Le champ `matricule` et les identifiants (`students_id`, `user_id`) ne peuvent pas être modifiés via `PUT` (retourne `400 Bad Request`).
- **RBAC (Contrôle d'accès) :** Un utilisateur avec le rôle `ETUDIANT` ne peut modifier que son propre profil (`user_id` correspondant au jeton JWT / header `x-user-id`), sinon l'API retourne `403 Forbidden`.
- **Idempotence Kafka :** Chaque événement `user-registered` est enregistré dans la table `processed_events` via son `event_id` afin d'éviter toute création de doublon.

---

## Intégration API Gateway

Configuration de routage recommandée pour le responsable de l'API Gateway :

```yaml
spring:
  cloud:
    gateway:
      routes:
        - id: student-service
          uri: lb://STUDENT-SERVICE
          predicates:
            - Path=/api/students/**
```

---

## Exécution des Tests Automatisés

Pour exécuter les tests unitaires et les tests d'intégration (nécessite que `campus-postgres-student` soit démarré) :

```bash
npm test
```

---

## Structure du Projet

```text
student-service/
├── src/
│   ├── config/          # Connexion PostgreSQL, configuration Kafka et client Eureka
│   ├── middlewares/     # Vérification JWT et extraction des rôles (RBAC)
│   ├── modules/
│   │   └── students/    # Controller, Service (règles métier), Repository (SQL) et Routes
│   ├── app.js           # Configuration de l'instance Fastify et des plugins
│   └── server.js        # Point d'entrée de l'application
├── tests/
│   ├── unit/            # Tests unitaires des règles métier et de l'idempotence
│   └── integration/     # Tests des routes API avec PostgreSQL
├── Dockerfile           # Image Docker du microservice
├── init.sql             # Script de création des tables PostgreSQL
├── .env.example         # Modèle des variables d'environnement
└── package.json         # Dépendances et scripts npm
```
# CampusConnect — Infrastructure socle

Socle partagé du projet **CampusConnect** (INF4057) : configuration centralisée, découverte de services, bases de données et bus de messages. Il se lance en une commande, **sans rien modifier dans ce dépôt** : chaque membre branche simplement son service dessus.

| Composant | Rôle | Port hôte par défaut | URL |
|---|---|---|---|
| `config-server` | Spring Cloud Config Server (mode *native*, lit `config-repo/`) | 8888 | http://localhost:8888 |
| `eureka-server` | Registre de services Netflix Eureka | 8761 | http://localhost:8761 |
| `kafka` | Broker Kafka (mode KRaft, sans Zookeeper) | 9092 | `localhost:9092` |
| `postgres-auth` | Base `auth_db` du service d'authentification | 5433 | `localhost:5433` |
| `postgres-student` | Base `student_db` du service étudiants | 5434 | `localhost:5434` |

Tous les ports sont liés à `127.0.0.1` : rien n'est exposé sur le réseau du campus.

## 1. Démarrage rapide

**Prérequis** : Git, Docker et Docker Compose v2 (`docker compose version`).

```bash
git clone https://github.com/tamssonna2-png/campusconnect-infra.git
cd campusconnect-infra
cp .env.example .env
docker compose up -d --build
```

```bash
docker compose ps                                   # tout doit être "healthy"
curl -s http://localhost:8888/auth-service/dev,docker   # JSON avec les propriétés d'auth-service
```

Eureka est visible dans le navigateur : http://localhost:8761

### Commandes utiles

```bash
docker compose logs -f config-server     # suivre les logs d'un service
docker compose restart config-server     # redémarrer un composant
docker compose down                      # arrêter (données conservées)
docker compose down -v                   # arrêter ET effacer les bases et Kafka
```

## 2. Variables 


| Variable | Défaut | Usage |
|---|---|---|
| `POSTGRES_AUTH_PORT` / `POSTGRES_STUDENT_PORT` | 5433 / 5434 | Port hôte des bases |
| `KAFKA_PORT` | 9092 | Port hôte de Kafka |
| `EUREKA_SERVER_PORT` | 8761 | Port hôte d'Eureka |
| `CONFIG_SERVER_PORT` | 8888 | Port hôte du Config Server |
| `POSTGRES_*_DB`, `_USER`, `_PASSWORD` | voir `.env.example` | Identifiants de dev |


## 3. Brancher son service

### Noms imposés

Le `spring.application.name` doit être **exactement** celui-ci, sinon le Config Server ne trouve pas votre fichier de configuration.

| Service | `spring.application.name` | Port | Base | Fichiers de config |
|---|---|---|---|---|
| Auth | `auth-service` | 8001 | `auth_db` (5433) | `auth-service-dev.yml`, `auth-service-docker.yml` |
| Student | `student-service` | 8002 | `student_db` (5434) | `student-service-dev.yml`, `student-service-docker.yml` |
| Gateway | `gateway` | 8080 | — | `gateway-dev.yml` |

Les autres services (course, enrollment, payment, notification…) suivent la même convention : ajoutez `<nom>-dev.yml` (et `<nom>-docker.yml` si besoin) dans `config-repo/`.

### Dépendances Maven

```xml
<dependency>
  <groupId>org.springframework.cloud</groupId>
  <artifactId>spring-cloud-starter-config</artifactId>
</dependency>
<dependency>
  <groupId>org.springframework.cloud</groupId>
  <artifactId>spring-cloud-starter-netflix-eureka-client</artifactId>
</dependency>
```

Versions à utiliser (alignées sur le socle) : Spring Boot **3.3.5**, Spring Cloud **2023.0.3**. Le gateway utilise en plus `spring-cloud-starter-gateway` et `spring-cloud-starter-loadbalancer`.

### `application.yml` de votre service

```yaml
spring:
  application:
    name: auth-service            
  config:
    import: configserver:${CONFIG_SERVER_URL:http://localhost:8888}
  profiles:
    active: ${SPRING_PROFILES_ACTIVE:dev}
```

### Deux façons de lancer son service

| | Profils | `CONFIG_SERVER_URL` | Eureka | Kafka | Postgres |
|---|---|---|---|---|---|
| **Depuis l'IDE** (Eclipse / VS Code) | `dev` (défaut) | `http://localhost:8888` (défaut) | `localhost:8761` | `localhost:9092` | `localhost:5433` / `5434` |
| **Dans un conteneur** | `dev,docker` | `http://config-server:8888` | `eureka-server:8761` | `kafka:29092` | `postgres-auth:5432` / `postgres-student:5432` |

L'ordre `dev,docker` compte : le dernier profil l'emporte, donc `docker` remplace les adresses `localhost` de `dev`.

### Lancer son service dans Docker

Dans **votre** dépôt de service, un `docker-compose.yml` qui rejoint le réseau du socle (créé par ce dépôt, il doit donc être démarré avant) :

```yaml
services:
  auth-service:
    build: .
    container_name: campus-auth-service
    ports:
      - "8001:8001"
    environment:
      SPRING_PROFILES_ACTIVE: dev,docker
      CONFIG_SERVER_URL: http://config-server:8888
    restart: on-failure
    networks:
      - campus-net

networks:
  campus-net:
    external: true
```

`restart: on-failure` est utile car un `depends_on` ne peut pas viser un service d'un autre fichier compose : si le Config Server n'est pas encore prêt, votre service redémarre jusqu'à ce qu'il le soit.

### Gateway

`gateway-dev.yml` définit déjà deux routes vers les services via Eureka :

- `/auth/**` → `lb://auth-service`
- `/students/**` → `lb://student-service`


## 4. Modifier la configuration partagée

Le Config Server lit directement les fichiers de `config-repo/` (monté en lecture seule). Pas besoin de commit pour qu'il les voie.

1. Éditez le fichier dans `config-repo/`.
2. Redémarrez le service concerné pour qu'il relise sa configuration.
3. Commitez et poussez : `config-repo/` fait partie de ce dépôt, tout le monde doit avoir la même version.

Structure :

```
config-repo/
├── application.yml            # commun à tous les services (profil IDE)
├── application-docker.yml     # commun, remplace les adresses en mode conteneur
├── <service>-dev.yml          # config propre à un service (IDE)
└── <service>-docker.yml       # config propre à un service (conteneur)
```

## 7. Contenu du dépôt

```
campusconnect-infra/
├── docker-compose.yml     # socle : config, eureka, kafka, 2 × postgres
├── .env.example           # variables à copier vers .env
├── config-repo/           # configuration centralisée (servie par le Config Server)
├── config-server/         # Spring Cloud Config Server (Dockerfile + sources)
└── eureka-server/         # Netflix Eureka Server (Dockerfile + sources)
```

### Checklist rapide pour `auth-service` et `student-service`

- **Dépendances Maven** : ajoutez `spring-cloud-starter-config`, `spring-cloud-starter-netflix-eureka-client`, `spring-boot-starter-data-jpa` et `postgresql` (en plus de `spring-boot-starter-web` / `spring-kafka` selon vos besoins).
- **Ne dupliquez pas la config** : laissez le Config Server gérer `server.port` (`8001` pour `auth-service`, `8002` pour `student-service`), `spring.datasource.*`, `eureka.*` et `spring.kafka.*`.
- **Préfixe des routes** : les contrôleurs de `auth-service` doivent être sous `/auth/...` et ceux de `student-service` sous `/students/...` (le Gateway transmet `/auth/**` et `/students/**` sans retirer le préfixe).
- **Tester son branchement** :
  1. Vérifier que la config est bien servie : `curl -s http://localhost:8888/student-service/dev`
  2. Vérifier la présence dans Eureka : http://localhost:8761
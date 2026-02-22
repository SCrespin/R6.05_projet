# IUT Movie Project 🎬

> API REST de gestion de bibliothèque de films, développée dans le cadre du cours R6.05 à l'IUT.

[![Node.js](https://img.shields.io/badge/Node.js-v14+-green)](https://nodejs.org/)
[![Hapi.js](https://img.shields.io/badge/Hapi.js-20.x-orange)](https://hapi.dev/)
[![License](https://img.shields.io/badge/license-ISC-blue)](LICENSE)

---

## 📋 Présentation du projet

Ce projet est une **API REST** permettant de gérer une bibliothèque de films. Elle propose :

- **Authentification JWT** avec gestion des rôles (`user`, `admin`)
- **Gestion des utilisateurs** : inscription, connexion, mise à jour, suppression
- **Gestion des films** : CRUD complet (réservé aux admins), consultation pour tous les utilisateurs authentifiés
- **Favoris** : chaque utilisateur peut ajouter/supprimer des films de ses favoris
- **Notifications e-mail** : envoi d'e-mails de bienvenue, de notification lors d'ajout/mise à jour de film
- **Export CSV asynchrone** : export de la bibliothèque de films par e-mail via RabbitMQ
- **Documentation Swagger** : documentation interactive de l'API

---

## 🛠 Stack technique

| Composant       | Technologie                          |
|-----------------|--------------------------------------|
| Framework HTTP  | [Hapi.js](https://hapi.dev/) v20     |
| ORM             | [Objection.js](https://vincit.github.io/objection.js/) v2 + [Knex.js](https://knexjs.org/) |
| Base de données | MariaDB / MySQL                      |
| Authentification| [@hapi/jwt](https://hapi.dev/module/jwt/) (HS512) |
| Validation      | [Joi](https://joi.dev/)              |
| File de messages| [RabbitMQ](https://www.rabbitmq.com/) via `amqplib` |
| E-mails         | [Nodemailer](https://nodemailer.com/) |
| Chiffrement     | Package local `@crespin/iut-encrypt` (SHA-1) |
| Tests           | [@hapi/lab](https://hapi.dev/module/lab/) + [@hapi/code](https://hapi.dev/module/code/) |
| Documentation   | [hapi-swagger](https://github.com/hapi-pal/hapi-swagger) |

---

## 📦 Prérequis

- [Node.js](https://nodejs.org/) v14+
- [Docker](https://www.docker.com/) (pour MariaDB et RabbitMQ)
- npm

---

## ⚙️ Variables d'environnement

Créez un fichier `.env` à la racine du projet `iut-project/` en vous basant sur `.env.example` :

```env
# ─── Base de données ────────────────────────────────────────────────────────────
DB_HOST=localhost          # Hôte MySQL/MariaDB
DB_PORT=3307               # Port (3307 si Docker avec mapping 3307:3306)
DB_USER=root               # Utilisateur MySQL
DB_PASSWORD=hapi           # Mot de passe MySQL
DB_DATABASE=user           # Nom de la base de données

# ─── E-mail (SMTP) ──────────────────────────────────────────────────────────────
MAIL_HOST=smtp.ethereal.email   # Serveur SMTP (Ethereal pour les tests)
MAIL_PORT=587                   # Port SMTP
MAIL_USER=your_ethereal_user    # Identifiant SMTP
MAIL_PASS=your_ethereal_pass    # Mot de passe SMTP
```

> **Note :** Pour les tests, utilisez [Ethereal Email](https://ethereal.email/) qui intercepte les e-mails sans les envoyer réellement. Créez un compte gratuit sur le site pour obtenir vos identifiants.

> **RabbitMQ :** L'URL de connexion est codée en dur à `amqp://localhost`. Si votre RabbitMQ tourne sur un autre hôte ou port, modifiez `lib/services/export.js`.

---

## 🚀 Installation et démarrage

### 1. Cloner le dépôt

```bash
git clone https://github.com/SCrespin/R6.05_projet.git
cd R6.05_projet
```

### 2. Installer les dépendances

```bash
npm install
```

### 3. Démarrer les services via Docker

```bash
# MariaDB (port 3307 exposé)
docker run -d \
  --name iut-mariadb \
  -e MYSQL_ROOT_PASSWORD=hapi \
  -e MYSQL_DATABASE=user \
  -p 3307:3306 \
  mariadb:latest

# RabbitMQ avec interface de management (ports 5672 et 15672)
docker run -d \
  --hostname my-rabbit \
  --name iut-rabbitmq \
  -p 5672:5672 \
  -p 15672:15672 \
  rabbitmq:3-management
```

### 4. Configurer l'environnement

```bash
cp .env.example .env
# Éditez .env avec vos valeurs
```

### 5. Exécuter les migrations

```bash
npx knex migrate:latest
```

> Les migrations créent automatiquement les tables : `user`, `movie`, `favorite`.

### 6. Lancer l'application

```bash
npm start
```

L'API est disponible sur **`http://localhost:3000`**  
La documentation Swagger est disponible sur **`http://localhost:3000/documentation`**

---

## 🧪 Tests

Les tests sont écrits avec `@hapi/lab` et `@hapi/code` :

```bash
npm test
```

Un rapport de couverture de code est généré automatiquement (`-L` flag).

---

## 📚 Documentation de l'API

Une fois le serveur lancé, accédez à la documentation interactive Swagger :  
👉 **http://localhost:3000/documentation**

### Résumé des endpoints

#### Utilisateurs

| Méthode | Route           | Auth         | Description                  |
|---------|-----------------|--------------|------------------------------|
| POST    | `/user`         | ❌ Aucune    | Inscription d'un nouvel utilisateur |
| POST    | `/user/login`   | ❌ Aucune    | Connexion (retourne un token JWT) |
| PATCH   | `/user/{id}`    | ✅ Admin     | Mise à jour d'un utilisateur |
| DELETE  | `/user/{id}`    | ✅ Admin     | Suppression d'un utilisateur |

#### Films

| Méthode | Route           | Auth            | Description              |
|---------|-----------------|-----------------|--------------------------|
| POST    | `/movie`        | ✅ Admin        | Créer un film            |
| GET     | `/movies`       | ✅ User / Admin | Lister tous les films    |
| PATCH   | `/movie/{id}`   | ✅ Admin        | Mettre à jour un film    |
| DELETE  | `/movie/{id}`   | ✅ Admin        | Supprimer un film        |

#### Favoris

| Méthode | Route                   | Auth            | Description                  |
|---------|-------------------------|-----------------|------------------------------|
| POST    | `/movie/{id}/favorite`  | ✅ User / Admin | Ajouter un film aux favoris  |
| DELETE  | `/movie/{id}/favorite`  | ✅ User / Admin | Retirer un film des favoris  |

#### Export

| Méthode | Route             | Auth        | Description                                    |
|---------|-------------------|-------------|------------------------------------------------|
| GET     | `/export/movies`  | ✅ Admin    | Demander un export CSV par e-mail (asynchrone) |

### Authentification

Les endpoints protégés nécessitent un header HTTP :

```
Authorization: Bearer <votre_token_jwt>
```

Le token est obtenu via `POST /user/login` et est valide **4 heures**.

---

## 🗄️ Schéma de la base de données

```
┌─────────────────────┐       ┌─────────────────────┐
│        user         │       │        movie         │
├─────────────────────┤       ├─────────────────────┤
│ id (PK)             │       │ id (PK)             │
│ firstName           │       │ title               │
│ lastName            │       │ description         │
│ username            │       │ releaseDate         │
│ mail                │       │ director            │
│ password (SHA-1)    │       │ createdAt           │
│ scope (JSON array)  │       │ updatedAt           │
│ createdAt           │       └─────────────────────┘
│ updatedAt           │              ▲
└─────────────────────┘              │
         │                   ┌─────────────────────┐
         │                   │      favorite       │
         └──────────────────►├─────────────────────┤
                             │ user_id (FK)        │
                             │ movie_id (FK)       │
                             └─────────────────────┘
```

---

## 📁 Structure du projet

```
iut-project/
├── lib/
│   ├── index.js            # Point d'entrée de l'application Hapi
│   ├── auth/               # Configuration de l'authentification JWT
│   ├── migrations/         # Migrations Knex (schéma BDD)
│   │   ├── 0-user.js
│   │   ├── 1-user-extras.js
│   │   ├── 2-user-scope.js
│   │   └── 3-movie-favorite.js
│   ├── models/             # Modèles Objection.js
│   │   ├── user.js
│   │   └── movie.js
│   ├── routes/             # Définition des routes Hapi
│   │   ├── user.js
│   │   ├── users.js
│   │   ├── movie.js
│   │   ├── favorites.js
│   │   └── export.js
│   ├── services/           # Logique métier
│   │   ├── user.js
│   │   ├── movie.js
│   │   ├── mail.js
│   │   └── export.js
│   └── plugins/            # Plugins Hapi (swagger, auth…)
├── server/                 # Configuration du serveur Hapi
├── test/                   # Tests avec @hapi/lab
├── knexfile.js             # Configuration Knex
├── package.json
├── .env.example            # Template des variables d'environnement
└── .gitignore
```

---

## 🔒 Sécurité

- Les mots de passe sont hachés en **SHA-1** via le package `@crespin/iut-encrypt`
- Les tokens JWT sont signés avec l'algorithme **HS512**
- Les scopes Hapi sont utilisés pour le **contrôle d'accès par rôle** (RBAC)
- Le fichier `.env` est exclu du dépôt Git

---

## 👤 Auteur

**Soane Crespin** — IUT BUT3, Module R6.05

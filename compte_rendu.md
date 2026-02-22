# Compte Rendu — Projet R6.05 : API REST de gestion de films

**Auteur :** Soane Crespin  
**Module :** R6.05 — Développement Back-End avancé  
**Année :** BUT Informatique 3ème année  

---

## 1. Présentation du projet

Ce projet consiste en la réalisation d'une **API REST** complète de gestion d'une bibliothèque de films. L'application permet à des utilisateurs de consulter une liste de films, de gérer leurs favoris, et à des administrateurs de gérer l'ensemble du catalogue. Elle intègre également un système de notifications par e-mail et un mécanisme d'export asynchrone via une file de messages.

L'objectif pédagogique principal était de mettre en œuvre un ensemble de concepts avancés du développement back-end avec Node.js, en utilisant le framework **Hapi.js** et son écosystème.

---

## 2. Architecture de l'application

L'application repose sur une architecture **MVC** (Modèle-Vue-Contrôleur), adaptée au contexte API :

- **Routes** (`lib/routes/`) : définissent les endpoints HTTP, la validation des entrées et délèguent la logique aux services.
- **Services** (`lib/services/`) : contiennent la logique métier (création d'utilisateur, authentification, gestion des films, envoi d'e-mails, export CSV).
- **Modèles** (`lib/models/`) : définissent les entités de la base de données via Objection.js (ORM) et les schémas de validation Joi.
- **Migrations** (`lib/migrations/`) : gèrent l'évolution du schéma de la base de données de façon versionnée via Knex.js.

L'architecture suit les conventions **hapipal** (haute-couture), permettant un enregistrement automatique des routes, services et modèles par convention de nommage de fichiers.

---

## 3. Choix techniques

### 3.1 Framework : Hapi.js

Le choix de **Hapi.js** (v20) s'est imposé dans le cadre du cours. Ce framework se distingue d'Express par sa philosophie « configuration over code » : les routes définissent explicitement leurs options (auth, validation, tags) ce qui améliore la lisibilité et la maintenabilité. L'écosystème **hapipal** (haute-couture, schmervice, schwifty) facilite l'organisation du code en modules indépendants chargés automatiquement.

### 3.2 Base de données : MariaDB + Knex + Objection.js

**Knex.js** a été choisi comme query builder pour sa gestion des migrations versionnées, permettant de faire évoluer le schéma de façon contrôlée sur n'importe quel environnement. **Objection.js** (ORM basé sur Knex) a été utilisé pour la définition des modèles et des relations entre entités (notamment la relation many-to-many entre `user` et `movie` via la table `favorite`).

La base de données est déployée via **Docker** (image MariaDB officielle) pour garantir la portabilité et l'isolation de l'environnement.

### 3.3 Authentification : JWT (JSON Web Tokens)

L'authentification est implémentée via le plugin **@hapi/jwt**. À la connexion, un token JWT est généré et signé avec l'algorithme **HS512** (HMAC-SHA512). Le token embarque les informations de l'utilisateur (id, prénom, nom, email, scope) et a une durée de vie de **4 heures**.

Le contrôle d'accès par rôle (**RBAC**) est géré via les **scopes** Hapi : chaque route peut exiger un scope particulier (`user` ou `admin`), Hapi vérifiant automatiquement que le token présenté contient le scope requis.

### 3.4 Chiffrement des mots de passe

Les mots de passe sont hachés via un package local `@crespin/iut-encrypt` (utilisant SHA-1). Bien que SHA-1 ne soit pas recommandé pour la production (il faudrait préférer bcrypt), cela correspond aux contraintes du cours.

### 3.5 File de messages : RabbitMQ

Pour l'export CSV de la bibliothèque de films, une architecture **asynchrone par message** a été mise en place avec **RabbitMQ** et la bibliothèque `amqplib`. 

Le flux est le suivant :
1. L'administrateur appelle `GET /export/movies`
2. L'API publie un message dans la queue `export_movies` contenant l'e-mail de l'admin
3. L'API répond immédiatement avec un code **202 Accepted**
4. Un worker (consumer RabbitMQ dans `ExportService`) consomme le message en arrière-plan, génère le CSV et l'envoie par e-mail

Ce choix permet de ne pas bloquer la requête HTTP pendant la génération du CSV (qui peut être longue si la base contient beaucoup de films) et d'assurer la fiabilité de l'envoi (les messages persistent sur RabbitMQ même en cas de crash temporaire du worker).

### 3.6 Notifications e-mail : Nodemailer

**Nodemailer** a été choisi pour l'envoi d'e-mails car il s'intègre facilement à n'importe quel serveur SMTP. Pour les tests et le développement, **Ethereal Email** (service de mailbox fictive) est utilisé : les e-mails sont capturés et consultables en ligne sans être réellement envoyés. Les identifiants SMTP sont configurables via les variables d'environnement (`MAIL_HOST`, `MAIL_PORT`, `MAIL_USER`, `MAIL_PASS`).

Trois types d'e-mails sont envoyés :
- **E-mail de bienvenue** à l'inscription d'un nouvel utilisateur
- **Notification nouveau film** à tous les utilisateurs lors de l'ajout d'un film
- **Notification mise à jour** aux utilisateurs qui ont le film en favoris lors d'une modification
- **Export CSV** attaché à un e-mail envoyé à l'administrateur demandeur

### 3.7 Validation des données : Joi

Toutes les entrées API sont validées via **Joi** au niveau des routes Hapi. Cela garantit que les données reçues sont conformes au format attendu avant même d'atteindre la couche service, réduisant les risques d'erreurs et d'injections.

### 3.8 Documentation : hapi-swagger

Une documentation interactive **Swagger UI** est automatiquement générée via le plugin `hapi-swagger`. Les routes sont annotées avec des tags, des exemples et des descriptions Joi, ce qui rend la documentation à jour en permanence.

### 3.9 Tests : @hapi/lab + @hapi/code

Les tests sont écrits avec le framework de test officiel de l'écosystème Hapi. `@hapi/lab` fournit le runner de tests et `@hapi/code` les assertions. Un rapport de couverture de code est généré à chaque exécution.

---

## 4. Schéma de la base de données

Trois tables constituent le cœur du modèle de données :

- **`user`** : stocke les informations des utilisateurs (firstName, lastName, username, mail, password hashé, scope JSON)
- **`movie`** : stocke les films (title, description, releaseDate, director)
- **`favorite`** : table de jonction many-to-many entre `user` et `movie`

Les migrations Knex permettent de créer et mettre à jour ce schéma de façon reproductible.

---

## 5. Difficultés rencontrées

- **Gestion des scopes JWT** : le token JWT devait embarquer l'`id` utilisateur pour que les routes de favoris puissent identifier l'utilisateur sans faire une requête BDD supplémentaire. Cela a nécessité de mettre à jour la méthode `login` du service utilisateur.
- **Consumer RabbitMQ démarré au boot** : le `ExportService` démarre son consumer RabbitMQ dès l'instanciation, ce qui peut poser problème si RabbitMQ n'est pas encore disponible. Une gestion d'erreur avec `catch` a été ajoutée pour éviter de crasher le serveur.
- **Knexfile et WSL** : le `knexfile.js` tente de lire `/etc/resolv.conf` pour détecter l'hôte WSL dynamique. Sur Windows natif, cela génère une erreur ; une gestion try/catch serait préférable en production.

---

## 6. Conclusion

Ce projet a permis de mettre en pratique de nombreuses notions avancées du développement back-end : framework Hapi.js avec son écosystème hapipal, ORM Objection.js, authentification JWT avec RBAC, messagerie asynchrone RabbitMQ, envoi d'e-mails avec Nodemailer, et documentation Swagger automatique. L'utilisation de Docker pour les services tiers (MariaDB, RabbitMQ) garantit la portabilité de l'environnement de développement.

# Bornes de recharge

Réservation de bornes de recharge pour véhicules électriques : une API REST (Node.js, TypeScript, Express, MongoDB, Zod) et un front React qui la consomme.

## Démarrage rapide

```bash
git clone https://github.com/Rivalz58/Bornes-de-recharge.git && cd Bornes-de-recharge
cp .env.example .env
docker compose up --build
```

Puis, dans un autre terminal, charger les données de démonstration :

```bash
docker compose exec mongo mongosh bornes /scripts/seed.js
```

Le front est sur <http://localhost:8080>, la documentation de l'API sur <http://localhost:3000/docs>.

## Prérequis

- Docker avec Docker Compose v2
- Git
- Ports 8080, 3000 (modifiables avec `WEB_PORT` et `PORT` dans `.env`) et 27017 libres
- Node.js 22.18 ou plus récent, pour lancer les tests ou développer hors conteneur

## Commandes

| Action | Commande |
|---|---|
| Préparer la configuration | `cp .env.example .env` |
| Lancer | `docker compose up --build` |
| Arrêter, en conservant les données | `docker compose down` |
| Arrêter et effacer les données | `docker compose down -v` |
| Charger les données de démonstration | `docker compose exec mongo mongosh bornes /scripts/seed.js` |
| Voir les index | `docker compose exec mongo mongosh bornes --eval "printjson(db.stations.getIndexes()); printjson(db.reservations.getIndexes())"` |

- front : <http://localhost:8080>
- API : <http://localhost:3000>
- documentation interactive : <http://localhost:3000/docs>
- document OpenAPI : <http://localhost:3000/openapi.json>

Le script de démonstration est relançable : il vide les deux collections puis réinsère 4 bornes et 10 réservations. Il cible la base `bornes`, la valeur de `MONGO_DB` dans `.env.example`.

## Parcours de démonstration

Depuis le front, une fois les données chargées. Le formulaire propose demain de 14 h à 15 h.

| Étape | Action | Résultat |
|---|---|---|
| 1 | Ouvrir « Part-Dieu », réserver demain de 16 h à 17 h en `CCS` | Réservation enregistrée, elle apparaît dans la liste |
| 2 | Réserver de 16 h 30 à 17 h 30 | Refus 409 : chevauchement |
| 3 | Réserver de 17 h à 18 h | Acceptée : bord à bord |
| 4 | Réserver de 19 h à 20 h avec un véhicule `TYPE2` | Refus 422 : connecteur incompatible |
| 5 | Réserver de 19 h à 21 h 01 en `CCS` | Refus 422 : plus de 120 minutes |
| 6 | Laisser « Conducteur » vide, énergie à -3 | Refus 400, champ par champ |
| 7 | Annuler la réservation de 16 h, puis la refaire | Le créneau est libéré, sans recharger la page |

## Tests

MongoDB doit tourner, l'API n'est pas nécessaire :

```bash
docker compose up -d mongo
npm ci
npm test
```

| Fichier | Niveau | Ce qui est couvert |
|---|---|---|
| `test/reservation-schema.test.ts` | Unitaire | Le schéma Zod : réservation valide, fin avant ou égale au début, valeurs hors domaine |
| `test/reservations.test.ts` | Intégration, service et MongoDB | Chevauchement partiel, inclus, englobant et identique, bord à bord, disponibilité, créneau libéré par une annulation, autre borne, borne inconnue ; pour chaque contrainte, les cas acceptés, refusés et à la limite |
| `test/http.test.ts` | Intégration, de la requête HTTP à MongoDB | Les statuts 201, 400, 404, 409 et 422 et le corps des erreurs |

Les tests utilisent une base à part, `bornes-test`, vidée avant chaque test : les données de démonstration ne sont pas touchées. `npm run check` vérifie les types du code et des tests.

## Architecture

```text
src/
  index.ts      démarrage et arrêt du serveur
  app.ts        assemblage Express
  config.ts     variables d'environnement validées
  errors.ts     erreurs métier et unique traduction en réponses HTTP
  openapi.ts    document OpenAPI généré depuis les schémas Zod
  routes/       lit la requête, appelle un service, répond
  services/     logique métier, sans dépendance à Express
  db/           connexion, types des documents, index
  schemas/      schémas Zod des entrées et des réponses
scripts/seed.js données de démonstration
test/           tests unitaires et d'intégration
web/            front React
```

### Front

```text
web/src/
  routes/       une page par fichier (TanStack Router)
  components/   liste et détail des bornes, disponibilité, formulaire, réservations, erreurs
  api/          generated.ts, généré par Orval ; customFetch.ts, qui transforme un refus en ApiError
web/nginx.conf  sert le front et relaie /api vers l'API
```

Le front ne contient aucune règle de réservation : il envoie la demande et affiche la réponse de l'API. Chaque liste distingue quatre états : chargement, erreur, vide, données.

Pour développer, l'API lancée : `cd web`, `npm ci`, puis `npm run dev` et <http://localhost:5173>. Après un changement de contrat, `npm run generate` régénère le client et `npm run check` montre ce qui ne compile plus.

## Modèle de données

### Deux collections

`stations` décrit les bornes et `reservations` les créneaux réservés. Deux collections plutôt que des réservations imbriquées dans la borne, car :

- les réservations s'accumulent sans limite, alors qu'un document MongoDB est limité à 16 Mo ;
- `GET /reservations` les parcourt et les pagine toutes bornes confondues ;
- ajouter ou annuler une réservation ne réécrit pas le document de la borne.

### `stations`

| Champ | Type | Rôle |
|---|---|---|
| `_id` | ObjectId | Identifiant |
| `code` | string | Code métier unique, par exemple `PAR-001` |
| `name`, `address`, `city` | string | Nom et localisation |
| `connectorType` | string | `TYPE2`, `CCS` ou `CHADEMO` |
| `powerKw` | number | Puissance de la borne |
| `maxDurationMinutes` | number | Durée maximale d'une réservation, en minutes |
| `inService` | boolean | Borne en service ou non |
| `createdAt` | Date | Date de création |

### `reservations`

| Champ | Type | Rôle |
|---|---|---|
| `_id` | ObjectId | Identifiant |
| `stationId` | ObjectId | Référence vers `stations._id` |
| `driverName`, `vehiclePlate` | string | Conducteur et véhicule |
| `vehicleConnectorType` | string | Connecteur du véhicule |
| `requestedEnergyKwh` | number | Énergie à charger |
| `start`, `end` | Date | Créneau, avec `start < end` |
| `status` | string | `confirmed` ou `cancelled` |
| `createdAt` | Date | Date de création |
| `cancelledAt` | Date ou null | Date d'annulation |

Les références sont des ObjectId et les dates des Date : `$lookup` et les comparaisons de dates opèrent ainsi sur les types natifs. Les contraintes de la variante comparent `vehicleConnectorType` à `connectorType`, et `end - start` à `maxDurationMinutes`.

### Index

Ils sont créés au démarrage de l'API, dans `src/db/client.ts`.

| Collection | Index | Requête servie |
|---|---|---|
| `stations` | `{ code: 1 }` unique | Le 409 de `POST` et `PATCH /stations` en cas de doublon ; le tri de `GET /stations` |
| `stations` | `{ city: 1, connectorType: 1 }` | `GET /stations?city=…&connectorType=…` |
| `reservations` | `{ stationId: 1, start: 1, _id: 1 }` | `GET /stations/:id/reservations?from&to` ; `GET /reservations?stationId=…` ; la recherche de chevauchement de `POST /stations/:id/reservations` et de `GET /stations/:id/availability` |
| `reservations` | `{ start: 1, _id: 1 }` | Tri et pagination de `GET /reservations` ; filtre de période de `GET /stats/usage` |

`_id` termine les index de réservations pour que le tri reste stable d'une page à l'autre lorsque deux réservations commencent au même instant.

## Décisions techniques

### Annulation : marquer plutôt que supprimer

- **Contexte** : une réservation annulée peut encore intéresser l'exploitant, pour l'historique et le suivi d'usage des bornes.
- **Choix** : `DELETE /reservations/:id` passe `status` à `cancelled` et renseigne `cancelledAt`. Il répond 200 avec la réservation, puis 409 si elle est déjà annulée, et 404 si elle n'existe pas.
- **Justification** : l'historique est conservé. La mise à jour filtre sur `status: "confirmed"`, donc deux annulations simultanées ne peuvent pas réussir toutes les deux.
- **Conséquence** : chaque requête doit tenir compte du statut. `GET /stats/usage` exclut les annulations, les listes les renvoient (`GET /reservations?status=…` permet de filtrer), et la détection de chevauchement les ignore : annuler libère le créneau. La collection grandit sans purge.

### Convention aux bornes : le bord à bord est accepté

- **Contexte** : une réservation finit à 10 h, une autre commence à 10 h sur la même borne. Il faut décider si c'est un conflit.
- **Choix** : c'est accepté. Un créneau couvre `[start, end[` : son début est compris, sa fin ne l'est pas.
- **Justification** : les conducteurs peuvent s'enchaîner sans laisser la borne vide. Notre variante ne demande pas de temps de battement.
- **Conséquence** : la requête compare avec `$lt` et `$gt`, stricts. Un conducteur qui part en retard gêne le suivant.

### Durée maximale : une propriété de chaque borne, refusée en 422

- **Contexte** : une borne rapide doit tourner plus vite qu'une borne lente. Une seule limite pour toutes ne convient pas.
- **Choix** : chaque borne porte `maxDurationMinutes`. Une durée égale au maximum est acceptée, au-delà c'est un 422.
- **Justification** : la demande est bien formée, donc pas un 400. Elle ne se heurte à aucune autre réservation, donc pas un 409.
- **Conséquence** : la règle a besoin de lire la borne, elle vit donc dans le service et non dans le schéma Zod. Modifier le maximum ne change pas les réservations déjà prises.

### Client du front : généré depuis le contrat

- **Contexte** : le front a besoin des types et des routes de l'API. Recopiés à la main, ils se périment sans que rien ne le signale.
- **Choix** : Orval génère les types et les hooks depuis `/openapi.json`, lui-même produit par les schémas Zod.
- **Justification** : une seule source pour la validation, la documentation et le front. L'alternative, un client écrit à la main, compile encore quand une route a changé.
- **Conséquence** : `generated.ts` est commité, car l'image du front se construit sans API. Il faut penser à le régénérer après un changement de contrat.

## Limites connues

- Deux requêtes simultanées sur le même créneau peuvent passer toutes les deux : chacune cherche un conflit, n'en trouve pas, puis insère. Pour l'empêcher, on pourrait faire la recherche et l'insertion dans une transaction qui modifie aussi le document de la borne, ce qui demande un replica set MongoDB.

- Pas d'authentification ni de gestion des droits.
- `inService` est informatif : une borne hors service reste réservable.
- Le filtre `city` est sensible à la casse et ne fait qu'une comparaison exacte.
- Un identifiant au format invalide renvoie 400 ; un identifiant valide mais inconnu renvoie 404.
- `GET /stats/usage` n'inclut pas les bornes sans réservation confirmée.
- Pas de suppression de borne ni de purge des réservations annulées.
- Les dates sont stockées en UTC et affichées à l'heure du navigateur, pas à celle de la borne.

## Améliorations possibles

- Empêcher les réservations simultanées avec une transaction, comme décrit plus haut.
- Refuser une réservation sur une borne hors service ou dans le passé.
- Mettre à jour les écrans en temps réel avec Socket.io.

## Usage de l'IA

Claude (Anthropic) a aidé à écrire les règles métier, les tests, le front, la configuration Docker et la documentation du sprint 2.

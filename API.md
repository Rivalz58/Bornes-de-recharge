# Contrat de l'API

La référence détaillée est servie par l'API sur `/docs` et `/openapi.json`. Les dates sont en ISO 8601 avec fuseau.

| Route | Rôle | Statuts |
|---|---|---|
| `GET /stations?city&connectorType&minPowerKw&inService` | Lister les bornes | 200, 400 |
| `GET /stations/:id` | Lire une borne | 200, 400, 404 |
| `POST /stations` | Créer une borne | 201, 400, 409 |
| `PATCH /stations/:id` | Modifier partiellement une borne | 200, 400, 404, 409 |
| `GET /stations/:id/reservations?from&to` | Réservations commençant dans `[from, to[`, triées | 200, 400, 404 |
| `GET /stations/:id/availability?from&to` | Dire si la borne est libre sur `[from, to[`, avec les réservations confirmées qui la bloquent | 200, 400, 404 |
| `POST /stations/:id/reservations` | Réserver une borne | 201, 400, 404, 409, 422 |
| `GET /reservations?stationId&status&limit&offset` | Vue globale paginée, `limit` de 1 à 100 (20 par défaut), `offset` ≥ 0 | 200, 400 |
| `GET /reservations/:id` | Lire une réservation | 200, 400, 404 |
| `DELETE /reservations/:id` | Annuler (état `cancelled`) | 200, 400, 404, 409 |
| `GET /stats/usage?from&to` | Nombre de réservations confirmées et durées, par borne | 200, 400 |

## Règles de réservation

Elles sont vérifiées dans cet ordre, après la validation du corps (400) :

| Règle | Statut si elle est violée |
|---|---|
| La borne existe | 404 |
| Le connecteur du véhicule est celui de la borne | 422 |
| La durée ne dépasse pas `maxDurationMinutes` de la borne (le maximum exact est accepté) | 422 |
| Le créneau ne chevauche aucune réservation confirmée de la borne (bord à bord accepté) | 409 |

## Format des erreurs

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Requête invalide",
    "issues": [{ "path": ["end"], "message": "La fin doit être après le début", "code": "custom" }]
  }
}
```

`issues` n'apparaît que sur les erreurs de validation. Un 500 ne donne aucun détail.

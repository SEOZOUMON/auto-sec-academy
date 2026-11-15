# AutoSec Academy

Plateforme éducative francophone dédiée à la cybersécurité automobile et aux
systèmes embarqués.

## Démarrage local

Pré-requis : Docker et Docker Compose.

```bash
docker compose up --build
```

Services :

- Frontend : http://localhost:3000
- API : http://localhost:8000/docs
- PostgreSQL : localhost:5432

Le projet est organisé en monolithe modulaire pour accélérer le MVP. Les
simulateurs seront ajoutés dans `apps/api/app/simulators` et resteront isolés
des systèmes réels.

## Premier parcours API

Le dashboard charge les parcours depuis `GET /api/v1/paths`. Un profil
étudiant peut être créé avec `POST /api/v1/users`, puis sa progression est
enregistrée avec
`PUT /api/v1/users/{user_id}/progress/{module_id}`.

Les quiz sont disponibles via `GET /api/v1/modules/{module_id}/quiz` et sont
corrigés avec
`POST /api/v1/users/{user_id}/modules/{module_id}/quiz/submit`. Les réponses
correctes ne sont jamais envoyées au frontend.
Plateforme éducative francophone de cybersécurité automobile et des systèmes embarqués.

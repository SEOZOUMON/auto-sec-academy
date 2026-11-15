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
Plateforme éducative francophone de cybersécurité automobile et des systèmes embarqués.

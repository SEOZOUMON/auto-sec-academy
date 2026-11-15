# AutoSec Academy

Plateforme éducative francophone dédiée à la cybersécurité automobile et aux
systèmes embarqués.

## Démarrage local

Pré-requis : Python 3.12+, Node.js 22+ et npm.

Le démarrage le plus simple, sans Docker, est :

```bash
git clone https://github.com/SEOZOUMON/auto-sec-academy.git
cd auto-sec-academy
./scripts/dev.sh
```

Puis ouvrir http://localhost:3000.

Dans Git Bash, exécuter `./scripts/dev.sh` dans le terminal. Ne pas saisir
les lignes `AutoSec Academy est disponible...` ou `http://localhost:3000` dans
le terminal : la première est un message d’information et la seconde doit
être ouverte dans un navigateur.

Après chaque `git pull`, arrêter le script avec `Ctrl+C`, puis le relancer :

```bash
./scripts/dev.sh
```

Les laboratoires sont accessibles depuis http://localhost:3000/labs.

Le script crée automatiquement l’environnement Python, installe les
dépendances et utilise SQLite pour le développement local. Pour arrêter les
serveurs, appuyer sur `Ctrl+C`.

Services disponibles :

- Frontend : http://localhost:3000
- API : http://localhost:8000/docs
- PostgreSQL : localhost:5432

Docker Compose reste disponible pour utiliser PostgreSQL :

```bash
docker compose up --build
```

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

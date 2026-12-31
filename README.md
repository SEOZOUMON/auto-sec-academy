# AutoSec Academy

Plateforme éducative francophone dédiée à la cybersécurité automobile et aux
systèmes embarqués.

## Du relevé à la preuve

Dans le Lab 02, l’élève compare une vitesse affichée à une référence. Une réponse complète associe le résultat à la ligne qui permet de le vérifier. Le parcours fonctionne en mode invité.

```mermaid
flowchart LR
    D[Mesures synthétiques] --> W[Interface Next.js]
    W --> C[Combiné et correction]
    W --> L[Progression locale]
    L <-->|Compte connecté| S[Supabase]
    W <-->|Atelier Linux| A[API FastAPI]
    A --> V[Ubuntu sous VirtualBox]
```

### Démonstration guidée

1. Après le [démarrage local](#démarrage-local), ouvrir le [Lab 02](http://localhost:3000/labs/2) en invité.
2. Choisir une ligne du jeu de mesures. Comparer les deux vitesses et relever la référence de la ligne.
3. Soumettre la réponse avec sa preuve. Pour comprendre la correction, comparer avec une réponse identique qui cite une autre ligne.
4. Pour explorer un autre phénomène, passer au [Lab 03](http://localhost:3000/labs/3) et examiner les retards de livraison.

### Résultats des tests ciblés

Sur la [révision 130c15c](https://github.com/SEOZOUMON/auto-sec-academy/tree/130c15c), **7 tests réussis sur 7**, avec Node.js 26.13.1 et TypeScript 5.7.2. Les dépendances étaient déjà disponibles lors de cet essai.

| Suite | Résultat | Vérifications |
| --- | --- | --- |
| [Missions](apps/web/tests/lab-investigations.test.cjs) | 3/3 | Pièces et preuves des 28 Labs 02 à 29, correction, cohérence des séries web et Ubuntu pour les Labs 02 et 03 |
| [Progression](apps/web/tests/progress.test.cjs) | 4/4 | Synchronisation, conservation du meilleur score, isolation des comptes et reprise après erreur |

Pour rejouer les tests depuis la racine du dépôt sur une installation neuve :

```bash
cd apps/web
npm ci
node --test tests/progress.test.cjs tests/lab-investigations.test.cjs
```

La suite de progression simule Supabase. Ces résultats ne couvrent ni un compte distant réel, ni le démarrage des VM, ni le parcours complet dans le navigateur.

## Démarrage local

Installe Python 3.12, Node.js 22 ou supérieur et npm. Depuis la racine du
projet, lance le script dans Git Bash sous Windows ou dans Bash sous Linux
et macOS.

```bash
./scripts/dev.sh
```

Le script crée l’environnement Python et démarre l’API avec SQLite. Ouvre
[le parcours](http://localhost:3000), [les laboratoires](http://localhost:3000/labs)
ou [la documentation API](http://localhost:8000/docs). Arrête les deux
serveurs avec `Ctrl+C`. Si Bash ne trouve pas Python 3.12, renseigne
`AUTOSEC_PYTHON` avec le chemin de son exécutable avant de lancer le script.
Après une modification de `apps/web/package-lock.json`, relance `npm ci`
dans `apps/web`.

Pour utiliser l’authentification et la synchronisation Supabase en local,
copie `apps/web/.env.example` vers `apps/web/.env.local`, puis renseigne l’URL
et la clé publique du projet Supabase. Le parcours et les laboratoires sont
aussi accessibles en mode invité, avec une progression dans le navigateur.

Docker Compose démarre aussi PostgreSQL sur le port `5432`.

```bash
docker compose up --build
```

## Missions des Labs 02 à 29

Chaque mission propose un dossier original à analyser et des critères de recette
propres au scénario. Les pièces de preuve se consultent dans le navigateur et se
téléchargent en CSV. Pour valider la mission, vérifie tous tes résultats et
sélectionne la ligne de preuve lorsqu’elle est demandée. L’atelier fournit un
retour par vérification et un rapport Markdown pour ta note de restitution.
Les exercices interactifs de mesure restent accessibles dans les Labs 10 à 29.

## Atelier Linux des Labs 01 à 03

Dans le [Lab 01](http://localhost:3000/labs/1), le [Lab 02](http://localhost:3000/labs/2)
ou le [Lab 03](http://localhost:3000/labs/3), clique sur **Démarrer Ubuntu**.
**Nouveau terminal** ouvre un autre shell Bash dans la même VM, jusqu’à douze
par session. Les shells et l’éditeur partagent le dossier Ubuntu. Les onglets et
le contexte de chaque shell reprennent après un rechargement de la page tant que
la session existe. **Télécharger l’historique** enregistre le texte du terminal
sur l’ordinateur. L’éditeur permet aussi de télécharger `atelier.py`.
Chaque Lab fournit son propre fichier `mesures.csv` et son script `atelier.py`.
Le combiné rejoue les mesures synthétiques du dossier. Le Lab 02 compare les
vitesses affichées et de référence. Le Lab 03 examine les retards de livraison.
Dans Bash, `autosec-tableau` liste les positions et `autosec-tableau 2` choisit
la mesure 2 dans le combiné web.
Dans un premier terminal, `autosec-tableau --suivre` affiche les mesures au
fil de la lecture. Dans un second, `autosec-tableau --lecture` rejoue le CSV
dans le combiné web et le terminal de suivi. Les commandes sont fournies par
la VM. `Ctrl+C` arrête la lecture ou le suivi.

Le moteur local actuel utilise VirtualBox sur Windows. Depuis PowerShell, prépare
l’image Ubuntu officielle, puis démarre le frontend et FastAPI comme d’habitude.
Le téléchargement est conservé dans le cache local et sa somme SHA-256 est vérifiée.
Les trois Labs démarrent depuis l’image vierge pour installer leurs fichiers.
Si `AUTOSEC_LINUX_LAB_IMAGE` est défini, utilise une image Ubuntu cloud vierge.

```powershell
.\scripts\prepare-linux-lab.ps1
```

Chaque VM temporaire utilise un réseau VirtualBox interne à sa session, sans
route vers Internet ni dossier hôte partagé. Les commandes
`sudo apt update` et `sudo apt install autosec-lab-data` utilisent à la demande
le dépôt local, qui fournit un paquet pédagogique de mesures synthétiques. Le
démarrage prépare les fichiers du Lab et désactive les minuteurs APT.
Un clonage HTTPS depuis GitHub échoue dans cette VM faute de réseau Internet.
Le combiné web et les commandes de lecture utilisent le CSV inclus dans le Lab.
**Mettre Ubuntu en pause** sauvegarde l’état de la VM sur disque, y compris les
processus. **Reprendre Ubuntu** restaure la même session depuis ce navigateur,
même après avoir fermé l’onglet ou redémarré l’API locale. Le bouton
**Terminer et effacer** libère la place et supprime les fichiers de la VM.
**Réinitialiser le Lab** remplace la VM. Le moteur local accepte deux sessions,
y compris les sessions en pause. Une session en fonctionnement expire après
15 minutes d’inactivité ou 90 minutes d’utilisation. Le moteur est accessible
depuis `localhost`.

Pour une plateforme hébergée, Ubuntu et le moteur de virtualisation tournent côté
serveur. L’apprenant utilise son navigateur. Le moteur actuel reste local sur
`localhost` et le déploiement web seul ne fournit pas de VM. Un hébergement des
ateliers nécessite un hôte de virtualisation, un accès HTTPS/WebSocket lié au
compte de l’apprenant et un miroir de paquets dédié si le cours doit fournir
d’autres paquets APT.

## Organisation du code

| Emplacement | Rôle |
| --- | --- |
| `apps/web/app` | Routes Next.js du parcours, des modules, des laboratoires et des comptes. |
| `apps/web/data` | Curriculum, catalogue des laboratoires et données des exercices web. |
| `apps/web/components` | Composants pédagogiques et espaces de travail interactifs. |
| `apps/web/lib/learningSession.tsx`, `apps/web/lib/storage.ts` | Session de progression, stockage par compte et synchronisation Supabase. |
| `apps/api/app` | API FastAPI, modèles SQLAlchemy, comptes API et données initiales. |
| `supabase/migrations` | Schéma Supabase des résultats vérifiables. |

Pour modifier un module ou un laboratoire affiché par le site, commence par
`apps/web/data/curriculum.ts` ou `apps/web/data/labs.ts`. L’API FastAPI a son
catalogue initial dans `apps/api/app/seed.py` et ses propres comptes. Côté
web, la progression de chaque compte Supabase est conservée au format déjà
utilisé par le projet. Les validations de leçons sont liées au compte et au
navigateur. Les scores, statuts des modules et validations de laboratoires se
synchronisent avec Supabase lors d’une connexion.

## Premier parcours API

L’accueil et les formulaires de connexion et d’inscription sont publics.
Le parcours, les cours et les laboratoires s’ouvrent après connexion à un
compte Supabase vérifié. Ajoute une clé aléatoire de 32 octets ou plus dans
`AUTOSEC_SESSION_SECRET` côté web. FastAPI lit cette même clé dans
`apps/web/.env.local` en local, ou dans la variable d’environnement du service.
Pour Docker Compose, fournis la même valeur via l’environnement de Compose.
Utilise le même nom d’hôte pour le web et l’API de l’atelier local.

Le catalogue de l’API est accessible après connexion via `GET /api/v1/paths`. Pour utiliser
les routes privées de FastAPI, crée un compte API via `POST /api/v1/auth/register`
ou connecte-toi via `POST /api/v1/auth/login`. Envoie le jeton retourné dans
l’en-tête `Authorization: Bearer <access_token>`. Les routes de progression,
de quiz, de badges, de tableau de bord et de soumission de flags vérifient le compte.

Définis côté FastAPI une valeur aléatoire de 32 octets ou plus pour
`AUTH_SECRET_KEY` si les jetons doivent survivre aux redémarrages ou fonctionner
sur plusieurs processus. En développement, une clé temporaire est générée
lorsqu’aucune valeur n’est configurée.

Les quiz sont disponibles via `GET /api/v1/modules/{module_id}/quiz` et sont
corrigés avec
`POST /api/v1/users/{user_id}/modules/{module_id}/quiz/submit`. Les réponses
correctes ne sont jamais envoyées au frontend.

## Démonstration et résultat vérifiable

- `/demo/fr` et `/demo/en` présentent le parcours de validation ECU et le TP CAN.
- `/labs/11` propose le TP SIL/IDS, avec correction locale et rapport Markdown.
- Depuis le TP SIL/IDS réussi, un compte Supabase peut créer un lien de
  vérification. Le lien présente le scénario, sa version et la date de validation.

Pour activer les résultats vérifiables, applique
`supabase/migrations/20261120000000_verified_lab_results.sql` à ton projet
Supabase de développement. Renseigne ensuite côté serveur Next.js
`SUPABASE_VERIFICATION_SECRET_KEY` avec la clé secrète du projet et utilise les
variables Supabase publiques déjà configurées pour l’URL et la clé publique.
Redémarre Next.js. Garde la clé secrète hors du dépôt et des variables
`NEXT_PUBLIC_*`.

Le parcours classique conserve sa progression Supabase actuelle. Les résultats
vérifiables du TP SIL/IDS sont enregistrés dans leur propre table après correction
côté serveur. Pour vérifier la configuration, termine le TP avec un compte de
test, crée le lien puis ouvre-le dans une fenêtre privée.

## Vérifications

Depuis `apps/web`, après `npm ci`, lance les tests de progression, le contrôle
TypeScript et la compilation de production.

```bash
npm test
npm run typecheck
npm run build
```

Depuis `apps/api`, utilise l’interpréteur Python de l’environnement contenant
les dépendances du projet. Les tests utilisent une base SQLite en mémoire.

```bash
python -m unittest discover -s tests -v
```


## Synchronisation GitHub dans VS Code

Ouvre `CyberSecAcademy-complet` dans VS Code. Une fois le dossier approuvé,
la tâche **AutoSec Academy · Synchroniser sur GitHub** démarre automatiquement.
Après quelques secondes sans changement, les fichiers enregistrés déjà suivis
sont regroupés dans un commit envoyé sur `main`.

Pour inclure un nouveau fichier, ajoute-le une fois dans le panneau **Contrôle
de code source**. Les fichiers locaux ignorés, dont `.env.local` et `dev.db`,
restent sur cette machine. Le terminal de la tâche indique le dernier commit
envoyé et signale les erreurs Git.

Pour interrompre la synchronisation, arrête la tâche dans VS Code. Une divergence
avec GitHub laisse les commits disponibles localement pour résolution.

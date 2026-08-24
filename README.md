# Cadence — Gestion d'Emploi du Temps

Application professionnelle de gestion d'emploi du temps : génération automatique par algorithme de contraintes, détection de conflits, réservation de salles, export PDF et visualisation calendrier.

- **Backend** : Node.js / Express — API REST, moteur CSP (contraintes), génération PDF
- **Frontend** : Vue 3 / Vite / Pinia / Tailwind CSS v4

## Structure du projet

```
scheduler-app/
├── backend/          API Node.js / Express
│   ├── server.js
│   └── src/
│       ├── constants.js       grille horaire (jours, créneaux)
│       ├── data/store.js      persistance JSON + données de démonstration
│       ├── services/
│       │   ├── scheduler.js         moteur CSP (backtracking + heuristiques)
│       │   ├── conflictDetector.js  détection de conflits
│       │   └── pdfExport.js         export PDF (pdfkit)
│       └── routes/
│           ├── entities.js    CRUD générique (enseignants, salles, groupes, cours)
│           └── schedule.js    génération, calendrier, conflits, réservations, export
└── frontend/         Application Vue 3
    └── src/
        ├── views/            Calendrier, Génération, Conflits, Salles, Référentiels
        ├── components/       CalendarGrid (grille signature), Modal, PageHeader
        ├── store/schedule.js Store Pinia central
        └── services/api.js   Client HTTP
```

## Installation et démarrage

### 1. Backend

```bash
cd backend
npm install
npm start          # démarre sur http://localhost:4000
```

Au premier démarrage, un jeu de données de démonstration est automatiquement créé (5 enseignants, 5 salles, 3 groupes, 9 cours). Les données sont persistées dans `backend/src/data/db.json`.

### 2. Frontend

Dans un second terminal :

```bash
cd frontend
npm install
cp .env.example .env      # ajuster VITE_API_URL si besoin
npm run dev                # démarre sur http://localhost:5173
```

Ouvrez ensuite **http://localhost:5173** dans votre navigateur.

### 3. Build de production (frontend)

```bash
cd frontend
npm run build       # génère le dossier dist/
npm run preview      # pour tester le build localement
```

Servez ensuite le contenu de `dist/` avec n'importe quel serveur de fichiers statiques (nginx, Vercel, Netlify…), en pointant `VITE_API_URL` vers votre API backend déployée.

## Fonctionnalités

| Fonctionnalité | Détail |
|---|---|
| **Génération automatique** | Algorithme de satisfaction de contraintes (CSP) : backtracking avec heuristique MRV (variable la plus contrainte en premier), repli glouton borné pour les gros volumes. Contraintes dures : disponibilité enseignant/groupe/salle, capacité, type de salle. |
| **Détection de conflits** | Recalcul à la demande : doubles réservations (enseignant, groupe, salle), dépassement de capacité, incompatibilité de type de salle. |
| **Réservation de salles** | Réservations ponctuelles indépendantes des cours récurrents (réunions, examens…), avec détection de conflit immédiate. |
| **Export PDF** | Génération d'un emploi du temps hebdomadaire au format PDF, filtrable par groupe, enseignant ou salle. |
| **Visualisation calendrier** | Grille hebdomadaire interactive, filtrage par groupe/enseignant/salle, détail de séance, suppression. |

## Algorithme de contraintes — détail

Le moteur (`backend/src/services/scheduler.js`) modélise le problème comme un CSP classique :

- **Variables** : chaque bloc d'1h à placer pour chaque cours (`hoursPerWeek` blocs par cours)
- **Domaine** : couples (jour, créneau, salle) compatibles
- **Contraintes dures** : un enseignant / groupe / salle ne peut être occupé deux fois sur le même créneau ; la capacité de la salle doit être suffisante ; le type de salle doit correspondre au besoin du cours ; les réservations ponctuelles bloquent le créneau
- **Heuristiques** : priorité aux cours les plus contraints (charge enseignant élevée, peu de salles compatibles) ; répartition des blocs d'un même cours sur des jours distincts

Pour les volumes raisonnables (≤ 60 séances/semaine), un backtracking complet est exécuté, garantissant une solution optimale si elle existe. Au-delà, un algorithme glouton optimisé prend le relais pour rester performant.

## Personnalisation

- **Grille horaire** : modifiable dans `backend/src/constants.js` (jours, créneaux)
- **Données de démonstration** : `backend/src/data/store.js` — supprimez `db.json` pour régénérer le jeu de démo
- **Identité visuelle** : tokens de design dans `frontend/src/style.css` (couleurs, typographies)

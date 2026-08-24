const express = require('express');
const cors = require('cors');

const { seedIfEmpty } = require('./src/data/store');
const { crudRouter } = require('./src/routes/entities');
const scheduleRoutes = require('./src/routes/schedule');

const app = express();
const PORT = process.env.PORT || 4000;

app.use(cors());
app.use(express.json());

seedIfEmpty();

app.use('/api/teachers', crudRouter('teachers'));
app.use('/api/rooms', crudRouter('rooms'));
app.use('/api/groups', crudRouter('groups'));
app.use('/api/courses', crudRouter('courses', {
  validate: (body) => {
    const errs = [];
    if (!body.name) errs.push('Le nom du cours est requis.');
    if (!body.teacherId) errs.push('Un enseignant doit être sélectionné.');
    if (!body.groupId) errs.push('Un groupe doit être sélectionné.');
    if (!body.hoursPerWeek || body.hoursPerWeek < 1) errs.push('Le volume horaire hebdomadaire doit être >= 1.');
    return errs.length ? errs : null;
  },
}));
app.use('/api/schedule', scheduleRoutes);

app.get('/api/health', (req, res) => res.json({ status: 'ok', service: 'scheduler-backend' }));

app.use((req, res) => res.status(404).json({ error: 'Route non trouvée' }));
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: 'Erreur interne du serveur' });
});

app.listen(PORT, () => {
  console.log(`✓ API Gestion d'Emploi du Temps démarrée sur http://localhost:${PORT}`);
});

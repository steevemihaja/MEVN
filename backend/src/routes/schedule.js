const express = require('express');
const { getDb, persist } = require('../data/store');
const { generateSchedule } = require('../services/scheduler');
const { detectConflicts } = require('../services/conflictDetector');
const { renderScheduleToPdf } = require('../services/pdfExport');
const { genId, DAYS, SLOTS } = require('../constants');

const router = express.Router();

// Grille horaire de référence (pour que le frontend n'ait pas à la coder en dur)
router.get('/grid', (req, res) => {
  res.json({ days: DAYS, slots: SLOTS });
});

// Vue calendrier : toutes les séances + métadonnées jointes, avec filtre optionnel
router.get('/calendar', (req, res) => {
  const db = getDb();
  const { groupId, teacherId, roomId } = req.query;
  let sessions = db.sessions;
  if (groupId) sessions = sessions.filter(s => s.groupId === groupId);
  if (teacherId) sessions = sessions.filter(s => s.teacherId === teacherId);
  if (roomId) sessions = sessions.filter(s => s.roomId === roomId);

  const enriched = sessions.map(s => ({
    ...s,
    teacherName: db.teachers.find(t => t.id === s.teacherId)?.name || '—',
    roomName: db.rooms.find(r => r.id === s.roomId)?.name || '—',
    groupName: db.groups.find(g => g.id === s.groupId)?.name || '—',
  }));

  res.json({ sessions: enriched, bookings: db.bookings });
});

// Génération automatique
router.post('/generate', (req, res) => {
  const db = getDb();
  if (db.courses.length === 0) {
    return res.status(400).json({ error: 'Aucun cours défini. Ajoutez des cours avant de générer.' });
  }
  const result = generateSchedule(db, { seed: req.body?.seed });
  db.sessions = result.sessions;
  persist();

  const conflicts = detectConflicts(db);
  res.json({ ...result, conflicts });
});

// Effacer les séances générées (repartir de zéro)
router.delete('/sessions', (req, res) => {
  const db = getDb();
  db.sessions = [];
  persist();
  res.status(204).end();
});

// Modifier une séance manuellement (drag & drop / édition ponctuelle)
router.put('/sessions/:id', (req, res) => {
  const db = getDb();
  const idx = db.sessions.findIndex(s => s.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Séance introuvable' });
  db.sessions[idx] = { ...db.sessions[idx], ...req.body, id: req.params.id };
  persist();
  const conflicts = detectConflicts(db);
  res.json({ session: db.sessions[idx], conflicts });
});

router.delete('/sessions/:id', (req, res) => {
  const db = getDb();
  const before = db.sessions.length;
  db.sessions = db.sessions.filter(s => s.id !== req.params.id);
  if (db.sessions.length === before) return res.status(404).json({ error: 'Introuvable' });
  persist();
  res.status(204).end();
});

// Détection de conflits (recalcul à la demande)
router.get('/conflicts', (req, res) => {
  const db = getDb();
  res.json(detectConflicts(db));
});

// --- Réservation de salles (ponctuelle, hors cours récurrents) ---
router.get('/bookings', (req, res) => {
  res.json(getDb().bookings);
});

router.post('/bookings', (req, res) => {
  const db = getDb();
  const { roomId, day, slot, label, requestedBy } = req.body;
  if (!roomId || day === undefined || slot === undefined || !label) {
    return res.status(400).json({ error: 'roomId, day, slot et label sont requis.' });
  }

  const booking = { id: genId('bkg'), roomId, day, slot: Number(slot), label, requestedBy: requestedBy || '' };
  db.bookings.push(booking);
  persist();

  const conflicts = detectConflicts(db).filter(c => c.day === day && c.slot === Number(slot));
  res.status(201).json({ booking, conflicts });
});

router.delete('/bookings/:id', (req, res) => {
  const db = getDb();
  const before = db.bookings.length;
  db.bookings = db.bookings.filter(b => b.id !== req.params.id);
  if (db.bookings.length === before) return res.status(404).json({ error: 'Introuvable' });
  persist();
  res.status(204).end();
});

// --- Export PDF ---
// scope = 'group' | 'teacher' | 'room' | 'all'
router.get('/export/pdf', (req, res) => {
  const db = getDb();
  const { scope, id } = req.query;

  let sessions = db.sessions;
  let title = 'Emploi du temps général';
  let subtitle = 'Ensemble des séances planifiées';

  if (scope === 'group' && id) {
    const g = db.groups.find(g => g.id === id);
    sessions = sessions.filter(s => s.groupId === id);
    title = `Emploi du temps — ${g ? g.name : 'Groupe'}`;
    subtitle = g ? `${g.headcount} étudiants` : '';
  } else if (scope === 'teacher' && id) {
    const t = db.teachers.find(t => t.id === id);
    sessions = sessions.filter(s => s.teacherId === id);
    title = `Emploi du temps — ${t ? t.name : 'Enseignant'}`;
    subtitle = 'Planning enseignant';
  } else if (scope === 'room' && id) {
    const r = db.rooms.find(r => r.id === id);
    sessions = sessions.filter(s => s.roomId === id);
    title = `Emploi du temps — ${r ? r.name : 'Salle'}`;
    subtitle = r ? `Capacité ${r.capacity} places` : '';
  }

  renderScheduleToPdf({
    title, subtitle, sessions,
    rooms: db.rooms, teachers: db.teachers, groups: db.groups,
  }, res);
});

module.exports = router;

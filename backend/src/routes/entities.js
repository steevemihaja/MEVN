const express = require('express');
const { getDb, persist } = require('../data/store');
const { genId } = require('../constants');

// Crée un routeur CRUD standard pour une collection donnée de la base.
function crudRouter(collectionName, { validate } = {}) {
  const router = express.Router();

  router.get('/', (req, res) => {
    res.json(getDb()[collectionName]);
  });

  router.post('/', (req, res) => {
    const db = getDb();
    const errors = validate ? validate(req.body, db) : null;
    if (errors) return res.status(400).json({ errors });

    const item = { id: genId(collectionName.slice(0, 3)), ...req.body };
    db[collectionName].push(item);
    persist();
    res.status(201).json(item);
  });

  router.put('/:id', (req, res) => {
    const db = getDb();
    const idx = db[collectionName].findIndex(x => x.id === req.params.id);
    if (idx === -1) return res.status(404).json({ error: 'Introuvable' });

    const errors = validate ? validate(req.body, db) : null;
    if (errors) return res.status(400).json({ errors });

    db[collectionName][idx] = { ...db[collectionName][idx], ...req.body, id: req.params.id };
    persist();
    res.json(db[collectionName][idx]);
  });

  router.delete('/:id', (req, res) => {
    const db = getDb();
    const before = db[collectionName].length;
    db[collectionName] = db[collectionName].filter(x => x.id !== req.params.id);
    if (db[collectionName].length === before) return res.status(404).json({ error: 'Introuvable' });
    persist();
    res.status(204).end();
  });

  return router;
}

module.exports = { crudRouter };

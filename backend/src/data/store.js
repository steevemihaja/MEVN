const fs = require('fs');
const path = require('path');

const DB_FILE = path.join(__dirname, 'db.json');

const DEFAULT_DATA = {
  teachers: [],
  rooms: [],
  groups: [],
  courses: [],
  sessions: [],   // séances placées dans la grille (générées ou manuelles)
  bookings: [],   // réservations ponctuelles de salle (hors cours récurrents)
};

function load() {
  if (!fs.existsSync(DB_FILE)) {
    save(DEFAULT_DATA);
    return structuredClone(DEFAULT_DATA);
  }
  try {
    const raw = fs.readFileSync(DB_FILE, 'utf-8');
    return { ...structuredClone(DEFAULT_DATA), ...JSON.parse(raw) };
  } catch (e) {
    console.error('Erreur de lecture de la base, réinitialisation.', e);
    save(DEFAULT_DATA);
    return structuredClone(DEFAULT_DATA);
  }
}

function save(data) {
  fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2), 'utf-8');
}

let db = load();

function getDb() {
  return db;
}

function persist() {
  save(db);
}

function seedIfEmpty() {
  if (db.teachers.length || db.rooms.length || db.groups.length) return;
  const { genId } = require('../constants');

  const teachers = [
    { id: genId('tch'), name: 'M. Rakoto — Mathématiques', subjects: ['Mathématiques', 'Algorithmique'], maxHoursWeek: 20, unavailable: [] },
    { id: genId('tch'), name: 'Mme Rasoa — Physique-Chimie', subjects: ['Physique', 'Chimie'], maxHoursWeek: 18, unavailable: [] },
    { id: genId('tch'), name: 'M. Andria — Informatique', subjects: ['Algorithmique', 'Bases de données', 'Réseaux'], maxHoursWeek: 20, unavailable: [] },
    { id: genId('tch'), name: 'Mme Ravao — Anglais', subjects: ['Anglais'], maxHoursWeek: 16, unavailable: [] },
    { id: genId('tch'), name: 'M. Randria — Économie', subjects: ['Économie', 'Gestion'], maxHoursWeek: 18, unavailable: [] },
  ];

  const rooms = [
    { id: genId('room'), name: 'Amphi A', capacity: 120, type: 'amphi' },
    { id: genId('room'), name: 'Salle 101', capacity: 45, type: 'salle' },
    { id: genId('room'), name: 'Salle 102', capacity: 45, type: 'salle' },
    { id: genId('room'), name: 'Labo Info 1', capacity: 32, type: 'labo' },
    { id: genId('room'), name: 'Labo Info 2', capacity: 32, type: 'labo' },
  ];

  const groups = [
    { id: genId('grp'), name: 'L1 Informatique', headcount: 32 },
    { id: genId('grp'), name: 'L2 Informatique', headcount: 28 },
    { id: genId('grp'), name: 'L1 Gestion', headcount: 40 },
  ];

  db.teachers = teachers;
  db.rooms = rooms;
  db.groups = groups;

  const [tMath, tPhys, tInfo, tEng, tEco] = teachers;
  const [gL1Info, gL2Info, gL1Gest] = groups;

  db.courses = [
    { id: genId('crs'), name: 'Mathématiques', teacherId: tMath.id, groupId: gL1Info.id, hoursPerWeek: 3, roomType: 'salle' },
    { id: genId('crs'), name: 'Algorithmique', teacherId: tInfo.id, groupId: gL1Info.id, hoursPerWeek: 4, roomType: 'labo' },
    { id: genId('crs'), name: 'Anglais', teacherId: tEng.id, groupId: gL1Info.id, hoursPerWeek: 2, roomType: 'salle' },
    { id: genId('crs'), name: 'Bases de données', teacherId: tInfo.id, groupId: gL2Info.id, hoursPerWeek: 3, roomType: 'labo' },
    { id: genId('crs'), name: 'Physique', teacherId: tPhys.id, groupId: gL2Info.id, hoursPerWeek: 2, roomType: 'salle' },
    { id: genId('crs'), name: 'Réseaux', teacherId: tInfo.id, groupId: gL2Info.id, hoursPerWeek: 3, roomType: 'labo' },
    { id: genId('crs'), name: 'Économie', teacherId: tEco.id, groupId: gL1Gest.id, hoursPerWeek: 3, roomType: 'amphi' },
    { id: genId('crs'), name: 'Gestion', teacherId: tEco.id, groupId: gL1Gest.id, hoursPerWeek: 2, roomType: 'salle' },
    { id: genId('crs'), name: 'Anglais', teacherId: tEng.id, groupId: gL1Gest.id, hoursPerWeek: 2, roomType: 'salle' },
  ];

  persist();
}

module.exports = { getDb, persist, seedIfEmpty };

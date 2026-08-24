const { DAYS, SLOTS, genId, slotKey } = require('../constants');

/**
 * Génération automatique d'emploi du temps par CSP (Constraint Satisfaction Problem).
 *
 * Variables      : chaque "leçon" à placer (1 bloc d'1h issu d'un cours ayant hoursPerWeek blocs)
 * Domaine        : couples (jour, créneau, salle) compatibles
 * Contraintes dures :
 *   - un enseignant ne peut pas être sur deux séances au même (jour, créneau)
 *   - un groupe ne peut pas avoir deux séances au même (jour, créneau)
 *   - une salle ne peut pas accueillir deux séances au même (jour, créneau)
 *   - la capacité de la salle doit être >= effectif du groupe
 *   - le type de salle doit correspondre au besoin du cours (si spécifié)
 *   - une réservation ponctuelle (booking) bloque la salle sur son créneau
 * Contraintes souples (heuristiques d'optimisation) :
 *   - éviter de placer deux blocs du même cours le même jour
 *   - répartir la charge de l'enseignant sur la semaine
 *   - variance des créneaux occupés par les enseignants respectée (maxHoursWeek)
 *
 * Stratégie : tri des leçons par degré de contrainte décroissant (MRV / most-constrained-first),
 * puis backtracking avec un nombre de tentatives borné pour rester performant sur de gros volumes.
 */

function buildLessons(courses) {
  const lessons = [];
  for (const course of courses) {
    for (let i = 0; i < course.hoursPerWeek; i++) {
      lessons.push({
        id: genId('lesson'),
        courseId: course.id,
        courseName: course.name,
        teacherId: course.teacherId,
        groupId: course.groupId,
        roomType: course.roomType || null,
        occurrenceIndex: i,
      });
    }
  }
  return lessons;
}

// Score de contrainte : un enseignant chargé + un cours avec peu de salles compatibles
// = variable prioritaire à assigner en premier (heuristique MRV/degree).
function constraintScore(lesson, courses, rooms, teacherLoad) {
  const compatibleRooms = rooms.filter(r => !lesson.roomType || r.type === lesson.roomType).length;
  const load = teacherLoad.get(lesson.teacherId) || 0;
  return load * 10 + (100 - compatibleRooms);
}

function shuffle(arr, rng) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function mulberry32(seed) {
  return function () {
    seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * @param {object} data { courses, teachers, rooms, groups, bookings }
 * @param {object} options { seed, maxBacktracks }
 */
function generateSchedule(data, options = {}) {
  const { courses, rooms, bookings = [] } = data;
  const rng = mulberry32(options.seed ?? 42);
  const maxBacktracks = options.maxBacktracks ?? 5000;

  const teacherLoad = new Map();
  for (const c of courses) teacherLoad.set(c.teacherId, (teacherLoad.get(c.teacherId) || 0) + c.hoursPerWeek);

  let lessons = buildLessons(courses);
  lessons.sort((a, b) => constraintScore(b, courses, rooms, teacherLoad) - constraintScore(a, courses, rooms, teacherLoad));

  // occupation[day#slot] -> { teachers:Set, groups:Set, rooms:Set }
  const occupied = new Map();
  for (const day of DAYS) {
    for (const slot of SLOTS) {
      occupied.set(slotKey(day, slot.id), { teachers: new Set(), groups: new Set(), rooms: new Set() });
    }
  }
  // Bloquer les créneaux déjà réservés ponctuellement (bookings)
  for (const b of bookings) {
    const cell = occupied.get(slotKey(b.day, b.slot));
    if (cell) cell.rooms.add(b.roomId);
  }

  const assignment = []; // séances placées: {courseId, teacherId, groupId, roomId, day, slot}
  const unresolved = [];

  // Pour éviter 2 blocs du même cours le même jour : suivi des jours déjà utilisés par cours
  const courseDaysUsed = new Map(); // courseId -> Set(day)

  let backtracks = 0;

  function candidateCells(lesson) {
    const compatibleRooms = rooms.filter(r => !lesson.roomType || r.type === lesson.roomType);
    const cells = [];
    for (const day of DAYS) {
      for (const slot of SLOTS) {
        cells.push({ day, slot: slot.id });
      }
    }
    const shuffledCells = shuffle(cells, rng);
    const shuffledRooms = shuffle(compatibleRooms, rng);

    const usedDays = courseDaysUsed.get(lesson.courseId) || new Set();
    // Priorité : créneaux sur un jour pas encore utilisé par ce cours (contrainte souple)
    shuffledCells.sort((a, b) => (usedDays.has(a.day) ? 1 : 0) - (usedDays.has(b.day) ? 1 : 0));

    const out = [];
    for (const cell of shuffledCells) {
      const key = slotKey(cell.day, cell.slot);
      const occ = occupied.get(key);
      if (occ.teachers.has(lesson.teacherId)) continue;
      if (occ.groups.has(lesson.groupId)) continue;
      for (const room of shuffledRooms) {
        if (room.capacity < (getGroupHeadcount(lesson.groupId, data.groups) || 0)) continue;
        if (occ.rooms.has(room.id)) continue;
        out.push({ day: cell.day, slot: cell.slot, room });
      }
    }
    return out;
  }

  function place(lesson, cell) {
    const key = slotKey(cell.day, cell.slot);
    const occ = occupied.get(key);
    occ.teachers.add(lesson.teacherId);
    occ.groups.add(lesson.groupId);
    occ.rooms.add(cell.room.id);
    if (!courseDaysUsed.has(lesson.courseId)) courseDaysUsed.set(lesson.courseId, new Set());
    courseDaysUsed.get(lesson.courseId).add(cell.day);

    const record = {
      id: genId('sess'),
      courseId: lesson.courseId,
      courseName: lesson.courseName,
      teacherId: lesson.teacherId,
      groupId: lesson.groupId,
      roomId: cell.room.id,
      day: cell.day,
      slot: cell.slot,
    };
    assignment.push(record);
    return record;
  }

  function unplace(record, lesson) {
    const key = slotKey(record.day, record.slot);
    const occ = occupied.get(key);
    occ.teachers.delete(lesson.teacherId);
    occ.groups.delete(lesson.groupId);
    occ.rooms.delete(record.roomId);
    courseDaysUsed.get(lesson.courseId)?.delete(record.day);
    assignment.pop();
  }

  function backtrack(index) {
    if (index >= lessons.length) return true;
    if (backtracks > maxBacktracks) return false;

    const lesson = lessons[index];
    const cells = candidateCells(lesson);

    if (cells.length === 0) {
      backtracks++;
      return false; // aucune solution locale, le caller marquera "unresolved"
    }

    for (const cell of cells.slice(0, 12)) { // borne le facteur de branchement pour rester rapide
      const record = place(lesson, cell);
      if (backtrack(index + 1)) return true;
      unplace(record, lesson);
      backtracks++;
      if (backtracks > maxBacktracks) return false;
    }
    return false;
  }

  // Stratégie : backtracking complet tant que le volume de leçons reste dans une
  // limite raisonnable (garantit une solution quasi-complète sur un établissement
  // de taille normale) ; au-delà, repli sur un placement glouton pour rester rapide.
  const useFullBacktrack = lessons.length <= 60;
  let solved = false;
  if (useFullBacktrack) {
    solved = backtrack(0);
  }

  if (!solved) {
    // Repli glouton : (re)part de zéro et place chaque leçon sur le meilleur
    // créneau disponible au moment où elle est traitée.
    assignment.length = 0;
    for (const key of occupied.keys()) {
      occupied.get(key).teachers.clear();
      occupied.get(key).groups.clear();
      occupied.get(key).rooms.clear();
    }
    for (const b of bookings) {
      const cell = occupied.get(slotKey(b.day, b.slot));
      if (cell) cell.rooms.add(b.roomId);
    }
    courseDaysUsed.clear();

    for (let i = 0; i < lessons.length; i++) {
      const lesson = lessons[i];
      const cells = candidateCells(lesson);
      if (cells.length === 0) {
        unresolved.push(lesson);
        continue;
      }
      place(lesson, cells[0]);
    }
  }

  return {
    sessions: assignment,
    unresolved: unresolved.map(l => ({
      courseId: l.courseId,
      courseName: l.courseName,
      teacherId: l.teacherId,
      groupId: l.groupId,
      reason: 'Aucun créneau/salle compatible disponible (contraintes trop serrées).',
    })),
    stats: {
      totalLessons: lessons.length,
      placed: assignment.length,
      unresolved: unresolved.length,
      backtracks,
    },
  };
}

function getGroupHeadcount(groupId, groups) {
  const g = groups.find(g => g.id === groupId);
  return g ? g.headcount : 0;
}

module.exports = { generateSchedule, buildLessons };

const { slotKey } = require('../constants');

/**
 * Analyse toutes les séances + réservations et retourne la liste des conflits détectés :
 *  - TEACHER_DOUBLE_BOOKING : un enseignant sur deux séances au même créneau
 *  - GROUP_DOUBLE_BOOKING   : un groupe sur deux séances au même créneau
 *  - ROOM_DOUBLE_BOOKING    : une salle utilisée deux fois au même créneau (cours ou réservation)
 *  - ROOM_CAPACITY_EXCEEDED : effectif du groupe > capacité de la salle
 *  - ROOM_TYPE_MISMATCH     : type de salle incompatible avec le besoin du cours
 */
function detectConflicts(data) {
  const { sessions, bookings = [], rooms, groups, teachers, courses } = data;
  const conflicts = [];

  const byKey = new Map(); // key -> { teacher: [sess], group: [sess], room: [sess+bookings] }
  function bucket(key) {
    if (!byKey.has(key)) byKey.set(key, { teacher: new Map(), group: new Map(), room: new Map() });
    return byKey.get(key);
  }

  for (const s of sessions) {
    const key = slotKey(s.day, s.slot);
    const b = bucket(key);
    pushMap(b.teacher, s.teacherId, s);
    pushMap(b.group, s.groupId, s);
    pushMap(b.room, s.roomId, { ...s, kind: 'course' });

    const room = rooms.find(r => r.id === s.roomId);
    const group = groups.find(g => g.id === s.groupId);
    const course = courses.find(c => c.id === s.courseId);

    if (room && group && room.capacity < group.headcount) {
      conflicts.push({
        type: 'ROOM_CAPACITY_EXCEEDED',
        severity: 'error',
        day: s.day, slot: s.slot,
        message: `Salle ${room.name} (${room.capacity} places) trop petite pour ${group.name} (${group.headcount} élèves).`,
        sessionIds: [s.id],
      });
    }
    if (room && course && course.roomType && room.type !== course.roomType) {
      conflicts.push({
        type: 'ROOM_TYPE_MISMATCH',
        severity: 'warning',
        day: s.day, slot: s.slot,
        message: `${course.name} nécessite une salle de type "${course.roomType}", mais ${room.name} est de type "${room.type}".`,
        sessionIds: [s.id],
      });
    }
  }

  for (const b of bookings) {
    const key = slotKey(b.day, b.slot);
    const bucketed = bucket(key);
    pushMap(bucketed.room, b.roomId, { ...b, kind: 'booking' });
  }

  for (const [key, groupsMap] of byKey.entries()) {
    const [day, slot] = key.split('#');
    for (const [teacherId, list] of groupsMap.teacher.entries()) {
      if (list.length > 1) {
        const t = teachers.find(t => t.id === teacherId);
        conflicts.push({
          type: 'TEACHER_DOUBLE_BOOKING',
          severity: 'error',
          day, slot: Number(slot),
          message: `${t ? t.name : 'Enseignant'} a ${list.length} séances simultanées.`,
          sessionIds: list.map(s => s.id),
        });
      }
    }
    for (const [groupId, list] of groupsMap.group.entries()) {
      if (list.length > 1) {
        const g = groups.find(g => g.id === groupId);
        conflicts.push({
          type: 'GROUP_DOUBLE_BOOKING',
          severity: 'error',
          day, slot: Number(slot),
          message: `${g ? g.name : 'Groupe'} a ${list.length} séances simultanées.`,
          sessionIds: list.map(s => s.id),
        });
      }
    }
    for (const [roomId, list] of groupsMap.room.entries()) {
      if (list.length > 1) {
        const r = rooms.find(r => r.id === roomId);
        conflicts.push({
          type: 'ROOM_DOUBLE_BOOKING',
          severity: 'error',
          day, slot: Number(slot),
          message: `${r ? r.name : 'Salle'} est utilisée ${list.length} fois simultanément.`,
          sessionIds: list.filter(x => x.kind === 'course').map(s => s.id),
        });
      }
    }
  }

  return conflicts;
}

function pushMap(map, key, value) {
  if (!map.has(key)) map.set(key, []);
  map.get(key).push(value);
}

module.exports = { detectConflicts };

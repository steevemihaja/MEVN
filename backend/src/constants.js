// Grille horaire de référence de l'établissement.
// Modifiable ici si l'établissement a des horaires différents.

const DAYS = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi'];

// Chaque créneau = 1h. Pause déjeuner 12h-13h volontairement exclue de la grille.
const SLOTS = [
  { id: 0, label: '08:00 - 09:00' },
  { id: 1, label: '09:00 - 10:00' },
  { id: 2, label: '10:00 - 11:00' },
  { id: 3, label: '11:00 - 12:00' },
  { id: 4, label: '13:00 - 14:00' },
  { id: 5, label: '14:00 - 15:00' },
  { id: 6, label: '15:00 - 16:00' },
  { id: 7, label: '16:00 - 17:00' },
];

function genId(prefix) {
  return `${prefix}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
}

function slotKey(day, slot) {
  return `${day}#${slot}`;
}

module.exports = { DAYS, SLOTS, genId, slotKey };

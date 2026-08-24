const PDFDocument = require('pdfkit');
const { DAYS, SLOTS } = require('../constants');

// Palette alignée sur l'identité visuelle du frontend (ardoise académique).
const COLORS = {
  ink: '#1B2A4A',
  slate: '#5B6B82',
  line: '#D8DEE9',
  paper: '#FFFFFF',
  accent: '#2F8F7A',
  amber: '#C97A2B',
  headerBg: '#F1F4F8',
};

/**
 * Génère un PDF paysage de l'emploi du temps pour une entité donnée
 * (groupe, enseignant ou salle) et l'écrit dans le stream de réponse fourni.
 */
function renderScheduleToPdf({ title, subtitle, sessions, rooms, teachers, groups }, res) {
  const doc = new PDFDocument({ size: 'A4', layout: 'landscape', margin: 28 });
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="emploi-du-temps.pdf"`);
  doc.pipe(res);

  const pageWidth = doc.page.width - doc.page.margins.left - doc.page.margins.right;
  const startX = doc.page.margins.left;
  let y = doc.page.margins.top;

  // En-tête
  doc.fillColor(COLORS.ink).font('Helvetica-Bold').fontSize(20).text(title, startX, y);
  y += 26;
  doc.fillColor(COLORS.slate).font('Helvetica').fontSize(11).text(subtitle, startX, y);
  y += 14;
  doc.fillColor(COLORS.slate).fontSize(9).text(`Généré le ${new Date().toLocaleDateString('fr-FR', { day: '2-digit', month: 'long', year: 'numeric' })}`, startX, y);
  y += 20;

  // Grille
  const dayColWidth = 90;
  const gridStartX = startX + dayColWidth;
  const gridWidth = pageWidth - dayColWidth;
  const colWidth = gridWidth / DAYS.length;
  const headerHeight = 24;
  const rowHeight = (doc.page.height - y - headerHeight - doc.page.margins.bottom - 40) / SLOTS.length;

  // Ligne d'en-tête des jours
  doc.rect(startX, y, pageWidth, headerHeight).fill(COLORS.headerBg);
  doc.fillColor(COLORS.ink).font('Helvetica-Bold').fontSize(10);
  DAYS.forEach((day, i) => {
    doc.text(day, gridStartX + i * colWidth, y + 7, { width: colWidth, align: 'center' });
  });
  y += headerHeight;

  const gridTop = y;

  SLOTS.forEach((slot, rowIdx) => {
    const rowY = gridTop + rowIdx * rowHeight;
    // Colonne horaire
    doc.rect(startX, rowY, dayColWidth, rowHeight).stroke(COLORS.line);
    doc.fillColor(COLORS.slate).font('Helvetica').fontSize(8).text(slot.label, startX + 4, rowY + rowHeight / 2 - 5, { width: dayColWidth - 8 });

    DAYS.forEach((day, colIdx) => {
      const cellX = gridStartX + colIdx * colWidth;
      doc.rect(cellX, rowY, colWidth, rowHeight).stroke(COLORS.line);

      const cellSessions = sessions.filter(s => s.day === day && s.slot === slot.id);
      cellSessions.forEach((s, i) => {
        const teacher = teachers.find(t => t.id === s.teacherId);
        const room = rooms.find(r => r.id === s.roomId);
        const group = groups.find(g => g.id === s.groupId);
        const blockY = rowY + 3 + i * 2;

        doc.rect(cellX + 3, blockY, 4, rowHeight - 6).fill(COLORS.accent);
        doc.fillColor(COLORS.ink).font('Helvetica-Bold').fontSize(8.5)
          .text(s.courseName, cellX + 10, rowY + 4, { width: colWidth - 14 });
        doc.fillColor(COLORS.slate).font('Helvetica').fontSize(7.5)
          .text(group ? group.name : '', cellX + 10, rowY + 16, { width: colWidth - 14 })
          .text(`${teacher ? shortName(teacher.name) : ''} · ${room ? room.name : ''}`, cellX + 10, rowY + 27, { width: colWidth - 14 });
      });
    });
  });

  // Pied de page
  doc.fillColor(COLORS.slate).fontSize(8).text(
    'Document généré automatiquement — Gestion d\'Emploi du Temps',
    startX, doc.page.height - doc.page.margins.bottom + 10,
    { width: pageWidth, align: 'center' }
  );

  doc.end();
}

function shortName(name) {
  return name.split('—')[0].trim();
}

module.exports = { renderScheduleToPdf };
